import { formatPercent } from "@/lib/format";
import { activeTemplate } from "@/lib/template";
import type { Approval, OverviewStats } from "@/lib/types";
import type { AppColor } from "@/styles";

/** Share of recent leads that reached a booking, e.g. "23%": the number most worth improving. */
export function bookingRate(stats: OverviewStats): string {
  return stats.leadsLast30Days ? formatPercent(stats.visitsBooked / stats.leadsLast30Days) : "—";
}

/** The funnel's rows, labelled with the industry template's stage names. */
export function funnelRows(stats: OverviewStats) {
  return stats.funnel.map((f) => ({
    stage: f.stage === "new" ? "New leads" : activeTemplate.stageLabels[f.stage],
    value: f.value,
  }));
}

/** The colour of an approval's warning icon. */
export function riskTone(risk: Approval["risk"]): AppColor {
  return risk === "high" ? "critical" : risk === "medium" ? "warning" : "muted";
}
