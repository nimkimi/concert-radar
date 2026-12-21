import type { PrismaClient } from "@prisma/client";
import { createSpotifyClient, syncArtistsForUser } from "./spotify";
import { runSyncForUser, type RunSyncResult } from "./sync";

/** Leaves a minute of a 300-second function for what follows the sync. */
export const SYNC_BUDGET_MS = 240_000;

export type SyncUserResult = RunSyncResult & {
  artistsSynced: number;
  /** Set when Spotify could not be read; concerts were then fetched for the artists already known. */
  artistError?: string;
};

/** Refreshes one user's artists from Spotify, then their concerts. */
export async function syncUser(
  prisma: PrismaClient,
  userId: string,
  opts: { deadline: number },
): Promise<SyncUserResult> {
  let artistsSynced = 0;
  let artistError: string | undefined;
  try {
    const spotify = createSpotifyClient(prisma, userId);
    artistsSynced = (await syncArtistsForUser(prisma, userId, spotify)).upserted;
  } catch (err) {
    artistError = err instanceof Error ? err.message : String(err);
    console.error(`[sync] artists for user ${userId} failed:`, err);
  }
  return { artistsSynced, artistError, ...(await runSyncForUser(prisma, userId, opts)) };
}
