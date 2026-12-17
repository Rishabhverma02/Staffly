import { describe, expect, it } from "vitest";
import {
  formatInr,
  formatMs,
  formatRupees,
  formatPriceRange,
  changeVsYesterday,
  clockTime,
  dayLabel,
  formatDuration,
  formatPercent,
  formatPhone,
  leadLabel,
  timeAgo,
} from "./format";

const now = new Date("2026-12-07T10:00:00Z");
const before = (ms: number) => new Date(now.getTime() - ms).toISOString();

describe("timeAgo", () => {
  it.each([
    [30_000, "just now"],
    [4 * 60_000, "4m ago"],
    [3 * 3_600_000, "3h ago"],
    [2 * 86_400_000, "2d ago"],
  ])("%i ms ago is %s", (ms, expected) => {
    expect(timeAgo(before(ms), now)).toBe(expected);
  });

  it("shows a date after a week", () => {
    expect(timeAgo("2026-11-21T06:00:00Z", now)).toBe("21 Nov");
  });

  it("treats a time slightly in the future (clock skew) as just now", () => {
    expect(timeAgo(new Date(now.getTime() + 5_000).toISOString(), now)).toBe("just now");
  });
});

describe("clockTime and dayLabel", () => {
  it("shows message times in India time", () => {
    expect(clockTime("2026-12-07T05:01:00Z")).toBe("10:31");
  });

  it("labels API days without shifting them by time zone", () => {
    expect(dayLabel("2026-12-07")).toBe("7 Dec");
    expect(dayLabel("2026-11-24")).toBe("24 Nov");
  });
});

describe("formatDuration", () => {
  it.each([
    [null, "—"],
    [0, "0s"],
    [14, "14s"],
    [60, "1m"],
    [125, "2m 5s"],
    [3600, "1h"],
    [4800, "1h 20m"],
  ])("%s seconds is %s", (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });
});

describe("formatPhone and leadLabel", () => {
  it("groups Indian numbers and leaves others alone", () => {
    expect(formatPhone("+919876543210")).toBe("+91 98765 43210");
    expect(formatPhone("+447911123456")).toBe("+447911123456");
    expect(formatPhone(null)).toBe("");
  });

  it("names a lead by name, then phone, then email", () => {
    expect(leadLabel({ name: "Rohan", phone: "+919876543210" })).toBe("Rohan");
    expect(leadLabel({ name: null, phone: "+919876543210" })).toBe("+91 98765 43210");
    expect(leadLabel({ name: null, phone: null, email: "a@b.example" })).toBe("a@b.example");
    expect(leadLabel({ name: "", phone: null })).toBe("Unknown lead");
  });
});

describe("formatPercent and changeVsYesterday", () => {
  it("formats rates", () => {
    expect(formatPercent(0.6)).toBe("60%");
    expect(formatPercent(null)).toBe("—");
  });

  it("compares with yesterday, with direction and whether it's good", () => {
    expect(changeVsYesterday(21, 33)).toEqual({ text: "−36%", direction: "down", good: false, label: "vs yesterday" });
    expect(changeVsYesterday(30, 20)).toMatchObject({ text: "+50%", direction: "up", good: true });
    expect(changeVsYesterday(5, 5)).toMatchObject({ text: "±0%", good: true });
  });

  it("has no comparison when yesterday had no leads", () => {
    expect(changeVsYesterday(4, 0)).toBeUndefined();
  });
});

describe("formatInr", () => {
  it("says prices in lakh and crore", () => {
    expect(formatInr(4_500_000)).toBe("₹45 L");
    expect(formatInr(4_550_000)).toBe("₹45.5 L");
    expect(formatInr(10_000_000)).toBe("₹1 Cr");
    expect(formatInr(11_900_000)).toBe("₹1.19 Cr");
    expect(formatInr(100_000_000)).toBe("₹10 Cr");
    expect(formatInr(null)).toBe("Price on request");
  });

  it("shows a range, or one price when that's all there is", () => {
    expect(formatPriceRange(4_500_000, 5_200_000)).toBe("₹45 L – ₹52 L");
    expect(formatPriceRange(4_500_000, null)).toBe("₹45 L");
    expect(formatPriceRange(4_500_000, 4_500_000)).toBe("₹45 L");
    expect(formatPriceRange(null, null)).toBe("Price on request");
  });
});

describe("formatRupees and formatMs", () => {
  it("shows exact amounts with Indian digit grouping", () => {
    expect(formatRupees(0.42)).toBe("₹0.42");
    expect(formatRupees(150000, 0)).toBe("₹1,50,000");
  });

  it("shows milliseconds below a second and seconds above", () => {
    expect(formatMs(850)).toBe("850ms");
    expect(formatMs(1234)).toBe("1.23s");
  });
});
