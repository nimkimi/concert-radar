import type { PrismaClient } from "@prisma/client";
import { NextResponse } from "next/server";

const SYNC_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Reserves the user's next sync by moving its timestamp forward in one
 * conditional update, so parallel requests cannot both get through.
 * Returns the response to send when it is too soon, otherwise null.
 */
export async function claimSync(
  prisma: PrismaClient,
  userId: string,
  field: "lastConcertSyncAt" | "lastArtistSyncAt",
): Promise<NextResponse | null> {
  const now = Date.now();
  const cutoff = new Date(now - SYNC_INTERVAL_MS);
  const claimed = await prisma.user.updateMany({
    where: { id: userId, OR: [{ [field]: null }, { [field]: { lte: cutoff } }] },
    data: { [field]: new Date(now) },
  });
  if (claimed.count === 1) return null;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const last = user?.[field]?.getTime() ?? now;
  const retryAfterSec = Math.max(1, Math.ceil((last + SYNC_INTERVAL_MS - now) / 1000));
  return NextResponse.json(
    { error: "rate_limited", retryAfterSec },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } },
  );
}

const windows = new Map<string, { start: number; count: number }>();

/** At most `max` calls per key and minute, counted per server instance. */
export function allowPerMinute(key: string, max: number, now: number = Date.now()): boolean {
  const current = windows.get(key);
  if (!current || now - current.start >= 60_000) {
    windows.set(key, { start: now, count: 1 });
    return true;
  }
  current.count += 1;
  return current.count <= max;
}
