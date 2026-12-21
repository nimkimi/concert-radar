import { describe, it, expect } from "vitest";
import { pickPrioritySource } from "@/lib/sources/priority";

describe("pickPrioritySource", () => {
  it("prefers TICKETMASTER over BANDSINTOWN", () => {
    expect(pickPrioritySource(["BANDSINTOWN", "TICKETMASTER"])).toBe("TICKETMASTER");
  });

  it("returns the first element when only one source is present", () => {
    expect(pickPrioritySource(["BANDSINTOWN"])).toBe("BANDSINTOWN");
  });

  it("handles duplicate entries", () => {
    expect(pickPrioritySource(["BANDSINTOWN", "BANDSINTOWN", "TICKETMASTER"])).toBe("TICKETMASTER");
  });
});
