import { describe, expect, it } from "vitest";
import { daysUntil, formatCountdown, formatShortDate } from "@/lib/format";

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

describe("formatCountdown", () => {
  const now = new Date("2026-06-15T20:00:00Z"); // 22:00 in Oslo
  it.each([
    ["2026-06-15T21:00:00Z", "Today"],
    ["2026-06-15T22:30:00Z", "Tomorrow"], // past midnight in Oslo
    ["2026-06-20T18:00:00Z", "In 5 days"],
  ])("%s is %s", (date, label) => {
    expect(formatCountdown(new Date(date), "Europe/Oslo", now)).toBe(label);
  });
});

describe("formatShortDate", () => {
  it("uses the venue's calendar day", () => {
    expect(formatShortDate(new Date("2026-06-15T22:30:00Z"), "Europe/Oslo")).toBe("16 Jun");
  });
});
