import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/nextauth";
import { prisma } from "@/lib/db";
import { claimSync } from "@/lib/rate-limit";
import { SYNC_BUDGET_MS, syncUser } from "@/lib/sync-user";

export const maxDuration = 300;

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("unauthorized", { status: 401 });

  const tooSoon = await claimSync(prisma, session.user.id, "lastConcertSyncAt");
  if (tooSoon) return tooSoon;

  try {
    const result = await syncUser(prisma, session.user.id, {
      deadline: Date.now() + SYNC_BUDGET_MS,
    });
    return NextResponse.json({ newConcerts: result.newConcerts.length });
  } catch (err) {
    console.error("[sync-now] failed:", err);
    return NextResponse.json({ error: "sync_failed" }, { status: 500 });
  }
}
