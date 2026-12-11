import { Play } from "lucide-react";
import type { Metadata } from "next";
import { StatTile } from "@/components/charts/stat-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { evalRuns } from "@/lib/mock-data";
import { formatInr, formatMs } from "@/lib/utils";

export const metadata: Metadata = { title: "Evals" };

const pct = (passed: number, cases: number) => Math.round((passed / cases) * 1000) / 10;

export default function EvalsPage() {
  const [latest, previous] = evalRuns;
  const passNow = pct(latest.passed, latest.cases);
  const passBefore = pct(previous.passed, previous.cases);
  const costChange = Math.round(((latest.avgCostInr - previous.avgCostInr) / previous.avgCostInr) * 100);
  const latencyChange = Math.round(((latest.p50LatencyMs - previous.p50LatencyMs) / previous.p50LatencyMs) * 100);

  return (
    <>
      <PageHeader
        title="Evals"
        description="A fixed set of test conversations runs against every prompt change, in CI and on demand."
        actions={
          <Button size="sm" variant="primary">
            <Play className="size-3.5" /> Run eval suite
          </Button>
        }
      />

      <section aria-label="Latest run" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile
          label={`Pass rate · ${latest.promptVersion}`}
          value={`${passNow}%`}
          delta={{ text: `+${(passNow - passBefore).toFixed(1)} pts`, direction: "up", good: true, label: `vs ${previous.promptVersion}` }}
        />
        <StatTile
          label="Cost per conversation"
          value={formatInr(latest.avgCostInr)}
          delta={{ text: `${costChange}%`, direction: costChange <= 0 ? "down" : "up", good: costChange <= 0, label: `vs ${previous.promptVersion}` }}
        />
        <StatTile
          label="Median latency"
          value={formatMs(latest.p50LatencyMs)}
          delta={{ text: `${latencyChange}%`, direction: latencyChange <= 0 ? "down" : "up", good: latencyChange <= 0, label: `vs ${previous.promptVersion}` }}
        />
      </section>

      <Card className="mt-4 overflow-x-auto">
        <CardHeader title="Runs" description="Newest first. Each prompt version is compared on the same test cases." className="pb-3" />
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-border text-left text-xs text-muted">
              <th className="px-5 py-2.5 font-medium">Prompt version</th>
              <th className="px-5 py-2.5 font-medium">Pass rate</th>
              <th className="px-5 py-2.5 text-right font-medium">Cases</th>
              <th className="px-5 py-2.5 text-right font-medium">Cost / conv.</th>
              <th className="px-5 py-2.5 text-right font-medium">p50 latency</th>
              <th className="px-5 py-2.5 font-medium">Change</th>
              <th className="px-5 py-2.5 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {evalRuns.map((r, i) => {
              const p = pct(r.passed, r.cases);
              return (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3">
                    <span className="font-mono text-[13px]">{r.promptVersion}</span>
                    {i === 0 && (
                      <Badge tone="accent" className="ml-2">
                        Live
                      </Badge>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-1.5 w-28 overflow-hidden rounded-full bg-accent-soft"
                        role="meter"
                        aria-label={`Pass rate ${p}%`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={p}
                      >
                        <div className="h-full rounded-full bg-accent" style={{ width: `${p}%` }} />
                      </div>
                      <span className="tabular text-xs font-medium">{p}%</span>
                    </div>
                  </td>
                  <td className="tabular px-5 py-3 text-right text-muted">
                    {r.passed}/{r.cases}
                  </td>
                  <td className="tabular px-5 py-3 text-right">{formatInr(r.avgCostInr)}</td>
                  <td className="tabular px-5 py-3 text-right">{formatMs(r.p50LatencyMs)}</td>
                  <td className="px-5 py-3 text-muted">{r.note}</td>
                  <td className="px-5 py-3 text-muted">{r.date}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
