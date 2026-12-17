// The latest eval run against the one before it, then every run.

import { StatTile } from "@/components/charts";
import { Td, Th } from "@/components/ui";
import type { EvalRun } from "@/types";
import { formatMs, formatRupees } from "@/lib/format";
import { lowerIsBetter, passRate, percentChange } from "./evals.utils";
import {
  LiveBadge,
  Meter,
  MeterFill,
  Rate,
  RunsCard,
  RunsHeader,
  RunsTable,
  Tiles,
  Version,
} from "./EvalsView.styled";

export function EvalsView({ runs }: { runs: EvalRun[] }) {
  const [latest, previous] = runs;
  const passNow = passRate(latest.passed, latest.cases);
  const passBefore = passRate(previous.passed, previous.cases);
  const versus = previous.promptVersion;

  return (
    <>
      <Tiles aria-label="Latest run">
        <StatTile
          label={`Pass rate · ${latest.promptVersion}`}
          value={`${passNow}%`}
          delta={{ text: `+${(passNow - passBefore).toFixed(1)} pts`, direction: "up", good: true, label: `vs ${versus}` }}
        />
        <StatTile
          label="Cost per conversation"
          value={formatRupees(latest.avgCostInr)}
          delta={lowerIsBetter(percentChange(latest.avgCostInr, previous.avgCostInr), versus)}
        />
        <StatTile
          label="Median latency"
          value={formatMs(latest.p50LatencyMs)}
          delta={lowerIsBetter(percentChange(latest.p50LatencyMs, previous.p50LatencyMs), versus)}
        />
      </Tiles>

      <RunsCard>
        <RunsHeader title="Runs" description="Newest first. Each prompt version is compared on the same test cases." />
        <RunsTable>
          <thead>
            <tr>
              <th>Prompt version</th>
              <th>Pass rate</th>
              <Th $align="right">Cases</Th>
              <Th $align="right">Cost / conv.</Th>
              <Th $align="right">p50 latency</Th>
              <th>Change</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((r, i) => {
              const p = passRate(r.passed, r.cases);
              return (
                <tr key={r.id}>
                  <td>
                    <Version>{r.promptVersion}</Version>
                    {i === 0 && <LiveBadge tone="accent">Live</LiveBadge>}
                  </td>
                  <td>
                    <Rate>
                      <Meter
                        role="meter"
                        aria-label={`Pass rate ${p}%`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={p}
                      >
                        <MeterFill $percent={p} />
                      </Meter>
                      <span className="tabular">{p}%</span>
                    </Rate>
                  </td>
                  <Td $align="right" $muted className="tabular">
                    {r.passed}/{r.cases}
                  </Td>
                  <Td $align="right" className="tabular">
                    {formatRupees(r.avgCostInr)}
                  </Td>
                  <Td $align="right" className="tabular">
                    {formatMs(r.p50LatencyMs)}
                  </Td>
                  <Td $muted>{r.note}</Td>
                  <Td $muted>{r.date}</Td>
                </tr>
              );
            })}
          </tbody>
        </RunsTable>
      </RunsCard>
    </>
  );
}
