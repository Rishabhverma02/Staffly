import { describe, expect, it } from "vitest";
import type { Persona } from "@/lib/types";
import { calendarOutcome, samplePhrase, slotLengthLabel, slotsPerDay } from "./settings.utils";

const priya: Persona = { name: "Priya", gender: "female", tone: "friendly", emojis: true };

describe("samplePhrase", () => {
  it("uses the right Hindi verb forms for the gender", () => {
    expect(samplePhrase(priya, "Sharma Realty")).toBe(
      "Hi! Main Priya, Sharma Realty se. Main details check karti hoon aur aapko batati hoon 🙂",
    );
    expect(
      samplePhrase(
        { name: "Rahul", gender: "male", tone: "professional", emojis: true },
        "Acme",
      ),
    ).toBe(
      "Namaste, main Rahul, Acme se. Main details check karta hoon aur aapko batata hoon.",
    );
  });
});

describe("slotsPerDay", () => {
  const hours = { start: "10:00", end: "19:00", slotMinutes: 60 };

  it("counts the slots in a day", () => {
    expect(slotsPerDay(hours)).toBe(9);
    expect(slotsPerDay({ start: "10:00", end: "10:30", slotMinutes: 60 })).toBe(0);
  });
});

describe("slotLengthLabel", () => {
  it("says minutes under an hour, hours from there", () => {
    expect(slotLengthLabel(45)).toBe("45 min");
    expect(slotLengthLabel(60)).toBe("1 hour");
    expect(slotLengthLabel(90)).toBe("1.5 hours");
  });
});

describe("calendarOutcome", () => {
  it("reads what Google sent back in the page address", () => {
    expect(calendarOutcome({ calendar: "connected", copied: "3" })).toEqual({ ok: true, copied: 3 });
    expect(calendarOutcome({ calendar: "connected" })).toEqual({ ok: true, copied: 0 });
    expect(calendarOutcome({ calendar: "error", reason: "access_denied" })).toEqual({ ok: false, reason: "access_denied" });
    expect(calendarOutcome({ calendar: "error" })).toEqual({ ok: false, reason: "Google didn't connect" });
    expect(calendarOutcome({})).toBeUndefined();
  });
});
