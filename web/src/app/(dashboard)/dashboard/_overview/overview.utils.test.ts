import { describe, expect, it } from "vitest";
import { makeStats } from "@/test/fixtures";
import { bookingRate, funnelRows, riskTone } from "./overview.utils";

describe("overview helpers", () => {
  it("gives the share of leads that booked, or a dash with no leads", () => {
    expect(bookingRate(makeStats())).toBe("23%");
    expect(bookingRate(makeStats({ leadsLast30Days: 0 }))).toBe("—");
  });

  it("names funnel stages with the template's words", () => {
    expect(funnelRows(makeStats()).map((r) => r.stage)).toEqual([
      "New leads",
      "Qualified",
      "Visit booked",
      "Negotiation",
      "Won",
    ]);
  });

  it("colours approvals by risk", () => {
    expect(riskTone("high")).toBe("critical");
    expect(riskTone("medium")).toBe("warning");
    expect(riskTone("low")).toBe("muted");
  });
});
