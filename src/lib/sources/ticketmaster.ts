import type { ConcertStatus } from "@prisma/client";
import { TIME_TBA } from "@/lib/format";
import { countryToTimezone, localDateTimeInTzToUtc } from "@/lib/geo";
import { normalizeArtistName } from "@/lib/normalize";
import { FETCH_TIMEOUT_MS, SourceUnavailableError, type ConcertHit, type SourceAdapter } from "./types";

const SUPPORTED = new Set(["NO", "SE", "DK"]);
const BASE = "https://app.ticketmaster.com/discovery/v2/events.json";
const PAGE_SIZE = 100;
// The API serves no page where size * page reaches 1000.
const MAX_PAGES = 1000 / PAGE_SIZE;

type TMEvent = {
  id?: string;
  name?: string;
  url?: string;
  dates?: {
    start?: {
      dateTime?: string;
      localDate?: string;
      dateTBA?: boolean;
      dateTBD?: boolean;
      timeTBA?: boolean;
      noSpecificTime?: boolean;
    };
    timezone?: string;
    status?: { code?: string };
  };
  _embedded?: {
    venues?: {
      name?: string;
      city?: { name?: string };
      country?: { countryCode?: string };
      location?: { latitude?: string; longitude?: string };
      timezone?: string;
    }[];
    attractions?: { name?: string }[];
  };
};

function mapStatus(code: string | undefined): ConcertStatus {
  switch ((code ?? "").toLowerCase()) {
    case "canceled":
    case "cancelled":
      return "CANCELLED";
    case "postponed":
    case "rescheduled":
      return "POSTPONED";
    default:
      return "UPCOMING";
  }
}

/** A show with a date but no time yet gets TIME_TBA on that date. */
function parseStart(start: NonNullable<TMEvent["dates"]>["start"], tz: string): Date | null {
  if (!start || start.dateTBA || start.dateTBD) return null;
  const timeKnown = start.dateTime && !start.timeTBA && !start.noSpecificTime;
  if (!timeKnown && !start.localDate) return null;
  const date = timeKnown
    ? new Date(start.dateTime!)
    : localDateTimeInTzToUtc(`${start.localDate}T${TIME_TBA}:00`, tz);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Returns the events where the artist is on the bill, headlining or not. */
export function parseTicketmasterResponse(json: unknown, artistName: string): ConcertHit[] {
  const events = (json as { _embedded?: { events?: TMEvent[] } })?._embedded?.events;
  if (!Array.isArray(events)) return [];

  const wanted = normalizeArtistName(artistName);
  const hits: ConcertHit[] = [];
  for (const ev of events) {
    if (!ev?.id) continue;
    const venue = ev._embedded?.venues?.[0];
    const cc = venue?.country?.countryCode?.toUpperCase();
    if (!cc || !SUPPORTED.has(cc)) continue;

    const bill = ev._embedded?.attractions?.map((a) => a.name ?? "") ?? [ev.name ?? ""];
    const billing = bill.findIndex((name) => normalizeArtistName(name) === wanted);
    if (billing === -1) continue;

    const venueTimezone = venue?.timezone ?? ev.dates?.timezone ?? countryToTimezone(cc);
    const eventDate = parseStart(ev.dates?.start, venueTimezone);
    if (!eventDate) continue;

    const lat = parseFloat(venue?.location?.latitude ?? "");
    const lon = parseFloat(venue?.location?.longitude ?? "");

    hits.push({
      // Concert rows are unique per externalId and hold one artist, so a
      // supporting act needs a row of its own beside the headliner's.
      externalId: billing === 0 ? ev.id : `${ev.id}:${wanted}`,
      source: "TICKETMASTER",
      artistName: bill[billing],
      venueName: venue?.name ?? "",
      venueCity: venue?.city?.name ?? "",
      venueCountry: cc,
      venueTimezone,
      latitude: Number.isFinite(lat) ? lat : undefined,
      longitude: Number.isFinite(lon) ? lon : undefined,
      eventDate,
      ticketUrl: ev.url,
      status: mapStatus(ev.dates?.status?.code),
    });
  }
  return hits;
}

async function fetchForArtist({
  artistName,
}: {
  artistName: string;
  spotifyArtistId: string;
}): Promise<ConcertHit[]> {
  const key = process.env.TICKETMASTER_API_KEY;
  if (!key) throw new SourceUnavailableError("TICKETMASTER_API_KEY is not configured");
  // locale defaults to "en"; * asks for listings in every language.
  const url =
    `${BASE}?apikey=${encodeURIComponent(key)}` +
    `&keyword=${encodeURIComponent(artistName)}` +
    `&countryCode=NO,SE,DK&locale=*&size=${PAGE_SIZE}&sort=date,asc`;

  const hits: ConcertHit[] = [];
  for (let page = 0, pages = 1; page < Math.min(pages, MAX_PAGES); page++) {
    const res = await fetch(`${url}&page=${page}`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (res.status === 401 || res.status === 403) {
      throw new SourceUnavailableError(`Ticketmaster ${res.status}`);
    }
    if (!res.ok) throw new Error(`Ticketmaster ${res.status}`);
    const json = await res.json();
    hits.push(...parseTicketmasterResponse(json, artistName));
    pages = json.page?.totalPages ?? 1;
  }
  return hits;
}

export const ticketmaster: SourceAdapter = {
  source: "TICKETMASTER",
  fetchForArtist,
};
