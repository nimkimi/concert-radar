import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { readUnsubscribeToken } from "@/lib/unsubscribe";

// Called by the /unsubscribe page and directly by mail clients, so the signed
// token is the only credential; there is no session here.
export async function POST(req: NextRequest) {
  const userId = readUnsubscribeToken(req.nextUrl.searchParams.get("token"));
  if (!userId) return new NextResponse("invalid link", { status: 400 });

  // updateMany, so the link of a deleted account still answers with success.
  await prisma.user.updateMany({ where: { id: userId }, data: { notificationsEnabled: false } });

  // A relative Location keeps the browser on the host it came from.
  return new NextResponse(null, { status: 303, headers: { Location: "/unsubscribe?done=1" } });
}
