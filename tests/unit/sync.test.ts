import { describe, it, expect, beforeEach, vi } from "vitest";
import type { PrismaClient, Concert, TrackedArtist, User } from "@prisma/client";
import { runSyncForUser, getDedupedConcertsForUser, _clearFetchCache } from "@/lib/sync";
import { SourceUnavailableError, type SourceAdapter, type ConcertHit } from "@/lib/sources/types";

function mkHit(p: Partial<ConcertHit> & Pick<ConcertHit, "externalId" | "source" | "eventDate">): ConcertHit {
  return {
    artistName: p.artistName ?? "Radiohead",
    venueName: p.venueName ?? "Sentrum Scene",
    venueCity: p.venueCity ?? "Oslo",
    venueCountry: p.venueCountry ?? "NO",
    venueTimezone: p.venueTimezone ?? "Europe/Oslo",
    status: p.status ?? "UPCOMING",
    latitude: p.latitude,
    longitude: p.longitude,
    ticketUrl: p.ticketUrl,
    externalId: p.externalId,
    source: p.source,
    eventDate: p.eventDate,
  };
}

function makeOrchestratorMockPrisma(initial: {
  tracked: Pick<TrackedArtist, "spotifyArtistId" | "name" | "isExcluded">[];
}) {
  const concerts: Concert[] = [];
  const syncLogs: any[] = [];
  const upserts: any[] = [];
  const userUpdates: any[] = [];

  const prisma = {
    trackedArtist: {
      findMany: vi.fn(async (args?: any) => {
        const rows = initial.tracked.map((t, i) => ({
          id: `ta_${i}`,
          userId: "u1",
          spotifyArtistId: t.spotifyArtistId,
          name: t.name,
          imageUrl: null,
          genres: "",
          isExcluded: t.isExcluded,
          createdAt: new Date(),
        }));
        if (args?.where?.isExcluded === false) {
          return rows.filter((r) => !r.isExcluded);
        }
        return rows;
      }),
    },
    concert: {
      upsert: vi.fn(async (args: any) => {
        upserts.push(args);
        const row: Concert = {
          id: `c_${upserts.length}`,
          externalId: args.create.externalId,
          source: args.create.source,
          artistName: args.create.artistName,
          venueName: args.create.venueName,
          venueCity: args.create.venueCity,
          venueCountry: args.create.venueCountry,
          venueTimezone: args.create.venueTimezone,
          latitude: args.create.latitude,
          longitude: args.create.longitude,
          eventDate: args.create.eventDate,
          ticketUrl: args.create.ticketUrl,
          status: args.create.status,
          createdAt: new Date(),
        };
        concerts.push(row);
        return row;
      }),
    },
    syncLog: {
      create: vi.fn(async (args: any) => {
        syncLogs.push(args.data);
        return { id: `sl_${syncLogs.length}`, ...args.data };
      }),
    },
    user: {
      update: vi.fn(async (args: any) => {
        userUpdates.push(args);
        return { id: args.where.id, ...args.data };
      }),
    },
  } as unknown as PrismaClient;

  return { prisma, concerts, syncLogs, upserts, userUpdates };
}

beforeEach(() => _clearFetchCache());

describe("runSyncForUser", () => {
  it("calls each adapter for every non-excluded tracked artist", async () => {
    const { prisma, syncLogs } = makeOrchestratorMockPrisma({
      tracked: [
        { spotifyArtistId: "a1", name: "Radiohead", isExcluded: false },
        { spotifyArtistId: "a2", name: "Sigur Ros", isExcluded: false },
        { spotifyArtistId: "a3", name: "Skipped", isExcluded: true },
      ],
    });

    const tm: SourceAdapter = {
      source: "TICKETMASTER",
      fetchForArtist: vi.fn(async ({ artistName }) => [
        mkHit({
          externalId: `tm-${artistName}`,
          source: "TICKETMASTER",
          eventDate: new Date("2026-06-15T18:00:00Z"),
          artistName,
        }),
      ]),
    };

    const result = await runSyncForUser(prisma, "u1", {
      adapters: [tm],
      sleep: async () => {},
    });

    expect(tm.fetchForArtist).toHaveBeenCalledTimes(2);
    expect(result.perSource.TICKETMASTER.ok).toBe(true);
    expect(result.perSource.TICKETMASTER.concertsFound).toBe(2);
    expect(syncLogs).toHaveLength(1);
    expect(syncLogs[0].status).toBe("OK");
  });

  const artists = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ spotifyArtistId: `a${i}`, name: `Artist ${i}`, isExcluded: false }));
  const hit = (id: string) =>
    mkHit({ externalId: id, source: "TICKETMASTER", eventDate: new Date("2026-06-15T18:00:00Z") });

  it("logs FAIL for a source that is down, and still runs the other sources", async () => {
    const { prisma, syncLogs } = makeOrchestratorMockPrisma({ tracked: artists(1) });
    const broken: SourceAdapter = {
      source: "BANDSINTOWN",
      fetchForArtist: vi.fn(async () => {
        throw new Error("upstream 500");
      }),
    };
    const good: SourceAdapter = { source: "TICKETMASTER", fetchForArtist: vi.fn(async () => [hit("tm-1")]) };

    const result = await runSyncForUser(prisma, "u1", { adapters: [broken, good], sleep: async () => {} });

    expect(result.perSource.BANDSINTOWN.ok).toBe(false);
    expect(result.perSource.TICKETMASTER).toMatchObject({ ok: true, concertsFound: 1 });
    expect(syncLogs.map((l) => [l.source, l.status])).toEqual([
      ["BANDSINTOWN", "FAIL"],
      ["TICKETMASTER", "OK"],
    ]);
    expect(syncLogs[0].errorMessage).toContain("upstream 500");
  });

  it("keeps the concerts it found when some artists fail, and says how many failed", async () => {
    const { prisma, syncLogs, upserts } = makeOrchestratorMockPrisma({ tracked: artists(3) });
    const flaky: SourceAdapter = {
      source: "TICKETMASTER",
      fetchForArtist: vi.fn(async ({ spotifyArtistId }) => {
        if (spotifyArtistId === "a1") throw new Error("timeout");
        return [hit(spotifyArtistId)];
      }),
    };

    await runSyncForUser(prisma, "u1", { adapters: [flaky], sleep: async () => {} });

    expect(upserts).toHaveLength(2);
    expect(syncLogs[0]).toMatchObject({ status: "FAIL", concertsFound: 2 });
    expect(syncLogs[0].errorMessage).toMatch(/1 of 3/);
  });

  it("retries a failed fetch with a growing delay", async () => {
    const { prisma, syncLogs } = makeOrchestratorMockPrisma({ tracked: artists(1) });
    const sleeps: number[] = [];
    const fetchForArtist = vi
      .fn()
      .mockRejectedValueOnce(new Error("503"))
      .mockRejectedValueOnce(new Error("503"))
      .mockResolvedValueOnce([hit("tm-1")]);

    await runSyncForUser(prisma, "u1", {
      adapters: [{ source: "TICKETMASTER", fetchForArtist }],
      sleep: async (ms) => void sleeps.push(ms),
    });

    expect(sleeps.slice(0, 2)).toEqual([1000, 2000]);
    expect(syncLogs[0]).toMatchObject({ status: "OK", concertsFound: 1 });
  });

  it("gives up on a source after three artists in a row fail", async () => {
    const { prisma, syncLogs } = makeOrchestratorMockPrisma({ tracked: artists(10) });
    const down: SourceAdapter = {
      source: "TICKETMASTER",
      fetchForArtist: vi.fn(async () => {
        throw new Error("503");
      }),
    };

    await runSyncForUser(prisma, "u1", { adapters: [down], sleep: async () => {} });

    expect(down.fetchForArtist).toHaveBeenCalledTimes(9); // 3 artists, 3 tries each
    expect(syncLogs[0].status).toBe("FAIL");
  });

  it("stops at once, without retrying, when a source refuses us", async () => {
    const { prisma, syncLogs } = makeOrchestratorMockPrisma({ tracked: artists(5) });
    const refused: SourceAdapter = {
      source: "TICKETMASTER",
      fetchForArtist: vi.fn(async () => {
        throw new SourceUnavailableError("Ticketmaster 401");
      }),
    };

    await runSyncForUser(prisma, "u1", { adapters: [refused], sleep: async () => {} });

    expect(refused.fetchForArtist).toHaveBeenCalledTimes(1);
    expect(syncLogs[0]).toMatchObject({ status: "FAIL", errorMessage: "Ticketmaster 401" });
  });

  it("starts no new lookup after the deadline, and says how far it got", async () => {
    const { prisma, syncLogs } = makeOrchestratorMockPrisma({ tracked: artists(5) });
    let time = 1_000_000_000_000;
    const slow: SourceAdapter = {
      source: "TICKETMASTER",
      fetchForArtist: vi.fn(async () => {
        time += 1000;
        return [];
      }),
    };

    await runSyncForUser(prisma, "u1", {
      adapters: [slow],
      sleep: async () => {},
      clock: () => time,
      deadline: time + 2000,
    });

    expect(slow.fetchForArtist).toHaveBeenCalledTimes(2);
    expect(syncLogs[0].errorMessage).toBe("stopped at the time limit after 2 of 5 artists");
  });

  it("respects the 6h cache — re-running immediately doesn't call adapter again", async () => {
    const { prisma } = makeOrchestratorMockPrisma({
      tracked: [{ spotifyArtistId: "a1", name: "Artist", isExcluded: false }],
    });
    const tm: SourceAdapter = {
      source: "TICKETMASTER",
      fetchForArtist: vi.fn(async () => []),
    };

    await runSyncForUser(prisma, "u1", { adapters: [tm], sleep: async () => {} });
    await runSyncForUser(prisma, "u1", { adapters: [tm], sleep: async () => {} });
    expect(tm.fetchForArtist).toHaveBeenCalledTimes(1);
  });

  it("stamps User.lastConcertSyncAt", async () => {
    const { prisma, userUpdates } = makeOrchestratorMockPrisma({
      tracked: [{ spotifyArtistId: "a1", name: "Artist", isExcluded: false }],
    });
    const tm: SourceAdapter = {
      source: "TICKETMASTER",
      fetchForArtist: vi.fn(async () => []),
    };
    await runSyncForUser(prisma, "u1", { adapters: [tm], sleep: async () => {} });
    expect(userUpdates).toHaveLength(1);
    expect(userUpdates[0].data.lastConcertSyncAt).toBeInstanceOf(Date);
  });
});

// ============================================================
// getDedupedConcertsForUser
// ============================================================

function mkConcert(p: Partial<Concert> & Pick<Concert, "id" | "source" | "artistName" | "venueCity" | "eventDate">): Concert {
  return {
    externalId: p.externalId ?? `ext-${p.id}`,
    artistName: p.artistName,
    venueName: p.venueName ?? "Venue",
    venueCity: p.venueCity,
    venueCountry: p.venueCountry ?? "NO",
    venueTimezone: p.venueTimezone ?? "Europe/Oslo",
    latitude: p.latitude ?? null,
    longitude: p.longitude ?? null,
    eventDate: p.eventDate,
    ticketUrl: p.ticketUrl ?? null,
    status: p.status ?? "UPCOMING",
    createdAt: new Date(),
    id: p.id,
    source: p.source,
  } as Concert;
}

function makeQueryMockPrisma(args: {
  user: Partial<User>;
  tracked: Pick<TrackedArtist, "name" | "isExcluded">[];
  concerts: Concert[];
}) {
  return {
    user: {
      findUnique: vi.fn(async () => ({
        id: "u1",
        spotifyId: "s",
        email: null,
        emailVerified: null,
        name: null,
        image: null,
        cityName: "Bergen",
        latitude: 60.39,
        longitude: 5.32,
        radiusKm: 100,
        notificationsEnabled: true,
        notificationFrequency: "DAILY_DIGEST",
        lastArtistSyncAt: null,
        lastConcertSyncAt: null,
        createdAt: new Date(),
        ...args.user,
      })),
    },
    trackedArtist: {
      findMany: vi.fn(async () => args.tracked.map((t, i) => ({ id: `ta_${i}`, ...t }))),
    },
    concert: { findMany: vi.fn(async () => args.concerts) },
  } as unknown as PrismaClient;
}

describe("getDedupedConcertsForUser", () => {
  const FUTURE = new Date("2026-06-15T18:00:00Z");

  it("returns only concerts from tracked artists within radius", async () => {
    const prisma = makeQueryMockPrisma({
      user: { latitude: 60.39, longitude: 5.32, radiusKm: 100 }, // Bergen
      tracked: [{ name: "Radiohead", isExcluded: false }],
      concerts: [
        // Bergen — in range (distance 0)
        mkConcert({ id: "in", source: "TICKETMASTER", artistName: "Radiohead", venueCity: "Bergen", eventDate: FUTURE, latitude: 60.39, longitude: 5.32 }),
        // Oslo — ~308km away, out of 100km radius
        mkConcert({ id: "out", source: "TICKETMASTER", artistName: "Radiohead", venueCity: "Oslo", eventDate: FUTURE, latitude: 59.91, longitude: 10.75 }),
        // Untracked artist
        mkConcert({ id: "notTracked", source: "TICKETMASTER", artistName: "Untracked", venueCity: "Bergen", eventDate: FUTURE, latitude: 60.39, longitude: 5.32 }),
      ],
    });

    const out = await getDedupedConcertsForUser(prisma, "u1");
    expect(out).toHaveLength(1);
    expect(out[0].representative.id).toBe("in");
    expect(out[0].distanceKm).toBeCloseTo(0, 0);
  });

  it("country-wide (radiusKm=9999) includes NO/SE/DK regardless of distance", async () => {
    const prisma = makeQueryMockPrisma({
      user: { latitude: 60.39, longitude: 5.32, radiusKm: 9999 },
      tracked: [{ name: "Radiohead", isExcluded: false }],
      concerts: [
        mkConcert({ id: "oslo", source: "TICKETMASTER", artistName: "Radiohead", venueCity: "Oslo", eventDate: FUTURE, venueCountry: "NO" }),
        mkConcert({ id: "sthlm", source: "TICKETMASTER", artistName: "Radiohead", venueCity: "Stockholm", eventDate: FUTURE, venueCountry: "SE" }),
        mkConcert({ id: "berlin", source: "TICKETMASTER", artistName: "Radiohead", venueCity: "Berlin", eventDate: FUTURE, venueCountry: "DE" }),
      ],
    });
    const out = await getDedupedConcertsForUser(prisma, "u1");
    expect(out.map((g) => g.representative.id).sort()).toEqual(["oslo", "sthlm"]);
  });

  const radiohead = (id: string, source: Concert["source"], status: Concert["status"]) =>
    mkConcert({ id, source, status, artistName: "Radiohead", venueCity: "Bergen", eventDate: FUTURE });

  it("excludes a show the leading source has cancelled, even if another source still lists it", async () => {
    const prisma = makeQueryMockPrisma({
      user: {},
      tracked: [{ name: "Radiohead", isExcluded: false }],
      concerts: [radiohead("tm", "TICKETMASTER", "CANCELLED"), radiohead("bit", "BANDSINTOWN", "UPCOMING")],
    });
    expect(await getDedupedConcertsForUser(prisma, "u1")).toEqual([]);
  });

  it("keeps a show when only one of the leading source's listings is cancelled", async () => {
    const prisma = makeQueryMockPrisma({
      user: {},
      tracked: [{ name: "Radiohead", isExcluded: false }],
      concerts: [radiohead("presale", "TICKETMASTER", "CANCELLED"), radiohead("sale", "TICKETMASTER", "UPCOMING")],
    });
    const [show] = await getDedupedConcertsForUser(prisma, "u1");
    expect(show.representative.id).toBe("sale");
    expect(show.concertIds).toEqual(["presale", "sale"]);
  });

  it("returns [] when no tracked artists", async () => {
    const prisma = makeQueryMockPrisma({
      user: {},
      tracked: [],
      concerts: [],
    });
    const out = await getDedupedConcertsForUser(prisma, "u1");
    expect(out).toEqual([]);
  });
});
