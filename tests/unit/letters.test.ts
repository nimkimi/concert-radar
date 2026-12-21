import { describe, expect, it } from "vitest";
import { fitLetters, splitName } from "@/lib/letters";

describe("fitLetters", () => {
  it("picks the widest letters for a short name", () => {
    expect(fitLetters("Aha", 12)).toEqual({ stretch: 125, scale: 1 });
  });

  it("narrows the letters as names get longer", () => {
    const short = fitLetters("Midnight Ferry", 9);
    const long = fitLetters("Åse & the Midnight Ferry", 9);
    expect(short.stretch).toBeGreaterThan(long.stretch);
    expect(short.scale).toBe(1);
  });

  it("shrinks a name that is too long even for the narrowest letters", () => {
    const { stretch, scale } = fitLetters("The Exceedingly Long Orchestra of Stockholm", 9);
    expect(stretch).toBe(62);
    expect(scale).toBeLessThan(0.6);
    expect(scale).toBeGreaterThan(0.3);
  });

  it("gives accented and unknown characters a width", () => {
    expect(fitLetters("Sigur Rós", 6)).toEqual(fitLetters("Sigur Ros", 6));
    expect(fitLetters("бб", 6).stretch).toBe(125);
  });
});

describe("splitName", () => {
  it("splits where the lines come out most even", () => {
    expect(splitName("The Northern Lights Chamber Ensemble")).toEqual(["The Northern Lights", "Chamber Ensemble"]);
  });

  it("leaves a single word alone", () => {
    expect(splitName("Regnbyen")).toBeNull();
  });
});
