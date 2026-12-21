import { describe, it, expect, vi } from "vitest";
import type { Concert, PrismaClient, User } from "@prisma/client";
import type { Resend } from "resend";
import { filterUnsent, sendDigest, sendInstantAlerts } from "@/lib/email";
import { unsubscribeToken } from "@/lib/unsubscribe";

const USER = {
  id: "u1",
  email: "kristoffer@example.com",
  name: "Kristoffer",
  notificationsEnabled: true,
} as User;

// A show listed by two sources, so it covers two Concert rows.
const show = (id: string) => ({
  concertIds: [id, `${id}-other-source`],
  representative: {
    id,
    artistName: `Artist ${id}`,
    venueName: "Sentrum Scene",
    venueCity: "Oslo",
    venueTimezone: "Europe/Oslo",
    eventDate: new Date("2026-06-15T18:00:00Z"),
    ticketUrl: null,
  } as Concert,
});

function fakes(reply: (n: number) => { data: unknown; error: unknown } = () => ({ data: { id: "e" }, error: null })) {
  const logged: string[] = [];
  const events: string[] = [];
  const prisma = {
    notificationLog: {
      createMany: vi.fn(async ({ data }: { data: { concertId: string }[] }) => {
        logged.push(...data.map((d) => d.concertId));
        events.push("log");
        return { count: data.length };
      }),
    },
  } as unknown as PrismaClient;
  const send = vi.fn(async () => {
    events.push("send");
    return reply(send.mock.calls.length);
  });
  const sleep = vi.fn(async () => {
    events.push("sleep");
  });
  const opts = { resend: { emails: { send } } as unknown as Resend, from: "a@example.com", sleep };
  return { prisma, logged, events, send, opts };
}

const REJECTED = { data: null, error: { name: "rate_limit_exceeded", message: "Too many requests" } };

describe("sendDigest", () => {
  it("logs the concerts once the provider has accepted the email", async () => {
    const f = fakes();
    expect(await sendDigest(f.prisma, USER, [show("a"), show("b")], f.opts)).toBe(true);
    expect(f.events).toEqual(["send", "log"]);
    expect(f.logged).toEqual(["a", "a-other-source", "b", "b-other-source"]);
  });

  it("carries a working unsubscribe link in the body, the text and the mail headers", async () => {
    const f = fakes();
    await sendDigest(f.prisma, USER, [show("a")], f.opts);
    const mail = (f.send.mock.calls as unknown[][])[0][0] as {
      html: string;
      text: string;
      headers: Record<string, string>;
    };
    const page = `https://radar.example/unsubscribe?token=${unsubscribeToken("u1")}`;
    expect(mail.html).toContain(page);
    expect(mail.html).not.toContain('href="#"');
    expect(mail.text).toContain(page);
    expect(mail.headers).toEqual({
      "List-Unsubscribe": `<https://radar.example/api/unsubscribe?token=${unsubscribeToken("u1")}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });

  it("throws and logs nothing when the provider returns an error", async () => {
    const f = fakes(() => REJECTED);
    await expect(sendDigest(f.prisma, USER, [show("a")], f.opts)).rejects.toThrow(/Too many requests/);
    expect(f.logged).toEqual([]);
  });

  it("reports not sent, and logs nothing, for a user without an email address", async () => {
    const f = fakes();
    expect(await sendDigest(f.prisma, { ...USER, email: null }, [show("a")], f.opts)).toBe(false);
    expect(f.logged).toEqual([]);
  });

  it("throws when the sender is not configured", async () => {
    const f = fakes();
    vi.stubEnv("RESEND_FROM", "");
    await expect(
      sendDigest(f.prisma, USER, [show("a")], { ...f.opts, from: undefined }),
    ).rejects.toThrow(/RESEND_FROM/);
    vi.stubEnv("RESEND_API_KEY", "");
    await expect(
      sendDigest(f.prisma, USER, [show("a")], { ...f.opts, resend: undefined }),
    ).rejects.toThrow(/RESEND_API_KEY/);
    vi.unstubAllEnvs();
    expect(f.logged).toEqual([]);
  });
});

describe("sendInstantAlerts", () => {
  it("sends one email per concert, pausing between them", async () => {
    const f = fakes();
    expect(await sendInstantAlerts(f.prisma, USER, [show("a"), show("b")], f.opts)).toBe(2);
    expect(f.events).toEqual(["send", "log", "sleep", "send", "log"]);
  });

  it("keeps what was sent and leaves the rest unlogged when a later send fails", async () => {
    const f = fakes((n) => (n === 2 ? REJECTED : { data: { id: "e" }, error: null }));
    await expect(
      sendInstantAlerts(f.prisma, USER, [show("a"), show("b"), show("c")], f.opts),
    ).rejects.toThrow();
    expect(f.logged).toEqual(["a", "a-other-source"]);
  });
});

describe("filterUnsent", () => {
  it("skips a show already announced through another source", async () => {
    // "a" was emailed from Bandsintown; Ticketmaster has since taken over as the representative.
    const prisma = {
      notificationLog: { findMany: vi.fn(async () => [{ concertId: "a-other-source" }]) },
    } as unknown as PrismaClient;
    const out = await filterUnsent(prisma, "u1", [show("a"), show("b")]);
    expect(out.map((s) => s.representative.id)).toEqual(["b"]);
  });
});
