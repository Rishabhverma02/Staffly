import { ArrowRight, Hand } from "lucide-react";
import Link from "next/link";
import { FunnelBars } from "@/components/charts/funnel-bars";
import { LineChart } from "@/components/charts/line-chart";
import { StatTile } from "@/components/charts/stat-tile";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { changeVsYesterday, dayLabel, formatDuration, formatPercent } from "@/lib/format";
import { activeTemplate } from "@/lib/template";
import type { OverviewStats } from "@/lib/types";

/** Share of recent leads that reached a booking, e.g. "23%"; the number most worth improving. */
export function bookingRate(stats: OverviewStats): string {
  return stats.leadsLast30Days ? formatPercent(stats.visitsBooked / stats.leadsLast30Days) : "—";
}

export function OverviewNumbers({ stats }: { stats: OverviewStats }) {
  const funnel = stats.funnel.map((f) => ({
    stage: f.stage === "new" ? "New leads" : activeTemplate.stageLabels[f.stage],
    value: f.value,
  }));
  return (
    <>
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="New leads today"
          value={String(stats.newLeadsToday)}
          delta={changeVsYesterday(stats.newLeadsToday, stats.newLeadsYesterday)}
          note={stats.newLeadsYesterday === 0 ? "None yesterday" : undefined}
        />
        <StatTile
          label="Median first reply"
          value={formatDuration(stats.medianFirstReplySeconds)}
          note="Last 30 days"
        />
        <StatTile label="Leads qualified" value={formatPercent(stats.qualifiedRate)} note="Last 30 days" />
        <StatTile label={activeTemplate.bookingsLabel} value={String(stats.visitsBooked)} note="Last 30 days" />
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="New leads per day" description="Last 14 days, all channels" />
          <CardBody>
            <LineChart
              data={stats.leadsPerDay.map((d) => ({ day: dayLabel(d.day), value: d.value }))}
              unit="leads"
              label="New leads per day over the last 14 days"
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Lead funnel" description="Last 30 days, by current stage or further" />
          <CardBody>
            <FunnelBars data={funnel} />
            <p className="mt-4 text-xs text-muted">
              <span className="tabular font-medium text-fg">{bookingRate(stats)}</span> of leads reach a{" "}
              {activeTemplate.bookingNoun}. This is the main number to improve.
            </p>
          </CardBody>
        </Card>
      </section>

      {stats.needsHuman > 0 && (
        <Link
          href="/dashboard/inbox?status=needs_human"
          className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-warning-soft px-5 py-3 text-sm text-warning-text hover:underline"
        >
          <Hand className="size-4" aria-hidden />
          {stats.needsHuman} {stats.needsHuman === 1 ? "chat is" : "chats are"} waiting for a person
          <ArrowRight className="ml-auto size-4" aria-hidden />
        </Link>
      )}
    </>
  );
}
