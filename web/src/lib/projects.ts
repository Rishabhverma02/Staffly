// The project form works in what owners type (prices in lakh, one point per line); the API stores
// rupees and lists. These convert between the two. Not a "use server" file, so it can export anything.

import type { Project, ProjectCreate, ProjectStatus } from "./types";

export const LAKH = 100_000;

export const PROJECT_STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "under_construction", label: "Under construction" },
  { value: "ready", label: "Ready to move" },
];

export function statusLabel(status: ProjectStatus): string {
  return PROJECT_STATUSES.find((s) => s.value === status)?.label ?? status;
}

export interface ConfigurationDraft {
  label: string;
  carpetSqft: string;
  priceMinLakh: string;
  priceMaxLakh: string;
}

export interface ProjectDraft {
  name: string;
  city: string;
  locality: string;
  status: ProjectStatus;
  possession: string;
  configurations: ConfigurationDraft[];
  highlights: string; // one per line
  investmentPoints: string; // one per line
}

export const emptyConfiguration = (): ConfigurationDraft => ({
  label: "",
  carpetSqft: "",
  priceMinLakh: "",
  priceMaxLakh: "",
});

export const emptyDraft = (): ProjectDraft => ({
  name: "",
  city: "",
  locality: "",
  status: "under_construction",
  possession: "",
  configurations: [emptyConfiguration()],
  highlights: "",
  investmentPoints: "",
});

/** 4_500_000 → "45"; 11_850_000 → "118.5". */
function toLakh(inr: number | null): string {
  if (inr === null) return "";
  return String(Math.round((inr / LAKH) * 100) / 100);
}

export function draftFromProject(project: Project): ProjectDraft {
  return {
    name: project.name,
    city: project.city,
    locality: project.locality ?? "",
    status: project.status,
    possession: project.possession ?? "",
    configurations: project.configurations.length
      ? project.configurations.map((c) => ({
          label: c.label,
          carpetSqft: c.carpetSqft === null ? "" : String(c.carpetSqft),
          priceMinLakh: toLakh(c.priceMinInr),
          priceMaxLakh: toLakh(c.priceMaxInr),
        }))
      : [emptyConfiguration()],
    highlights: project.highlights.join("\n"),
    investmentPoints: project.investmentPoints.join("\n"),
  };
}

function lines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);
}

/** A price typed in lakh: "45", "45.5", "1.2 cr" and "₹ 45 L" all work. Empty is unknown. */
export function parseLakh(text: string): number | null | "invalid" {
  const cleaned = text.replace(/[₹,\s]/g, "").toLowerCase();
  if (!cleaned) return null;
  const match = /^(\d+(?:\.\d+)?)(cr|crore|l|lac|lakh)?$/.exec(cleaned);
  if (!match) return "invalid";
  const value = Number(match[1]) * (match[2]?.startsWith("c") ? 100 : 1);
  return Math.round(value * LAKH);
}

export type DraftResult = { ok: true; body: ProjectCreate } | { ok: false; error: string };

/** Check what was typed and turn it into what the API takes. */
export function projectFromDraft(draft: ProjectDraft): DraftResult {
  const name = draft.name.trim();
  const city = draft.city.trim();
  if (!name) return { ok: false, error: "Give the project a name." };
  if (!city) return { ok: false, error: "Which city is the project in?" };

  const configurations: ProjectCreate["configurations"] = [];
  for (const row of draft.configurations) {
    const label = row.label.trim();
    const filled = [row.carpetSqft, row.priceMinLakh, row.priceMaxLakh].some((v) => v.trim());
    if (!label) {
      if (filled) return { ok: false, error: "Name each configuration, such as “2 BHK”." };
      continue; // an empty row
    }
    const min = parseLakh(row.priceMinLakh);
    const max = parseLakh(row.priceMaxLakh);
    if (min === "invalid" || max === "invalid") {
      return { ok: false, error: `${label}: write prices in lakh, such as 45 or 1.2 Cr.` };
    }
    if (min !== null && max !== null && min > max) {
      return { ok: false, error: `${label}: the lowest price is above the highest.` };
    }
    const sqft = row.carpetSqft.replace(/[,\s]/g, "");
    if (sqft && !/^\d+$/.test(sqft)) return { ok: false, error: `${label}: write the carpet area in sq ft.` };
    configurations.push({
      label,
      carpetSqft: sqft ? Number(sqft) : null,
      priceMinInr: min,
      priceMaxInr: max ?? min,
    });
  }

  return {
    ok: true,
    body: {
      name,
      city,
      locality: draft.locality.trim() || null,
      status: draft.status,
      possession: draft.possession.trim() || null,
      configurations,
      highlights: lines(draft.highlights),
      investmentPoints: lines(draft.investmentPoints),
    },
  };
}
