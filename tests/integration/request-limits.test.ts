import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

const { auth, syncUser, syncArtistsForUser } = vi.hoisted(() => ({
  auth: vi.fn(),
  syncUser: vi.fn(),
  syncArtistsForUser: vi.fn(),
}));
vi.mock("@/lib/auth/nextauth", () => ({ auth }));
vi.mock("@/lib/sync-user", () => ({ SYNC_BUDGET_MS: 1000, syncUser }));
vi.mock("@/lib/spotify", () => ({ createSpotifyClient: vi.fn(), syncArtistsForUser }));

import { GET as cities } from "@/app/api/cities/route";
import { POST as syncArtists } from "@/app/api/sync-artists/route";
import { POST as syncNow } from "@/app/api/sync-now/route";

const MINUTE = 60_000;

beforeEach(async () => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  await prisma.user.deleteMany();
  await prisma.user.create({ data: { id: "u1", spotifyId: "s1" } });
  auth.mockResolvedValue({ user: { id: "u1" } });
  syncUser.mockResolvedValue({ newConcerts: [], perSource: {} });
  syncArtistsForUser.mockResolvedValue({ upserted: 3 });
});

describe.each([
  { name: "sync-now", post: syncNow, work: syncUser, field: "lastConcertSyncAt" },
  { name: "sync-artists", post: syncArtists, work: syncArtistsForUser, field: "lastArtistSyncAt" },
])("$name", ({ post, work, field }) => {
  const lastSync = (msAgo: number) =>
    prisma.user.update({ where: { id: "u1" }, data: { [field]: new Date(Date.now() - msAgo) } });

  it("does the work once when requests arrive together", async () => {
    const statuses = (await Promise.all([post(), post(), post()])).map((r) => r.status);
    expect(statuses.sort()).toEqual([200, 429, 429]);
    expect(work).toHaveBeenCalledTimes(1);
  });

  it("answers 429 with the time left within five minutes of the last sync", async () => {
    await lastSync(4 * MINUTE);
    const res = await post();
    expect(res.status).toBe(429);
    const { retryAfterSec } = await res.json();
    expect(retryAfterSec).toBeGreaterThan(50);
    expect(retryAfterSec).toBeLessThanOrEqual(60);
    expect(work).not.toHaveBeenCalled();
  });

  it("runs again after five minutes", async () => {
    await lastSync(6 * MINUTE);
    expect((await post()).status).toBe(200);
  });

  it("does not pass the error text on", async () => {
    work.mockRejectedValue(new Error("internal detail"));
    const res = await post();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "sync_failed" });
  });
});

describe("cities", () => {
  const search = (q: string) => cities(new NextRequest(`http://localhost/api/cities?q=${q}`));

  it("answers 429 after thirty searches in a minute, and sends no more upstream", async () => {
    const fetch = vi.fn(async () => Response.json([]));
    vi.stubGlobal("fetch", fetch);
    for (let i = 0; i < 30; i++) expect((await search(`oslo${i}`)).status).toBe(200);
    expect((await search("oslo")).status).toBe(429);
    expect(fetch).toHaveBeenCalledTimes(30);

    auth.mockResolvedValue({ user: { id: "someone-else" } });
    expect((await search("oslo")).status).toBe(200);
  });

  it("does not send an overlong query upstream", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    auth.mockResolvedValue({ user: { id: "u3" } });
    expect(await (await search("x".repeat(101))).json()).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });
});
