// red-probe: characterization
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";

const { auth, signOut } = vi.hoisted(() => ({ auth: vi.fn(), signOut: vi.fn() }));
vi.mock("@/lib/auth/nextauth", () => ({ auth, signOut }));

import { POST as deleteAccount } from "@/app/api/account/delete/route";
import { POST as excludeArtist } from "@/app/api/artists/exclude/route";
import { GET as cities } from "@/app/api/cities/route";
import { POST as settings } from "@/app/api/settings/route";
import { POST as syncArtists } from "@/app/api/sync-artists/route";
import { POST as syncNow } from "@/app/api/sync-now/route";

const post = (body: unknown) =>
  new NextRequest("http://localhost/api", { method: "POST", body: JSON.stringify(body) });

const SETTINGS = {
  cityName: "Bergen",
  latitude: 60.39,
  longitude: 5.32,
  radiusKm: 100,
  notificationsEnabled: false,
  notificationFrequency: "INSTANT",
};

beforeEach(async () => {
  vi.clearAllMocks();
  await prisma.user.deleteMany();
  for (const id of ["ada", "bo"]) {
    await prisma.user.create({
      data: {
        id,
        spotifyId: id,
        trackedArtists: { create: { id: `artist-${id}`, spotifyArtistId: "x", name: "Sigrid" } },
        accounts: { create: { type: "oauth", provider: "spotify", providerAccountId: id } },
      },
    });
  }
});

describe("without a session", () => {
  beforeEach(() => auth.mockResolvedValue(null));

  it.each([
    ["account/delete", () => deleteAccount()],
    ["artists/exclude", () => excludeArtist(post({ artistId: "artist-ada", isExcluded: true }))],
    ["cities", () => cities(new NextRequest("http://localhost/api/cities?q=oslo"))],
    ["settings", () => settings(post(SETTINGS))],
    ["sync-artists", () => syncArtists()],
    ["sync-now", () => syncNow()],
  ])("%s answers 401", async (_name, call) => {
    expect((await call()).status).toBe(401);
  });
});

describe("signed in as ada", () => {
  beforeEach(() => auth.mockResolvedValue({ user: { id: "ada" } }));

  it("cannot hide another user's artist", async () => {
    const res = await excludeArtist(post({ artistId: "artist-bo", isExcluded: true }));
    expect(res.status).toBe(404);
    const artist = await prisma.trackedArtist.findUniqueOrThrow({ where: { id: "artist-bo" } });
    expect(artist.isExcluded).toBe(false);
  });

  it("changes only her own settings, even when the body names another user", async () => {
    expect((await settings(post({ ...SETTINGS, id: "bo", userId: "bo" }))).status).toBe(200);
    const users = await prisma.user.findMany({ orderBy: { id: "asc" } });
    expect(users.map((u) => u.cityName)).toEqual(["Bergen", null]);
  });

  it("deletes her account with everything in it, and leaves other users alone", async () => {
    expect((await deleteAccount()).status).toBe(200);
    expect(signOut).toHaveBeenCalled();
    expect(await prisma.user.findMany({ select: { id: true } })).toEqual([{ id: "bo" }]);
    expect(await prisma.trackedArtist.count()).toBe(1);
    expect(await prisma.account.count()).toBe(1);
  });
});
