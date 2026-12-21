import { describe, expect, it } from "vitest";
import { daysUntil } from "@/lib/format";

describe("daysUntil", () => {
  const show = new Date("2026-06-15T18:00:00Z"); // 20:00 in Oslo

  it.each([
    ["2026-06-15T05:00:00Z", 0], // the same morning
    ["2026-06-14T22:30:00Z", 0], // 00:30 in Oslo, already the 15th
    ["2026-06-14T21:30:00Z", 1], // 23:30 in Oslo, still the 14th
    ["2026-06-05T20:00:00Z", 10],
  ])("at %s the show is %i days away", (now, days) => {
    expect(daysUntil(show, "Europe/Oslo", new Date(now))).toBe(days);
  });
});
