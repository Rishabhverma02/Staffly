// Test data shaped exactly like the API's responses.
import type { AgentRun, Approval, ConversationDetail, Lead, Message, OverviewStats } from "@/lib/types";

export const NOW = "2026-12-07T10:00:00.000Z";
export const minutesAgo = (m: number) => new Date(new Date(NOW).getTime() - m * 60_000).toISOString();

let seq = 0;
const id = (prefix: string) => `${prefix}-${++seq}`;

export function makeLead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: id("lead"),
    name: "Rohan Mehta",
    phone: "+919876543210",
    email: null,
    source: "Meta Lead Ad",
    stage: "new",
    score: "warm",
    qualification: {},
    interests: [],
    firstReplySeconds: 14,
    ownerUserId: null,
    createdAt: minutesAgo(120),
    updatedAt: minutesAgo(4),
    ...overrides,
  };
}

export function makeMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: id("msg"),
    role: "customer",
    agent: null,
    text: "Hi, 3BHK price?",
    citations: null,
    traceId: null,
    createdAt: minutesAgo(5),
    ...overrides,
  };
}

export function makeConversation(overrides: Partial<ConversationDetail> = {}): ConversationDetail {
  const lead = makeLead();
  const messages = overrides.messages ?? [makeMessage()];
  return {
    id: id("convo"),
    leadId: lead.id,
    channel: "whatsapp",
    language: "hinglish",
    status: "ai_handling",
    createdAt: minutesAgo(10),
    updatedAt: minutesAgo(5),
    lead: { id: lead.id, name: lead.name, phone: lead.phone },
    lastMessage: messages.at(-1) ?? null,
    messages,
    ...overrides,
  };
}

export function makeStats(overrides: Partial<OverviewStats> = {}): OverviewStats {
  return {
    newLeadsToday: 21,
    newLeadsYesterday: 33,
    leadsLast30Days: 100,
    medianFirstReplySeconds: 18,
    qualifiedRate: 0.6,
    visitsBooked: 23,
    needsHuman: 2,
    leadsPerDay: Array.from({ length: 14 }, (_, i) => ({
      day: new Date(Date.UTC(2026, 10, 24 + i)).toISOString().slice(0, 10), // 24 Nov … 7 Dec
      value: i,
    })),
    funnel: [
      { stage: "new", value: 100 },
      { stage: "qualified", value: 60 },
      { stage: "visit_booked", value: 23 },
      { stage: "negotiation", value: 9 },
      { stage: "won", value: 4 },
    ],
    ...overrides,
  };
}

export function makeRun(overrides: Partial<AgentRun> = {}): AgentRun {
  return {
    id: id("run"),
    conversationId: "convo-1",
    leadName: "Rohan Mehta",
    status: "ok",
    intent: "pricing",
    agent: "sales",
    input: "Baner 3BHK price?",
    output: "3 BHK starts at ₹1.2 Cr.",
    steps: [
      { kind: "guardrail", name: "guardrails", detail: "Input clean", durationMs: 4, status: "ok", costInr: null },
      { kind: "agent", name: "router", detail: "intent=pricing", durationMs: 10, status: "ok", costInr: null },
      { kind: "agent", name: "sales", detail: "Reply drafted (24 characters)", durationMs: 26, status: "ok", costInr: 0.2 },
    ],
    totalMs: 40,
    costInr: 0.2,
    error: null,
    createdAt: minutesAgo(3),
    ...overrides,
  };
}

export function makeApproval(overrides: Partial<Approval> = {}): Approval {
  return {
    id: id("approval"),
    kind: "discount",
    risk: "high",
    status: "pending",
    decision: null,
    summary: "Asked for a discount or an offer",
    question: "Kuch discount milega?",
    draft: "Main team se best offer check karke batati hoon.",
    finalText: null,
    leadId: "lead-1",
    leadName: "Rohan Mehta",
    isTest: false,
    conversationId: "convo-1",
    context: [],
    createdAt: minutesAgo(12),
    decidedAt: null,
    ...overrides,
  };
}
