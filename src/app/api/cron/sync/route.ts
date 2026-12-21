import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { filterUnsent, sendDigest, sendInstantAlerts } from "@/lib/email";
import { env } from "@/lib/env";
import { getDedupedConcertsForUser } from "@/lib/sync";
import { SYNC_BUDGET_MS, syncUser } from "@/lib/sync-user";

export const maxDuration = 300;

// Vercel Cron hits this as GET; we also accept POST for manual triggering.
async function handler(req: NextRequest): Promise<NextResponse> {
  if (req.headers.get("authorization") !== `Bearer ${env("CRON_SECRET")}`) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  const deadline = Date.now() + SYNC_BUDGET_MS;
  // Longest-waiting first, so users this run has no time for lead the next one.
  const users = await prisma.user.findMany({ orderBy: { lastConcertSyncAt: "asc" } });
  const report = {
    users: users.length,
    usersSkipped: 0,
    artistsSynced: 0,
    concertsSynced: 0,
    digestsSent: 0,
    instantsSent: 0,
    errors: [] as { userId: string; message: string }[],
  };

  for (const [i, user] of users.entries()) {
    if (Date.now() >= deadline) {
      report.usersSkipped = users.length - i;
      console.error(`[cron] time limit reached, ${report.usersSkipped} users left for the next run`);
      break;
    }
    try {
      const synced = await syncUser(prisma, user.id, { deadline });
      report.artistsSynced += synced.artistsSynced;
      report.concertsSynced += synced.newConcerts.length;
      if (synced.artistError) report.errors.push({ userId: user.id, message: synced.artistError });

      if (!user.notificationsEnabled) continue;

      // Notification candidates: every upcoming, in-radius concert this user
      // hasn't been notified about yet. Using the dedup query keeps us aligned
      // with what the dashboard shows.
      const groups = await getDedupedConcertsForUser(prisma, user.id);
      const unsent = await filterUnsent(prisma, user.id, groups);

      if (unsent.length === 0) continue;

      if (user.notificationFrequency === "DAILY_DIGEST") {
        if (await sendDigest(prisma, user, unsent)) report.digestsSent += 1;
      } else {
        report.instantsSent += await sendInstantAlerts(prisma, user, unsent);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      report.errors.push({ userId: user.id, message });
      console.error(`[cron] user ${user.id} failed:`, err);
    }
  }

  return NextResponse.json(report);
}

export const GET = handler;
export const POST = handler;
