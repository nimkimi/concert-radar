import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/nextauth";
import { searchCity } from "@/lib/nominatim";
import { allowPerMinute } from "@/lib/rate-limit";

const MAX_QUERY_LENGTH = 100;

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("unauthorized", { status: 401 });

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > MAX_QUERY_LENGTH) return NextResponse.json([]);
  if (!allowPerMinute(`cities:${session.user.id}`, 30)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const places = await searchCity(q);
  return NextResponse.json(places);
}
