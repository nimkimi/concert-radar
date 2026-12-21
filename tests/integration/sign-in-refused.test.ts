import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

it("sends someone who was refused by Spotify to the sign-in page, on the public address", async () => {
  vi.stubEnv("AUTH_URL", "http://127.0.0.1:3000");
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { GET } = await import("@/app/api/auth/[...nextauth]/route");

  const res = await GET(new NextRequest("http://localhost:3000/api/auth/callback/spotify?error=access_denied"));

  expect(res.status).toBe(302);
  const location = new URL(res.headers.get("location")!);
  expect(location.origin).toBe("http://127.0.0.1:3000");
  expect(location.pathname).toBe("/sign-in");
  expect(location.searchParams.get("error")).toBe("OAuthCallbackError");
});
