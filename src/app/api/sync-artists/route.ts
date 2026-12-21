import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/nextauth";
import { prisma } from "@/lib/db";
import { claimSync } from "@/lib/rate-limit";
import { createSpotifyClient, syncArtistsForUser } from "@/lib/spotify";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("unauthorized", { status: 401 });

  const tooSoon = await claimSync(prisma, session.user.id, "lastArtistSyncAt");
  if (tooSoon) return tooSoon;

  try {
    const client = createSpotifyClient(prisma, session.user.id);
    const result = await syncArtistsForUser(prisma, session.user.id, client);
    return NextResponse.json({ upserted: result.upserted });
  } catch (err) {
    console.error("[sync-artists] failed:", err);
    return NextResponse.json({ error: "sync_failed" }, { status: 500 });
  }
}
