import { describe, expect, it } from "vitest";
import { makeLead } from "@/test/fixtures";
import { countLabel, parseQuery, qualificationSummary } from "./leads.utils";

describe("qualificationSummary", () => {
  it("summarises qualification in template order", () => {
    const lead = makeLead({ qualification: { purpose: "Investment", budget: "₹60L", location: "Wakad" } });
    expect(qualificationSummary(lead)).toBe("₹60L · Wakad · Investment");
    expect(qualificationSummary(makeLead())).toBe("Not qualified yet");
  });
});

describe("countLabel", () => {
  it("says when only part of the list is shown", () => {
    expect(countLabel(100, 240)).toBe("Showing 100 of 240 leads");
  });

  it("counts the whole list, singular for one", () => {
    expect(countLabel(4, 4)).toBe("4 leads");
    expect(countLabel(1, 1)).toBe("1 lead");
    expect(countLabel(0, 0)).toBe("0 leads");
  });
});

describe("parseQuery", () => {
  it("trims the search and caps it at 100 characters", () => {
    expect(parseQuery("  rohan ")).toBe("rohan");
    expect(parseQuery("x".repeat(150))).toHaveLength(100);
  });

  it("ignores blank or repeated values", () => {
    expect(parseQuery("   ")).toBeUndefined();
    expect(parseQuery(undefined)).toBeUndefined();
    expect(parseQuery(["a", "b"])).toBeUndefined();
  });
});
