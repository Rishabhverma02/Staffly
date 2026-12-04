"use client";

import { Bot, Brain, Database, ShieldAlert, ShieldCheck, Wrench } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Trace, TraceStepKind } from "@/lib/types";
import { cn, formatInr, formatMs } from "@/lib/utils";

const kindMeta: Record<TraceStepKind, { label: string; Icon: typeof Bot }> = {
  agent: { label: "Agent", Icon: Bot },
  llm: { label: "LLM call", Icon: Brain },
  tool: { label: "Tool", Icon: Wrench },
  retrieval: { label: "Retrieval", Icon: Database },
  guardrail: { label: "Guardrail", Icon: ShieldCheck },
};

/**
 * Waterfall view of one agent run. Mirrors what Langfuse records; this is the in-app summary.
 * Bar offset is the step's sequential start within the run, its width the step's duration.
 */
export function TraceViewer({ traces }: { traces: Trace[] }) {
  const [selectedId, setSelectedId] = useState(traces[0]?.id);
  const trace = traces.find((t) => t.id === selectedId) ?? traces[0];

  // Steps at depth 0 run one after another; children run within their parent.
  const offsets: number[] = [];
  let cursor = 0;
  let parentStart = 0;
  let childCursor = 0;
  for (const s of trace.steps) {
    if (s.depth === 0) {
      offsets.push(cursor);
      parentStart = cursor;
      childCursor = cursor;
      cursor += s.durationMs;
    } else {
      offsets.push(Math.max(childCursor, parentStart));
      childCursor += s.durationMs;
    }
  }
  const total = Math.max(trace.totalMs, cursor);

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <Card className="h-fit">
        <ul className="divide-y divide-border">
          {traces.map((t) => (
            <li key={t.id}>
              <button
                onClick={() => setSelectedId(t.id)}
                aria-current={t.id === trace.id}
                className={cn("w-full px-4 py-3 text-left", t.id === trace.id ? "bg-subtle" : "hover:bg-subtle/60")}
              >
                <p className="text-sm font-medium">{t.leadName}</p>
                <p className="tabular mt-0.5 text-xs text-muted">
                  {t.id} · {t.started} · {formatMs(t.totalMs)} · {formatInr(t.costInr)}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border px-5 py-3 text-sm">
          <span className="font-medium">{trace.id}</span>
          <span className="text-muted">
            Steps <span className="tabular text-fg">{trace.steps.length}</span>
          </span>
          <span className="text-muted">
            Latency <span className="tabular text-fg">{formatMs(trace.totalMs)}</span>
          </span>
          <span className="text-muted">
            Cost <span className="tabular text-fg">{formatInr(trace.costInr)}</span>
          </span>
        </div>

        <ol className="divide-y divide-border">
          {trace.steps.map((s, i) => {
            const { label, Icon } = s.status === "blocked" ? { label: "Guardrail", Icon: ShieldAlert } : kindMeta[s.kind];
            return (
              <li key={s.id} className="grid grid-cols-1 items-center gap-2 px-5 py-2.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="flex min-w-0 items-start gap-2" style={{ paddingLeft: s.depth * 20 }}>
                  <Icon
                    className={cn("mt-0.5 size-4 shrink-0", s.status === "blocked" ? "text-warning" : "text-muted")}
                    aria-label={label}
                  />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm">
                      <span className="font-mono text-[13px]">{s.name}</span>
                      {s.status === "blocked" && <Badge tone="warning">Needs approval</Badge>}
                    </p>
                    <p className="truncate text-xs text-muted" title={s.detail}>
                      {s.detail}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative h-2 flex-1 rounded-full bg-subtle" aria-hidden>
                    <div
                      className="absolute h-2 rounded-full bg-[var(--series-1)]"
                      style={{
                        left: `${(offsets[i] / total) * 100}%`,
                        width: `${Math.max((s.durationMs / total) * 100, 0.8)}%`,
                      }}
                    />
                  </div>
                  <span className="tabular w-14 text-right text-xs">{formatMs(s.durationMs)}</span>
                  <span className="tabular w-12 text-right text-xs text-muted">{s.costInr ? formatInr(s.costInr) : ""}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
