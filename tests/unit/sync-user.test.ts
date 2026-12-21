import { beforeEach, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import * as spotify from "@/lib/spotify";
import * as sync from "@/lib/sync";
import { syncUser } from "@/lib/sync-user";

const prisma = {} as PrismaClient;
const newConcerts = [{ id: "c1" }] as never;

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(sync, "runSyncForUser").mockResolvedValue({ newConcerts, perSource: {} as never });
});

it("still fetches concerts when Spotify cannot be read", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(spotify, "syncArtistsForUser").mockRejectedValue(new Error("token refresh failed: 400"));

  const result = await syncUser(prisma, "u1", { deadline: 1 });

  expect(result).toMatchObject({ artistsSynced: 0, artistError: "token refresh failed: 400", newConcerts });
});

it("reports how many artists were refreshed", async () => {
  vi.spyOn(spotify, "syncArtistsForUser").mockResolvedValue({ upserted: 12 } as never);
  expect(await syncUser(prisma, "u1", { deadline: 1 })).toMatchObject({ artistsSynced: 12, newConcerts });
});
