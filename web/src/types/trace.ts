// Agent runs (traces), the test chat and evals.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

import type { Approval } from "./approval";
import type { ConversationDetail, Message } from "./conversation";

export type TraceStepKind = "agent" | "llm" | "tool" | "retrieval" | "guardrail";
export type RunStatus = "ok" | "blocked" | "skipped" | "error";

export interface TraceStep {
  kind: TraceStepKind;
  name: string;
  detail: string;
  durationMs: number;
  status: "ok" | "blocked" | "error";
  costInr: number | null;
}

/** One run of the agents for one customer message. */
export interface AgentRun {
  id: string;
  conversationId: string;
  leadName: string | null;
  status: RunStatus;
  intent: string | null;
  agent: string | null;
  input: string | null; // the customer's message, with phone numbers and emails masked
  output: string | null; // the reply, if one was sent
  steps: TraceStep[];
  totalMs: number;
  costInr: number;
  error: string | null;
  createdAt: string;
}

export interface TestChatReply {
  customerMessage: Message;
  reply: Message | null;
  trace: AgentRun;
  conversation: ConversationDetail;
  /** The question this message put in Approvals for the team, if any. */
  approval?: Approval | null;
}

export interface EvalRun {
  id: string;
  promptVersion: string;
  date: string;
  cases: number;
  passed: number;
  avgCostInr: number;
  p50LatencyMs: number;
  note: string;
}
