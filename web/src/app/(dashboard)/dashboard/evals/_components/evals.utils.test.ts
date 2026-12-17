import { describe, expect, it } from "vitest";
import { lowerIsBetter, passRate, percentChange } from "./evals.utils";

describe("passRate", () => {
  it("is a percentage with one decimal", () => {
    expect(passRate(47, 50)).toBe(94);
    expect(passRate(2, 3)).toBe(66.7);
  });
});

describe("percentChange", () => {
  it("rounds to a whole percent", () => {
    expect(percentChange(0.9, 1.2)).toBe(-25);
    expect(percentChange(1300, 1200)).toBe(8);
  });
});

describe("lowerIsBetter", () => {
  it("calls a drop good and a rise bad", () => {
    expect(lowerIsBetter(-25, "v3")).toEqual({ text: "-25%", direction: "down", good: true, label: "vs v3" });
    expect(lowerIsBetter(8, "v3")).toMatchObject({ direction: "up", good: false });
  });
});
