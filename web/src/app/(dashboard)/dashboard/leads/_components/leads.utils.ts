import { activeTemplate } from "@/lib/template";
import type { Lead, LeadStage } from "@/lib/types";

/** The pipeline board's columns. Lost leads show only in the table. */
export const boardStages: LeadStage[] = ["new", "qualified", "visit_booked", "negotiation", "won"];

/** One line summing up what the lead wants, from the template's first qualification answers. */
export function qualificationSummary(lead: Lead): string {
  return (
    activeTemplate.qualificationFields
      .map((f) => lead.qualification[f.key])
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ") || "Not qualified yet"
  );
}

/** "Showing 100 of 240 leads", or "1 lead" when everything is shown. */
export function countLabel(shown: number, total: number): string {
  if (shown < total) return `Showing ${shown} of ${total} leads`;
  return `${total} ${total === 1 ? "lead" : "leads"}`;
}

/** The search text from the URL: trimmed, at most 100 characters, or nothing. */
export function parseQuery(q: unknown): string | undefined {
  return typeof q === "string" && q.trim() ? q.trim().slice(0, 100) : undefined;
}
