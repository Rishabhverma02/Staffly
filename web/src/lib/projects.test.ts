import { describe, expect, it } from "vitest";
import { draftFromProject, emptyDraft, parseLakh, projectFromDraft } from "./projects";
import type { Project } from "./types";

describe("parseLakh", () => {
  it("reads prices as owners write them", () => {
    expect(parseLakh("45")).toBe(4_500_000);
    expect(parseLakh(" 45.5 ")).toBe(4_550_000);
    expect(parseLakh("₹ 45 L")).toBe(4_500_000);
    expect(parseLakh("1.2 Cr")).toBe(12_000_000);
    expect(parseLakh("")).toBeNull();
    expect(parseLakh("forty")).toBe("invalid");
  });
});

describe("projectFromDraft", () => {
  const draft = { ...emptyDraft(), name: "Skyline", city: "Pune" };
  const row = (label: string, min = "", max = "", sqft = "") => ({
    label,
    carpetSqft: sqft,
    priceMinLakh: min,
    priceMaxLakh: max,
  });

  it("skips empty configuration rows and uses one price as both ends", () => {
    const result = projectFromDraft({ ...draft, configurations: [row("3 BHK", "1.2 cr"), row("")] });
    expect(result).toMatchObject({
      ok: true,
      body: { configurations: [{ label: "3 BHK", carpetSqft: null, priceMinInr: 12_000_000, priceMaxInr: 12_000_000 }] },
    });
  });

  it("explains what's wrong instead of saving", () => {
    expect(projectFromDraft({ ...draft, name: "" })).toEqual({ ok: false, error: "Give the project a name." });
    expect(projectFromDraft({ ...draft, configurations: [row("", "45")] })).toMatchObject({ ok: false });
    expect(projectFromDraft({ ...draft, configurations: [row("2 BHK", "60", "50")] })).toEqual({
      ok: false,
      error: "2 BHK: the lowest price is above the highest.",
    });
    expect(projectFromDraft({ ...draft, configurations: [row("2 BHK", "abc")] })).toMatchObject({ ok: false });
    expect(projectFromDraft({ ...draft, configurations: [row("2 BHK", "", "", "650 sq")] })).toMatchObject({
      ok: false,
    });
  });
});

describe("draftFromProject", () => {
  it("shows a saved project in lakh, ready to edit, and round-trips", () => {
    const project: Project = {
      id: "p1",
      name: "Green Meadows",
      city: "Pune",
      locality: null,
      status: "ready",
      possession: null,
      configurations: [{ label: "2 BHK", carpetSqft: 650, priceMinInr: 4_550_000, priceMaxInr: 5_200_000 }],
      highlights: ["Near IT park"],
      investmentPoints: [],
      isActive: true,
      priceMinInr: 4_550_000,
      priceMaxInr: 5_200_000,
      source: "manual",
      needsReview: false,
      sourceDocumentId: null,
      createdAt: "2026-12-08T08:00:00Z",
      updatedAt: "2026-12-08T08:00:00Z",
    };
    const edited = draftFromProject(project);
    expect(edited.configurations[0]).toEqual({ label: "2 BHK", carpetSqft: "650", priceMinLakh: "45.5", priceMaxLakh: "52" });
    expect(projectFromDraft(edited)).toMatchObject({
      ok: true,
      body: { configurations: project.configurations, highlights: ["Near IT park"], locality: null },
    });
  });
});
