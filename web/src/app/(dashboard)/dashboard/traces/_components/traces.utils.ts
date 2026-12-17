import { Bot, Brain, Database, PauseCircle, ShieldAlert, ShieldCheck, Wrench } from "lucide-react";
import type { AgentRun, TraceStep, TraceStepKind } from "@/lib/types";

const kindMeta: Record<TraceStepKind, { label: string; Icon: typeof Bot }> = {
  agent: { label: "Agent", Icon: Bot },
  llm: { label: "LLM call", Icon: Brain },
  tool: { label: "Tool", Icon: Wrench },
  retrieval: { label: "Retrieval", Icon: Database },
  guardrail: { label: "Guardrail", Icon: ShieldCheck },
};

/** The icon and name for a step: a blocked step is a guardrail, the "pipeline" step is a pause. */
export function stepMeta(step: Pick<TraceStep, "kind" | "name" | "status">) {
  if (step.status === "blocked") return { label: "Guardrail", Icon: ShieldAlert };
  if (step.name === "pipeline") return { label: "Pipeline", Icon: PauseCircle };
  return kindMeta[step.kind];
}

/** Where each step's bar starts: steps run one after another. */
export function stepOffsets(steps: Pick<TraceStep, "durationMs">[]): number[] {
  let cursor = 0;
  return steps.map((s) => {
    const start = cursor;
    cursor += s.durationMs;
    return start;
  });
}

/** Each step's bar on the run's timeline, as percentages. A bar is never thinner than 0.8%, so it shows. */
export function stepBars(run: Pick<AgentRun, "totalMs" | "steps">) {
  const offsets = stepOffsets(run.steps);
  const total = Math.max(run.totalMs, ...run.steps.map((s, i) => offsets[i] + s.durationMs), 1);
  return run.steps.map((s, i) => ({
    left: (offsets[i] / total) * 100,
    width: Math.max((s.durationMs / total) * 100, 0.8),
  }));
}
