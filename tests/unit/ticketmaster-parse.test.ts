import { afterEach, describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { formatEventTime, formatLongEventDate } from "@/lib/format";
import { parseTicketmasterResponse, ticketmaster } from "@/lib/sources/ticketmaster";

const fix = (p: string) =>
  JSON.parse(readFileSync(join(__dirname, "../../__fixtures__/ticketmaster", p), "utf8"));

const radiohead = fix("radiohead-oslo.json");
const empty = fix("empty.json");

describe("parseTicketmasterResponse", () => {
  it("filters to NO/SE/DK only", () => {
    const hits = parseTicketmasterResponse(radiohead, "Radiohead");
    expect(hits.map((h) => h.externalId).sort()).toEqual(["tm-1", "tm-2", "tm-4"]);
  });

  it("sets source = TICKETMASTER", () => {
    const hits = parseTicketmasterResponse(radiohead, "Radiohead");
    expect(hits.every((h) => h.source === "TICKETMASTER")).toBe(true);
  });

  it("maps venue + city + country + lat/lon", () => {
    const oslo = parseTicketmasterResponse(radiohead, "Radiohead").find((h) => h.externalId === "tm-1")!;
    expect(oslo.venueName).toBe("Sentrum Scene");
    expect(oslo.venueCity).toBe("Oslo");
    expect(oslo.venueCountry).toBe("NO");
    expect(oslo.latitude).toBeCloseTo(59.9139, 3);
    expect(oslo.longitude).toBeCloseTo(10.7522, 3);
  });

  it("uses venue.timezone when provided, falls back to country-based TZ", () => {
    const hits = parseTicketmasterResponse(radiohead, "Radiohead");
    expect(hits.find((h) => h.externalId === "tm-1")?.venueTimezone).toBe("Europe/Oslo");
    // tm-2 venue has no timezone — falls back to country SE → Europe/Stockholm
    expect(hits.find((h) => h.externalId === "tm-2")?.venueTimezone).toBe("Europe/Stockholm");
  });

  it("eventDate is a Date parsed from dates.start.dateTime (UTC)", () => {
    const oslo = parseTicketmasterResponse(radiohead, "Radiohead").find((h) => h.externalId === "tm-1")!;
    expect(oslo.eventDate).toBeInstanceOf(Date);
    expect(oslo.eventDate.toISOString()).toBe("2026-06-15T18:00:00.000Z");
  });

  it("maps artist name from the matching attraction", () => {
    const oslo = parseTicketmasterResponse(radiohead, "Radiohead").find((h) => h.externalId === "tm-1")!;
    expect(oslo.artistName).toBe("Radiohead");
  });

  it("maps ticketUrl from event.url", () => {
    const oslo = parseTicketmasterResponse(radiohead, "Radiohead").find((h) => h.externalId === "tm-1")!;
    expect(oslo.ticketUrl).toBe("https://www.ticketmaster.no/event/radiohead-oslo");
  });

  it("maps status: onsale → UPCOMING, cancelled → CANCELLED, rescheduled → POSTPONED", () => {
    const hits = parseTicketmasterResponse(radiohead, "Radiohead");
    expect(hits.find((h) => h.externalId === "tm-1")?.status).toBe("UPCOMING");
    expect(hits.find((h) => h.externalId === "tm-2")?.status).toBe("POSTPONED");
    expect(hits.find((h) => h.externalId === "tm-4")?.status).toBe("CANCELLED");
  });

  it("returns [] on empty response", () => {
    expect(parseTicketmasterResponse(empty, "Radiohead")).toEqual([]);
  });

  it("returns [] on malformed input", () => {
    expect(parseTicketmasterResponse({}, "Radiohead")).toEqual([]);
    expect(parseTicketmasterResponse(null, "Radiohead")).toEqual([]);
  });

  const event = (over: object, attractions = ["Radiohead"], start: object = { dateTime: "2026-06-15T18:00:00Z" }) => ({
    _embedded: {
      events: [
        {
          id: "e1",
          name: "Some night",
          dates: { start, ...over },
          _embedded: {
            venues: [{ name: "V", city: { name: "Oslo" }, country: { countryCode: "NO" } }],
            attractions: attractions.map((name) => ({ name })),
          },
        },
      ],
    },
  });

  it("finds an artist who is not the headliner, as a row of its own", () => {
    const json = event({}, ["Radiohead", "Sigur Rós"]);
    expect(parseTicketmasterResponse(json, "Radiohead")[0]).toMatchObject({ externalId: "e1", artistName: "Radiohead" });
    expect(parseTicketmasterResponse(json, "Sigur Ros")[0]).toMatchObject({
      externalId: "e1:sigur ros",
      artistName: "Sigur Rós",
    });
  });

  it("drops events the artist is not playing", () => {
    expect(parseTicketmasterResponse(event({}, ["Radiohead Tribute"]), "Radiohead")).toEqual([]);
  });

  it.each(["canceled", "cancelled"])("reads status %s as CANCELLED", (code) => {
    expect(parseTicketmasterResponse(event({ status: { code } }), "Radiohead")[0].status).toBe("CANCELLED");
  });

  it.each([
    { localDate: "2026-06-15" },
    { localDate: "2026-06-15", dateTime: "2026-06-15T10:00:00Z", timeTBA: true },
  ])("keeps a show whose time is not announced, on the right day", (start) => {
    const [hit] = parseTicketmasterResponse(event({}, undefined, start), "Radiohead");
    expect(formatLongEventDate(hit.eventDate, hit.venueTimezone)).toContain("15 June 2026");
    expect(formatEventTime(hit.eventDate, hit.venueTimezone)).toBe("Time TBA");
  });

  it("skips a show whose date is not announced", () => {
    expect(
      parseTicketmasterResponse(event({}, undefined, { localDate: "2026-12-31", dateTBA: true }), "Radiohead"),
    ).toEqual([]);
  });
});

describe("ticketmaster.fetchForArtist", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reads every page", async () => {
    vi.stubEnv("TICKETMASTER_API_KEY", "k");
    const pages: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const page = new URL(url).searchParams.get("page")!;
      pages.push(page);
      const body = structuredClone(radiohead);
      body._embedded.events = [{ ...body._embedded.events[0], id: `p${page}` }];
      body.page.totalPages = 3;
      return Response.json(body);
    }));

    const hits = await ticketmaster.fetchForArtist({ artistName: "Radiohead", spotifyArtistId: "a" });

    expect(pages).toEqual(["0", "1", "2"]);
    expect(hits.map((h) => h.externalId)).toEqual(["p0", "p1", "p2"]);
  });
});
