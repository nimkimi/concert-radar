// red-probe: characterization
import { beforeEach, expect, it, vi } from "vitest";
import { getAccountTokens } from "@/lib/auth/encrypted-adapter";
import { encrypt } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { createSpotifyClient } from "@/lib/spotify";

const KEY = process.env.TOKEN_ENCRYPTION_KEY!;

/** Accepts only the token "new", and hands it out in exchange for a refresh token. */
function fakeSpotify(refresh: () => Response) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      if (url.startsWith("https://accounts.spotify.com")) {
        calls.push(`refresh with ${(init.body as URLSearchParams).get("refresh_token")}`);
        return refresh();
      }
      const token = new Headers(init.headers).get("authorization");
      calls.push(`read with ${token}`);
      return token === "Bearer new"
        ? Response.json({ items: [{ id: "a", name: "Sigrid" }] })
        : new Response("expired", { status: 401 });
    }),
  );
  return calls;
}

beforeEach(async () => {
  await prisma.user.deleteMany();
  await prisma.user.create({
    data: {
      id: "u1",
      spotifyId: "s1",
      accounts: {
        create: {
          type: "oauth",
          provider: "spotify",
          providerAccountId: "s1",
          access_token: encrypt("old", KEY),
          refresh_token: encrypt("refresh-1", KEY),
        },
      },
    },
  });
});

it("refreshes an expired token, repeats the call and stores the new token encrypted", async () => {
  const calls = fakeSpotify(() => Response.json({ access_token: "new", expires_in: 3600 }));

  const artists = await createSpotifyClient(prisma, "u1").getTopArtists();

  expect(artists.map((a) => a.name)).toEqual(["Sigrid"]);
  expect(calls).toEqual(["read with Bearer old", "refresh with refresh-1", "read with Bearer new"]);
  const row = await prisma.account.findFirstOrThrow();
  expect(row.access_token).not.toContain("new");
  // Spotify sent no new refresh token, so the old one stays.
  expect(await getAccountTokens(prisma, "u1", KEY)).toMatchObject({
    accessToken: "new",
    refreshToken: "refresh-1",
  });
});

it("stores a replacement refresh token when Spotify sends one", async () => {
  fakeSpotify(() => Response.json({ access_token: "new", refresh_token: "refresh-2", expires_in: 3600 }));
  await createSpotifyClient(prisma, "u1").getTopArtists();
  expect(await getAccountTokens(prisma, "u1", KEY)).toMatchObject({ refreshToken: "refresh-2" });
});

it("fails, and keeps the stored tokens, when Spotify refuses the refresh", async () => {
  fakeSpotify(() => new Response("invalid_grant", { status: 400 }));
  await expect(createSpotifyClient(prisma, "u1").getTopArtists()).rejects.toThrow(/refresh failed: 400/);
  expect(await getAccountTokens(prisma, "u1", KEY)).toMatchObject({ accessToken: "old" });
});
