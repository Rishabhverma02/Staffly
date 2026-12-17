// Numbers for the overview.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

import type { LeadStage } from "./lead";

export interface OverviewStats {
  newLeadsToday: number;
  newLeadsYesterday: number;
  leadsLast30Days: number;
  medianFirstReplySeconds: number | null;
  qualifiedRate: number | null; // 0..1
  visitsBooked: number;
  needsHuman: number;
  leadsPerDay: { day: string; value: number }[]; // day is YYYY-MM-DD in India time
  funnel: { stage: LeadStage; value: number }[];
}

/** A point on the line chart: `day` is the label shown, e.g. "Dec 7". */
export interface DailyCount {
  day: string;
  value: number;
}
