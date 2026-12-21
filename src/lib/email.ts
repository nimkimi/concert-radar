import type { Concert, PrismaClient, User } from "@prisma/client";
import { Resend } from "resend";
import type { DashboardConcert } from "./dedup";
import { env, siteUrl } from "./env";
import { formatEventTime, formatLongEventDate, formatShortDate } from "./format";
import { unsubscribeHeaders, unsubscribePageUrl } from "./unsubscribe";

export type ComposedEmail = {
  subject: string;
  html: string;
  text: string;
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function greeting(user: User): string {
  const first = user.name?.split(/\s+/)[0];
  return first ? escapeHtml(first) : "there";
}

// Table layout and inline styles, because that is what mail clients render.
// The same sign as on the site, with the condensed faces mail apps have.
const LETTERS =
  "font-family:HelveticaNeue-CondensedBlack,'Arial Narrow',sans-serif-condensed,Arial,sans-serif;font-weight:900;text-transform:uppercase;letter-spacing:0;line-height:1;";
const PAD = "padding-left:20px;padding-right:20px;";
const RAIL = "border-bottom:3px solid #a9b5ad;";

const NIGHT_STYLE = `
  <style>
    @media (prefers-color-scheme: dark) {
      .cr-tile { background:#0a1d1c !important; }
      .cr-board { background:#101514 !important; border-color:#050808 !important; }
      .cr-rail { border-bottom-color:#414e4a !important; }
      .cr-letter { color:#ffe8b3 !important; }
      .cr-red { color:#ff6552 !important; }
      .cr-ink { color:#f4f2e6 !important; }
    }
  </style>
`;

function row(content: string, style: string, className = ""): string {
  return `<tr><td class="${className}" style="${PAD}${style}">${content}</td></tr>`;
}

function rail(text: string, size: number, color: "letter" | "red"): string {
  const hex = color === "red" ? "#c4131f" : "#141614";
  return row(
    `<div class="cr-${color}" style="${LETTERS}font-size:${size}px;color:${hex};">${escapeHtml(text)}</div>`,
    `padding-top:22px;padding-bottom:2px;${RAIL}`,
    "cr-rail",
  );
}

function when(c: Concert): string {
  const date = formatLongEventDate(c.eventDate, c.venueTimezone);
  if (c.status === "POSTPONED") return `Postponed. The date was ${date}`;
  return `${date}, ${formatEventTime(c.eventDate, c.venueTimezone)}`;
}

function detailsHtml(c: Concert): string {
  return `<strong>${escapeHtml(c.venueName)}, ${escapeHtml(c.venueCity)}</strong><br>${escapeHtml(when(c))}`;
}

function shell(board: string, footer: string, userId: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
${NIGHT_STYLE}
</head>
<body class="cr-tile" style="margin:0;padding:0;background:#0c5a57;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" class="cr-tile" style="background:#0c5a57;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;">
<tr><td align="center" style="padding:20px 12px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;">
<tr><td style="padding:0 0 14px;color:#ffffff;font-size:17px;font-weight:900;letter-spacing:0.02em;">CONCERT RADAR</td></tr>
<tr><td>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" class="cr-board" style="background:#eff4ec;border:7px solid #1d2725;border-radius:5px;border-collapse:separate;">
${board}
</table>
</td></tr>
<tr><td style="padding:20px 0 0;color:#d5e8e3;font-size:14px;">
${footer}<br>
<a href="${siteUrl()}/dashboard/settings" style="color:#ffffff;">Settings</a> &nbsp;
<a href="${unsubscribePageUrl(userId)}" style="color:#ffffff;">Unsubscribe</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function concertLineText(c: Concert): string {
  return `${c.artistName}\n${c.venueName}, ${c.venueCity}\n${when(c)}${c.ticketUrl ? `\n${c.ticketUrl}` : ""}`;
}

export function buildInstantEmail(user: User, concert: Concert): ComposedEmail {
  const subject = `New show: ${concert.artistName} in ${concert.venueCity}`;
  const tickets = concert.ticketUrl
    ? row(
        `<a href="${escapeHtml(concert.ticketUrl)}" style="display:inline-block;background:#c4131f;color:#ffffff;border-radius:4px;padding:15px 28px;font-size:18px;font-weight:800;text-decoration:none;">Get tickets</a>`,
        "padding-top:18px;",
      )
    : "";
  const board = [
    rail(concert.artistName, 52, "letter"),
    rail(concert.status === "POSTPONED" ? "Postponed" : formatShortDate(concert.eventDate, concert.venueTimezone), 40, "red"),
    row(detailsHtml(concert), "padding-top:16px;color:#141614;font-size:18px;", "cr-ink"),
    tickets,
    row("&nbsp;", "font-size:12px;"),
  ].join("");

  const html = shell(board, `Hi ${greeting(user)}, you asked for one email per show.`, user.id);
  const text = [
    `New show: ${concert.artistName} in ${concert.venueCity}`,
    "",
    concertLineText(concert),
    "",
    "Concert Radar",
    `Unsubscribe: ${unsubscribePageUrl(user.id)}`,
  ].join("\n");

  return { subject, html, text };
}

export function buildDigestEmail(user: User, concerts: Concert[]): ComposedEmail {
  const count = `${concerts.length} new ${concerts.length === 1 ? "show" : "shows"}`;
  const board = [
    rail(count, 44, "red"),
    ...concerts.map(
      (c) =>
        rail(c.artistName, 34, "letter") +
        row(
          `${detailsHtml(c)}${c.ticketUrl ? `<br><a href="${escapeHtml(c.ticketUrl)}" class="cr-red" style="color:#c4131f;font-weight:800;">Get tickets</a>` : ""}`,
          "padding-top:8px;color:#141614;",
          "cr-ink",
        ),
    ),
    row("&nbsp;", "font-size:12px;"),
  ].join("");

  const html = shell(board, `Hi ${greeting(user)}, these are by artists you listen to on Spotify.`, user.id);
  const text = [
    `Hi ${user.name?.split(/\s+/)[0] ?? "there"}, ${count} for you.`,
    "",
    ...concerts.map((c) => concertLineText(c) + "\n"),
    "Concert Radar",
    `Unsubscribe: ${unsubscribePageUrl(user.id)}`,
  ].join("\n");

  return { subject: `${count} for you on Concert Radar`, html, text };
}

// ============================================================
// Send, then record in NotificationLog
// ============================================================

/** One show, possibly listed by several sources as separate Concert rows. */
type Show = Pick<DashboardConcert, "representative" | "concertIds">;

// Resend allows two requests per second on the default plan.
const INSTANT_SEND_GAP_MS = 600;

export type SendOptions = {
  resend?: Resend;
  from?: string;
  sleep?: (ms: number) => Promise<void>;
};

/**
 * Sends one email and logs its shows as notified. The log is written only
 * after Resend accepts the email, so a failed send is retried on the next run.
 * Returns false when the user has no address to send to.
 */
async function sendAndLog(
  prisma: PrismaClient,
  user: User,
  shows: Show[],
  composed: ComposedEmail,
  opts: SendOptions,
): Promise<boolean> {
  if (!user.email) return false;
  const resend = opts.resend ?? new Resend(env("RESEND_API_KEY"));
  // Resend reports failures in the result instead of throwing.
  const { error } = await resend.emails.send({
    from: opts.from ?? env("RESEND_FROM"),
    to: user.email,
    subject: composed.subject,
    html: composed.html,
    text: composed.text,
    headers: unsubscribeHeaders(user.id),
  });
  if (error) throw new Error(`Resend ${error.name}: ${error.message}`);

  await prisma.notificationLog.createMany({
    data: shows.flatMap((s) => s.concertIds.map((concertId) => ({ userId: user.id, concertId }))),
  });
  return true;
}

/** Drops shows the user already knows about, whichever source they heard it from. */
export async function filterUnsent<T extends Show>(
  prisma: PrismaClient,
  userId: string,
  shows: T[],
): Promise<T[]> {
  const logged = await prisma.notificationLog.findMany({
    where: { userId, concertId: { in: shows.flatMap((s) => s.concertIds) } },
    select: { concertId: true },
  });
  const known = new Set(logged.map((n) => n.concertId));
  return shows.filter((s) => !s.concertIds.some((id) => known.has(id)));
}

/** Pass shows through filterUnsent first; both senders email all they get. */
export async function sendDigest(
  prisma: PrismaClient,
  user: User,
  shows: Show[],
  opts: SendOptions = {},
): Promise<boolean> {
  const email = buildDigestEmail(user, shows.map((s) => s.representative));
  return sendAndLog(prisma, user, shows, email, opts);
}

/** Returns how many emails went out. */
export async function sendInstantAlerts(
  prisma: PrismaClient,
  user: User,
  shows: Show[],
  opts: SendOptions = {},
): Promise<number> {
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  let sent = 0;
  for (const [i, show] of shows.entries()) {
    if (i > 0) await sleep(INSTANT_SEND_GAP_MS);
    const email = buildInstantEmail(user, show.representative);
    if (await sendAndLog(prisma, user, [show], email, opts)) sent += 1;
  }
  return sent;
}
