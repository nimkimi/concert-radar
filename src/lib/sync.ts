import type { Concert, PrismaClient, Source, TrackedArtist, User } from "@prisma/client";
import { activeAdapters as defaultActiveAdapters } from "./sources/registry";
import { SourceUnavailableError, type ConcertHit, type SourceAdapter } from "./sources/types";
import { groupForDashboard, type DashboardConcert } from "./dedup";
import { normalizeArtistName } from "./normalize";
import { haversineKm } from "./geo";

const FETCH_DELAY_MS = 100;
const RETRY_DELAYS_MS = [1000, 2000];
const MAX_FAILURES_IN_A_ROW = 3;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const COUNTRY_WIDE_RADIUS = 9999;

// Process-wide cache. Keyed on `${source}:${spotifyArtistId}`. Cleared on
// process restart, which is fine for a daily cron with shared rate limits.
const fetchCache = new Map<string, number>();

export type RunSyncOptions = {
  adapters?: SourceAdapter[];
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  clock?: () => number; // for cache TTL and deadline (DI to make tests deterministic)
  /** Clock time after which no new lookup starts. */
  deadline?: number;
};

export type RunSyncResult = {
  newConcerts: Concert[];
  perSource: Record<Source, { ok: boolean; concertsFound: number; error?: string }>;
};

async function fetchWithRetry(
  adapter: SourceAdapter,
  artist: TrackedArtist,
  sleep: (ms: number) => Promise<void>,
): Promise<ConcertHit[]> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await adapter.fetchForArtist({
        artistName: artist.name,
        spotifyArtistId: artist.spotifyArtistId,
      });
    } catch (err) {
      if (err instanceof SourceUnavailableError || attempt === RETRY_DELAYS_MS.length) throw err;
      await sleep(RETRY_DELAYS_MS[attempt]);
    }
  }
}

export async function runSyncForUser(
  prisma: PrismaClient,
  userId: string,
  opts: RunSyncOptions = {},
): Promise<RunSyncResult> {
  const adapters = opts.adapters ?? defaultActiveAdapters();
  const now = opts.now ?? (() => new Date());
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const clock = opts.clock ?? (() => Date.now());

  const artists = await prisma.trackedArtist.findMany({
    where: { userId, isExcluded: false },
  });
  if (opts.deadline) {
    // Start somewhere new each run, so a list too long for one run is covered over several.
    artists.push(...artists.splice(0, Math.floor(Math.random() * artists.length)));
  }

  const perSource = {} as RunSyncResult["perSource"];
  const allNewConcerts: Concert[] = [];

  for (const adapter of adapters) {
    const start = clock();
    let concertsFound = 0;
    let error: string | undefined;
    let failed = 0;
    let failedInARow = 0;

    try {
      for (const [i, artist] of artists.entries()) {
        if (opts.deadline && clock() >= opts.deadline) {
          error = `stopped at the time limit after ${i} of ${artists.length} artists`;
          break;
        }
        const cacheKey = `${adapter.source}:${artist.spotifyArtistId}`;
        const last = fetchCache.get(cacheKey) ?? 0;
        if (clock() - last < CACHE_TTL_MS) continue;

        let hits: ConcertHit[];
        try {
          hits = await fetchWithRetry(adapter, artist, sleep);
          failedInARow = 0;
        } catch (err) {
          if (err instanceof SourceUnavailableError) throw err;
          console.warn(`[sync] ${adapter.source} failed for ${artist.name}:`, err);
          failed += 1;
          failedInARow += 1;
          const message = err instanceof Error ? err.message : String(err);
          error = `${failed} of ${artists.length} artists failed, last: ${message}`;
          if (failedInARow === MAX_FAILURES_IN_A_ROW) break;
          continue;
        }
        fetchCache.set(cacheKey, clock());
        concertsFound += hits.length;

        for (const hit of hits) {
          const { externalId, source, artistName, ...changing } = hit;
          const upserted = await prisma.concert.upsert({
            where: { externalId_source: { externalId, source } },
            create: { externalId, source, artistName: artistName || artist.name, ...changing },
            update: changing,
          });
          // upsert doesn't tell us "was it new" — detect via createdAt.
          if (clock() - upserted.createdAt.getTime() < 60_000) {
            allNewConcerts.push(upserted);
          }
        }
        await sleep(FETCH_DELAY_MS);
      }
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
    perSource[adapter.source] = { ok: !error, concertsFound, error };

    await prisma.syncLog.create({
      data: {
        source: adapter.source,
        status: error ? "FAIL" : "OK",
        errorMessage: error ?? null,
        durationMs: clock() - start,
        concertsFound,
      },
    });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { lastConcertSyncAt: now() },
  });

  return { newConcerts: allNewConcerts, perSource };
}

// Test hook only — clears the in-memory 6h cache.
export function _clearFetchCache(): void {
  fetchCache.clear();
}

// ============================================================
// Dashboard query
// ============================================================

export type DashboardConcertWithDistance = DashboardConcert & {
  distanceKm: number | null;
};

export async function getDedupedConcertsForUser(
  prisma: PrismaClient,
  userId: string,
  opts: { now?: () => Date } = {},
): Promise<DashboardConcertWithDistance[]> {
  const now = (opts.now ?? (() => new Date()))();

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return [];

  const artists = await prisma.trackedArtist.findMany({
    where: { userId, isExcluded: false },
  });
  if (artists.length === 0) return [];

  const trackedNames = new Set(artists.map((a) => normalizeArtistName(a.name)));

  const concerts = await prisma.concert.findMany({
    where: { eventDate: { gt: now } },
  });

  const tracked = concerts.filter((c) =>
    trackedNames.has(normalizeArtistName(c.artistName)),
  );

  const inRange = filterByRadius(tracked, user);
  // Cancelled rows are dropped after grouping: a show the leading source calls
  // cancelled must not live on through another source that has not caught up.
  const grouped = groupForDashboard(inRange).filter(
    (g) => g.representative.status !== "CANCELLED",
  );

  return grouped.map((g) => ({
    ...g,
    distanceKm: distanceFor(g.representative, user),
  }));
}

function distanceFor(c: Concert, user: User): number | null {
  if (
    user.latitude == null ||
    user.longitude == null ||
    c.latitude == null ||
    c.longitude == null
  ) {
    return null;
  }
  return haversineKm(
    { lat: user.latitude, lon: user.longitude },
    { lat: c.latitude, lon: c.longitude },
  );
}

function filterByRadius(concerts: Concert[], user: User): Concert[] {
  if (user.radiusKm === COUNTRY_WIDE_RADIUS) {
    return concerts.filter((c) => ["NO", "SE", "DK"].includes(c.venueCountry));
  }
  if (user.latitude == null || user.longitude == null) return concerts;
  return concerts.filter((c) => {
    const d = distanceFor(c, user);
    return d == null || d <= user.radiusKm;
  });
}

// Re-export so consumers don't have to know about the internal split.
export type { DashboardConcert };
export { normalizeArtistName };

// Helper for callers that already have an `artists` list and want to know
// if a tracked artist still has any upcoming row attached.
export function _matchTrackedArtists(
  concerts: Concert[],
  tracked: Pick<TrackedArtist, "name">[],
): Concert[] {
  const names = new Set(tracked.map((a) => normalizeArtistName(a.name)));
  return concerts.filter((c) => names.has(normalizeArtistName(c.artistName)));
}
