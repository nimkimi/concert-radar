import { countryToTimezone, localDateTimeInTzToUtc } from "@/lib/geo";
import { FETCH_TIMEOUT_MS, SourceUnavailableError, type ConcertHit, type SourceAdapter } from "./types";

const BASE = "https://rest.bandsintown.com";

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  norway: "NO",
  sweden: "SE",
  denmark: "DK",
};

type BITEvent = {
  id?: string;
  url?: string;
  datetime?: string;
  venue?: {
    name?: string;
    city?: string;
    country?: string;
    latitude?: string;
    longitude?: string;
  };
  offers?: { url?: string; type?: string }[];
};

export function parseBandsintownResponse(json: unknown, artistName: string): ConcertHit[] {
  if (!Array.isArray(json)) return [];

  const hits: ConcertHit[] = [];
  for (const ev of json as BITEvent[]) {
    if (!ev?.id || !ev.datetime) continue;
    const countryName = ev.venue?.country?.toLowerCase().trim();
    const cc = countryName ? COUNTRY_NAME_TO_CODE[countryName] : undefined;
    if (!cc) continue;

    const tz = countryToTimezone(cc);
    const eventDate = localDateTimeInTzToUtc(ev.datetime, tz);
    if (Number.isNaN(eventDate.getTime())) continue;

    const lat = parseFloat(ev.venue?.latitude ?? "");
    const lon = parseFloat(ev.venue?.longitude ?? "");
    const offerUrl = ev.offers?.find((o) => o.type === "Tickets")?.url ?? ev.offers?.[0]?.url;

    hits.push({
      externalId: ev.id,
      source: "BANDSINTOWN",
      artistName,
      venueName: ev.venue?.name ?? "",
      venueCity: ev.venue?.city ?? "",
      venueCountry: cc,
      venueTimezone: tz,
      latitude: Number.isFinite(lat) ? lat : undefined,
      longitude: Number.isFinite(lon) ? lon : undefined,
      eventDate,
      ticketUrl: offerUrl ?? ev.url,
      status: "UPCOMING",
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
  const appId = process.env.BANDSINTOWN_APP_ID;
  if (!appId) throw new SourceUnavailableError("BANDSINTOWN_APP_ID is not configured");
  const url =
    `${BASE}/artists/${encodeURIComponent(artistName)}/events?` +
    `app_id=${encodeURIComponent(appId)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (res.status === 404) return []; // unknown artist
  // Bandsintown answers 403 to every request from an unregistered app_id.
  if (res.status === 401 || res.status === 403) {
    throw new SourceUnavailableError(`Bandsintown ${res.status}`);
  }
  if (!res.ok) throw new Error(`Bandsintown ${res.status}`);
  return parseBandsintownResponse(await res.json(), artistName);
}

export const bandsintown: SourceAdapter = {
  source: "BANDSINTOWN",
  fetchForArtist,
};
