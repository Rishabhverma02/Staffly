import { ArrowRight, Hand } from "lucide-react";
import { FunnelBars, LineChart, StatTile } from "@/components/charts";
import { Card, CardBody, CardHeader } from "@/components/ui";
import { changeVsYesterday, dayLabel, formatDuration, formatPercent } from "@/lib/format";
import { activeTemplate } from "@/lib/template";
import type { OverviewStats } from "@/lib/types";
import { bookingRate, funnelRows } from "./overview.utils";
import { FunnelNote, NeedsPersonLink, Rate } from "./OverviewNumbers.styled";
import { ChartsRow, KeyNumbersGrid } from "./shared.styled";

/** The key numbers, the leads chart, the funnel, and a nudge when chats wait for a person. */
export function OverviewNumbers({ stats }: { stats: OverviewStats }) {
  return (
    <>
      <KeyNumbersGrid aria-label="Key numbers">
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
      </KeyNumbersGrid>

      <ChartsRow>
        <Card>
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
            <FunnelBars data={funnelRows(stats)} />
            <FunnelNote>
              <Rate className="tabular">{bookingRate(stats)}</Rate> of leads reach a {activeTemplate.bookingNoun}. This
              is the main number to improve.
            </FunnelNote>
          </CardBody>
        </Card>
      </ChartsRow>

      {stats.needsHuman > 0 && (
        <NeedsPersonLink href="/dashboard/inbox?status=needs_human">
          <Hand aria-hidden />
          {stats.needsHuman} {stats.needsHuman === 1 ? "chat is" : "chats are"} waiting for a person
          <ArrowRight aria-hidden />
        </NeedsPersonLink>
      )}
    </>
  );
}
