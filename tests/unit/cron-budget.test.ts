import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { findMany, syncUser } = vi.hoisted(() => ({ findMany: vi.fn(), syncUser: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findMany } } }));
vi.mock("@/lib/sync-user", () => ({ SYNC_BUDGET_MS: 240_000, syncUser }));

import { GET } from "@/app/api/cron/sync/route";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it("leaves the remaining users for the next run once the time budget is spent", async () => {
  vi.useFakeTimers();
  vi.stubEnv("CRON_SECRET", "s");
  vi.spyOn(console, "error").mockImplementation(() => {});
  findMany.mockResolvedValue(["u1", "u2", "u3", "u4"].map((id) => ({ id, notificationsEnabled: false })));
  syncUser.mockImplementation(async () => {
    vi.advanceTimersByTime(130_000);
    return { artistsSynced: 1, newConcerts: [], perSource: {} };
  });

  const res = await GET(
    new NextRequest("http://localhost/api/cron/sync", { headers: { authorization: "Bearer s" } }),
  );

  expect(await res.json()).toMatchObject({ users: 4, artistsSynced: 2, usersSkipped: 2 });
  expect(findMany).toHaveBeenCalledWith({ orderBy: { lastConcertSyncAt: "asc" } });
});
