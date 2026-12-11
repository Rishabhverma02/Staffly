// Agent runs and their steps. Server-rendered: the selected run is in the URL (?t=…), so a trace
// can be linked from the inbox and the test chat.

import { Bot, Brain, CircleAlert, Database, PauseCircle, ShieldAlert, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";
import { Badge, type Tone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { timeAgo } from "@/lib/format";
import type { AgentRun, RunStatus, TraceStep, TraceStepKind } from "@/lib/types";
import { cn, formatInr, formatMs } from "@/lib/utils";

const kindMeta: Record<TraceStepKind, { label: string; Icon: typeof Bot }> = {
  agent: { label: "Agent", Icon: Bot },
  llm: { label: "LLM call", Icon: Brain },
  tool: { label: "Tool", Icon: Wrench },
  retrieval: { label: "Retrieval", Icon: Database },
  guardrail: { label: "Guardrail", Icon: ShieldCheck },
};

export const runStatusMeta: Record<RunStatus, { label: string; tone: Tone }> = {
  ok: { label: "Replied", tone: "good" },
  blocked: { label: "Blocked", tone: "warning" },
  skipped: { label: "AI paused", tone: "neutral" },
  error: { label: "Failed", tone: "critical" },
};

/** Where each step's bar starts: steps run one after another. */
export function stepOffsets(steps: Pick<TraceStep, "durationMs">[]): number[] {
  let cursor = 0;
  return steps.map((s) => {
    const start = cursor;
    cursor += s.durationMs;
    return start;
  });
}

export function TraceViewer({ runs, selected, now }: { runs: AgentRun[]; selected: AgentRun | null; now: string }) {
  const at = new Date(now);
  if (runs.length === 0 && !selected) {
    return (
      <Card className="p-10 text-center text-sm text-muted">
        No agent runs yet. Send a message in the{" "}
        <Link href="/dashboard/test-chat" className="text-accent hover:underline">
          test chat
        </Link>{" "}
        to see one.
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <Card className="h-fit overflow-hidden">
        <ul className="divide-y divide-border" aria-label="Agent runs">
          {runs.map((r) => {
            const status = runStatusMeta[r.status];
            return (
              <li key={r.id}>
                <Link
                  href={`/dashboard/traces?t=${r.id}`}
                  aria-current={r.id === selected?.id ? "true" : undefined}
                  className={cn("block px-4 py-3", r.id === selected?.id ? "bg-subtle" : "hover:bg-subtle/60")}
                >
                  <div className="flex items-center gap-2">
                    <p className="flex-1 truncate text-sm font-medium">{r.leadName ?? "Unknown lead"}</p>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">{r.input ?? "—"}</p>
                  <p className="tabular mt-0.5 text-[11px] text-muted">
                    {timeAgo(r.createdAt, at)} · {formatMs(r.totalMs)}
                    {r.intent ? ` · ${r.intent}` : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>

      {selected ? <RunDetail run={selected} /> : <Card className="p-10 text-center text-sm text-muted">Select a run</Card>}
    </div>
  );
}

export function RunDetail({ run }: { run: AgentRun }) {
  const offsets = stepOffsets(run.steps);
  const total = Math.max(run.totalMs, ...run.steps.map((s, i) => offsets[i] + s.durationMs), 1);
  const status = runStatusMeta[run.status];

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border px-5 py-3 text-sm">
        <Badge tone={status.tone}>{status.label}</Badge>
        <span className="text-muted">
          Intent <span className="text-fg">{run.intent ?? "—"}</span>
        </span>
        <span className="text-muted">
          Agent <span className="text-fg">{run.agent ?? "—"}</span>
        </span>
        <span className="text-muted">
          Latency <span className="tabular text-fg">{formatMs(run.totalMs)}</span>
        </span>
        <span className="text-muted">
          Cost <span className="tabular text-fg">{formatInr(run.costInr)}</span>
        </span>
      </div>

      <dl className="grid gap-3 border-b border-border px-5 py-4 text-sm md:grid-cols-2">
        <div>
          <dt className="text-xs text-muted">Customer said</dt>
          <dd className="mt-1 whitespace-pre-wrap">{run.input ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">AI replied</dt>
          <dd className={cn("mt-1 whitespace-pre-wrap", !run.output && "text-muted italic")}>
            {run.output ?? (run.status === "skipped" ? "Nothing: a person has this chat" : "No reply")}
          </dd>
        </div>
      </dl>

      {run.error && (
        <p role="alert" className="flex items-start gap-2 border-b border-border bg-critical-soft px-5 py-3 text-sm text-critical-text">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {run.error}
        </p>
      )}

      <ol className="divide-y divide-border" aria-label="Steps">
        {run.steps.map((s, i) => {
          const blocked = s.status === "blocked";
          const { label, Icon } = blocked
            ? { label: "Guardrail", Icon: ShieldAlert }
            : s.name === "pipeline"
              ? { label: "Pipeline", Icon: PauseCircle }
              : kindMeta[s.kind];
          return (
            <li
              key={`${s.name}-${i}`}
              className="grid grid-cols-1 items-center gap-2 px-5 py-2.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
            >
              <div className="flex min-w-0 items-start gap-2">
                <Icon className={cn("mt-0.5 size-4 shrink-0", blocked ? "text-warning" : "text-muted")} aria-label={label} />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm">
                    <span className="font-mono text-[13px]">{s.name}</span>
                    {blocked && <Badge tone="warning">Blocked</Badge>}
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
  );
}
