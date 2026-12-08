import { describe, expect, it } from "vitest";
import type { Booking } from "./types";
import { byDay, localDate, visitDay, visitTime } from "./visits";

const visit = (id: string, startsAt: string) => ({ id, startsAt }) as Booking;

describe("visit dates", () => {
  it("uses the business's time zone, not UTC", () => {
    // 20:00 UTC on the 8th is 1:30 am on the 9th in India.
    expect(localDate("2026-12-08T20:00:00Z")).toBe("2026-12-09");
    expect(visitTime("2026-12-09T05:30:00Z")).toBe("11:00 am");
  });

  it("names today and tomorrow", () => {
    const now = new Date("2026-12-08T04:30:00Z"); // Tue 8 Dec, 10:00 in India
    expect(visitDay("2026-12-08", now)).toBe("Today · Tue 8 Dec");
    expect(visitDay("2026-12-09", now)).toBe("Tomorrow · Wed 9 Dec");
    expect(visitDay("2026-12-12", now)).toBe("Sat 12 Dec");
  });

  it("groups visits by local day in order", () => {
    const groups = byDay([
      visit("a", "2026-12-09T05:30:00Z"),
      visit("b", "2026-12-09T08:30:00Z"),
      visit("c", "2026-12-10T05:30:00Z"),
    ]);
    expect(groups.map((g) => [g.day, g.visits.map((v) => v.id)])).toEqual([
      ["2026-12-09", ["a", "b"]],
      ["2026-12-10", ["c"]],
    ]);
  });
});
