// red-probe: characterization
import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/cron/sync/route";
import { encrypt } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { _clearFetchCache } from "@/lib/sync";

const run = (secret = "test-cron-secret") =>
  GET(new NextRequest("http://localhost/api/cron/sync", { headers: { authorization: `Bearer ${secret}` } }));

const SHOW_DATE = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 19) + "Z";

/** Every outside service, answering from memory. Collects who was emailed. */
function fakeWorld({ emailAccepted = true, spotifyDownFor = "" } = {}) {
  const emails: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init: RequestInit = {}) => {
      const url = new URL(input);
      if (url.host === "api.spotify.com") {
        if (new Headers(init.headers).get("authorization") === `Bearer token-${spotifyDownFor}`) {
          return new Response("down", { status: 500 });
        }
        const items = [{ id: "sigrid", name: "Sigrid" }];
        if (url.pathname.endsWith("/following")) return Response.json({ artists: { items: [] } });
        if (url.pathname.endsWith("/albums")) return Response.json({ items: [] });
        return Response.json({ items });
      }
      if (url.host === "app.ticketmaster.com") {
        return Response.json({
          _embedded: {
            events: [
              {
                id: "tm-1",
                dates: { start: { dateTime: SHOW_DATE } },
                _embedded: {
                  venues: [{ name: "USF Verftet", city: { name: "Bergen" }, country: { countryCode: "NO" } }],
                  attractions: [{ name: "Sigrid" }],
                },
              },
            ],
          },
        });
      }
      if (url.host === "rest.bandsintown.com") return Response.json([]);
      if (url.host === "api.resend.com") {
        if (!emailAccepted) return Response.json({ name: "rate_limit_exceeded", message: "slow down" }, { status: 429 });
        emails.push(JSON.parse(init.body as string).to);
        return Response.json({ id: "e1" });
      }
      throw new Error(`unexpected request to ${url.host}`);
    }),
  );
  return emails;
}

const addUser = (id: string) =>
  prisma.user.create({
    data: {
      id,
      spotifyId: id,
      email: `${id}@example.com`,
      accounts: {
        create: {
          type: "oauth",
          provider: "spotify",
          providerAccountId: id,
          access_token: encrypt(`token-${id}`, process.env.TOKEN_ENCRYPTION_KEY!),
        },
      },
    },
  });

beforeEach(async () => {
  vi.stubEnv("TICKETMASTER_API_KEY", "k");
  vi.stubEnv("BANDSINTOWN_APP_ID", "k");
  vi.stubEnv("RESEND_API_KEY", "k");
  vi.stubEnv("RESEND_FROM", "alerts@example.com");
  vi.spyOn(console, "error").mockImplementation(() => {});
  _clearFetchCache();
  await prisma.user.deleteMany();
  await prisma.concert.deleteMany();
});

it("refuses a caller without the secret", async () => {
  await addUser("ada");
  const emails = fakeWorld();
  expect((await run("wrong")).status).toBe(401);
  expect(emails).toEqual([]);
});

it("finds a show, emails it, and stays quiet about it the next day", async () => {
  await addUser("ada");
  const emails = fakeWorld();

  expect(await (await run()).json()).toMatchObject({ users: 1, concertsSynced: 1, digestsSent: 1, errors: [] });
  _clearFetchCache();
  expect(await (await run()).json()).toMatchObject({ digestsSent: 0, errors: [] });

  expect(emails).toEqual(["ada@example.com"]);
});

it("tries again the next day when the email was refused", async () => {
  await addUser("ada");
  fakeWorld({ emailAccepted: false });
  const { digestsSent, errors } = await (await run()).json();
  expect(digestsSent).toBe(0);
  expect(errors[0].message).toContain("slow down");

  const emails = fakeWorld();
  expect(await (await run()).json()).toMatchObject({ digestsSent: 1 });
  expect(emails).toEqual(["ada@example.com"]);
});

it("serves the other users when Spotify fails for one", async () => {
  await addUser("ada");
  await addUser("bo");
  const emails = fakeWorld({ spotifyDownFor: "ada" });

  const report = await (await run()).json();

  expect(report.errors).toHaveLength(1);
  expect(report.errors[0].userId).toBe("ada");
  expect(emails).toEqual(["bo@example.com"]);
});

it("sends nothing to a user who turned notifications off", async () => {
  await addUser("ada");
  await prisma.user.update({ where: { id: "ada" }, data: { notificationsEnabled: false } });
  const emails = fakeWorld();
  expect(await (await run()).json()).toMatchObject({ concertsSynced: 1, digestsSent: 0 });
  expect(emails).toEqual([]);
});
