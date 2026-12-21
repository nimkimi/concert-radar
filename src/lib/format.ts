import type { Concert } from "@prisma/client";

export function formatDistanceKm(km: number | null): string | null {
  if (km == null) return null;
  if (km < 1) return "Less than 1 km away";
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km)} km away`;
}

/** Venue-local time stored for a show whose start time is not announced. */
export const TIME_TBA = "23:59";

export function formatEventTime(date: Date, timezone: string): string {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  if (time === TIME_TBA) return "Time TBA";
  const tzAbbr = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    timeZoneName: "short",
  })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName")?.value;
  return tzAbbr ? `${time} ${tzAbbr}` : time;
}

export function formatLongEventDate(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** Calendar days until the show, by the venue's calendar. 0 is today. */
export function daysUntil(date: Date, timezone: string, now: Date = new Date()): number {
  const day = (d: Date) => Date.parse(dateGroupKey(d, timezone));
  return (day(date) - day(now)) / (24 * 60 * 60 * 1000);
}

/** "Today", "Tomorrow" or "In 12 days". */
export function formatCountdown(date: Date, timezone: string, now?: Date): string {
  const days = daysUntil(date, timezone, now);
  if (days <= 0) return "Today";
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

/** The red words on a show's sign. */
export function formatSign({ status, eventDate, venueTimezone }: Pick<Concert, "status" | "eventDate" | "venueTimezone">): string {
  return { UPCOMING: formatCountdown(eventDate, venueTimezone), POSTPONED: "Postponed", CANCELLED: "Cancelled" }[status];
}

/** "14 Feb" */
export function formatShortDate(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: timezone, day: "numeric", month: "short" }).format(date);
}

/** "Sat" */
export function formatWeekday(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: timezone, weekday: "short" }).format(date);
}

export function formatRelativeMinutes(from: Date | null): string {
  if (!from) return "never";
  const ms = Date.now() - from.getTime();
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} h ago`;
  const day = Math.floor(hr / 24);
  return `${day} d ago`;
}

function dateGroupKey(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
