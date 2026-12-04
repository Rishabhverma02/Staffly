// Domain types shared by the dashboard. They mirror the API schemas in api/app/schemas,
// so swapping mock data for real fetches later does not change any component.

export type Channel = "whatsapp" | "email" | "web";
export type Language = "en" | "hi" | "hinglish";
export type AgentName = "router" | "sales" | "support" | "scheduler";

export type LeadStage =
  | "new"
  | "qualified"
  | "visit_booked"
  | "negotiation"
  | "won"
  | "lost";

export type LeadScore = "hot" | "warm" | "cold";

export interface Lead {
  id: string;
  name: string;
  phone: string;
  channel: Channel;
  source: string; // e.g. "Meta Lead Ad", "Portal email", "Website form"
  stage: LeadStage;
  score: LeadScore;
  /** Industry-specific qualification answers, defined by the workspace's template. */
  qualification: Record<string, string>;
  firstReplySeconds: number;
  lastActivity: string;
  owner: string;
}

export interface Citation {
  docId: string;
  docName: string;
  snippet: string;
}

export interface Message {
  id: string;
  role: "customer" | "agent" | "human" | "system";
  agent?: AgentName;
  text: string;
  time: string;
  citations?: Citation[];
}

export type ConversationStatus = "ai_handling" | "needs_human" | "closed";

export interface Conversation {
  id: string;
  leadId: string;
  channel: Channel;
  language: Language;
  status: ConversationStatus;
  unread: number;
  preview: string;
  time: string;
  messages: Message[];
  traceId?: string;
}

export type ApprovalKind = "discount" | "refund" | "booking" | "outbound_message";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface Approval {
  id: string;
  kind: ApprovalKind;
  leadId: string;
  requestedBy: AgentName;
  summary: string;
  reason: string;
  proposedAction: string;
  risk: "low" | "medium" | "high";
  time: string;
  status: ApprovalStatus;
}

export interface KnowledgeDoc {
  id: string;
  name: string;
  kind: "pdf" | "sheet" | "faq" | "url";
  sizeKb: number;
  chunks: number;
  status: "indexed" | "processing" | "failed";
  updated: string;
}

export type TraceStepKind = "agent" | "llm" | "tool" | "retrieval" | "guardrail";

export interface TraceStep {
  id: string;
  kind: TraceStepKind;
  name: string;
  detail: string;
  durationMs: number;
  costInr?: number;
  status: "ok" | "blocked" | "error";
  depth: number;
}

export interface Trace {
  id: string;
  conversationId: string;
  leadName: string;
  started: string;
  totalMs: number;
  costInr: number;
  steps: TraceStep[];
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

export interface DailyCount {
  day: string; // short label, e.g. "Nov 21"
  value: number;
}
