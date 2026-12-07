// Sample data for the screens whose API isn't built yet. All names and numbers are fictional.
// Leads, conversations and overview numbers come from the API; each export here is replaced by its
// checkpoint: approvals (CP8), knowledge base (CP6), traces (CP4), evals (CP10), workspace (Phase 3).
import type { Approval, EvalRun, KnowledgeDoc, Trace } from "./types";

export const workspace = {
  name: "Sharma Realty",
  plan: "Growth",
  aiSpendThisMonthInr: 3840,
  aiSpendCapInr: 6000,
};

export const approvals: Approval[] = [
  {
    id: "A-311",
    kind: "discount",
    leadName: "Priya Nair",
    requestedBy: "sales",
    summary: "₹5L discount on Wakad 3 BHK (₹1.2Cr → ₹1.15Cr)",
    reason: "Hot lead, ready to book this week. Visited site twice. Discount is 4.2%, above the 2% auto-approve limit.",
    proposedAction: "Reply: “Good news Priya, we can do ₹1.15Cr if the booking amount is paid by Sunday.”",
    risk: "high",
    time: "12m ago",
    status: "pending",
  },
  {
    id: "A-310",
    kind: "booking",
    leadName: "Arjun Reddy",
    requestedBy: "scheduler",
    summary: "Site visit on Sunday 10 AM, outside working hours",
    reason: "The customer asked for Sunday. The calendar marks Sunday as off for Anil.",
    proposedAction: "Create a calendar event for Sunday 10:00–11:00 and send confirmation on email.",
    risk: "medium",
    time: "48m ago",
    status: "pending",
  },
  {
    id: "A-309",
    kind: "outbound_message",
    leadName: "Deepa Joshi",
    requestedBy: "sales",
    summary: "Re-engage a lost lead with the new 1 BHK launch",
    reason: "Lead went cold 30 days ago. The new launch matches the original budget.",
    proposedAction: "Send WhatsApp template “new_launch_v2” with the Baner 1 BHK brochure.",
    risk: "low",
    time: "3h ago",
    status: "pending",
  },
  {
    id: "A-305",
    kind: "booking",
    leadName: "Ananya Iyer",
    requestedBy: "scheduler",
    summary: "Second visit with family on Saturday",
    reason: "Customer asked to bring family. Slot conflicts with another visit by 15 minutes.",
    proposedAction: "Book Saturday 5:15 PM instead of 5 PM.",
    risk: "low",
    time: "Yesterday",
    status: "approved",
  },
];

export const knowledgeDocs: KnowledgeDoc[] = [
  { id: "D-1", name: "Skyline Residency price sheet.pdf", kind: "pdf", sizeKb: 412, chunks: 38, status: "indexed", updated: "2d ago" },
  { id: "D-2", name: "Kharadi Heights brochure.pdf", kind: "pdf", sizeKb: 2860, chunks: 112, status: "indexed", updated: "5d ago" },
  { id: "D-3", name: "RERA & possession FAQ", kind: "faq", sizeKb: 24, chunks: 21, status: "indexed", updated: "1w ago" },
  { id: "D-4", name: "Inventory – Nov 2026.xlsx", kind: "sheet", sizeKb: 96, chunks: 64, status: "processing", updated: "Just now" },
  { id: "D-5", name: "sharmarealty.example/projects", kind: "url", sizeKb: 0, chunks: 0, status: "failed", updated: "1h ago" },
];

export const traces: Trace[] = [
  {
    id: "T-5521",
    conversationId: "C-881",
    leadName: "Rohan Mehta",
    started: "10:35:02",
    totalMs: 2840,
    costInr: 0.42,
    steps: [
      { id: "s1", kind: "guardrail", name: "prompt_injection_check", detail: "Input clean (score 0.02)", durationMs: 38, status: "ok", depth: 0 },
      { id: "s2", kind: "guardrail", name: "pii_mask", detail: "Masked 1 phone number before LLM call", durationMs: 4, status: "ok", depth: 0 },
      { id: "s3", kind: "agent", name: "router", detail: "intent=book_visit, confidence 0.94 → scheduler", durationMs: 410, costInr: 0.03, status: "ok", depth: 0 },
      { id: "s4", kind: "agent", name: "scheduler", detail: "Booking a site visit for the slot the customer chose", durationMs: 2210, costInr: 0.39, status: "ok", depth: 0 },
      { id: "s5", kind: "llm", name: "claude · structured output", detail: "→ BookingRequest{date: Sat, time: 11:00, project: Skyline}", durationMs: 980, costInr: 0.31, status: "ok", depth: 1 },
      { id: "s6", kind: "tool", name: "calendar.check_availability", detail: "Sat 11:00–12:00 free for Anil", durationMs: 310, status: "ok", depth: 1 },
      { id: "s7", kind: "tool", name: "calendar.create_event", detail: "Event created · evt_8f2c", durationMs: 420, status: "ok", depth: 1 },
      { id: "s8", kind: "tool", name: "crm.update_lead", detail: "stage: qualified → visit_booked", durationMs: 140, status: "ok", depth: 1 },
      { id: "s9", kind: "llm", name: "claude · reply", detail: "Hinglish confirmation, 31 tokens", durationMs: 340, costInr: 0.08, status: "ok", depth: 1 },
      { id: "s10", kind: "tool", name: "whatsapp.send_message", detail: "Delivered · wamid.HBg…", durationMs: 182, status: "ok", depth: 0 },
    ],
  },
  {
    id: "T-5520",
    conversationId: "C-880",
    leadName: "Priya Nair",
    started: "10:22:47",
    totalMs: 1960,
    costInr: 0.36,
    steps: [
      { id: "s1", kind: "guardrail", name: "prompt_injection_check", detail: "Input clean (score 0.05)", durationMs: 41, status: "ok", depth: 0 },
      { id: "s2", kind: "agent", name: "router", detail: "intent=negotiate_price → sales", durationMs: 390, costInr: 0.03, status: "ok", depth: 0 },
      { id: "s3", kind: "agent", name: "sales", detail: "Customer asked for a 4.2% discount", durationMs: 1340, costInr: 0.33, status: "ok", depth: 0 },
      { id: "s4", kind: "retrieval", name: "kb.search", detail: "3 chunks · discount policy · rerank top 0.81", durationMs: 220, status: "ok", depth: 1 },
      { id: "s5", kind: "guardrail", name: "approval_policy", detail: "Discount 4.2% > 2% auto limit → human approval A-311", durationMs: 6, status: "blocked", depth: 1 },
      { id: "s6", kind: "tool", name: "approvals.create", detail: "A-311 created, broker notified on Slack", durationMs: 160, status: "ok", depth: 1 },
    ],
  },
];

export const evalRuns: EvalRun[] = [
  { id: "E-12", promptVersion: "sales-v7", date: "Dec 3", cases: 120, passed: 109, avgCostInr: 0.38, p50LatencyMs: 2100, note: "Added budget follow-up question" },
  { id: "E-11", promptVersion: "sales-v6", date: "Nov 28", cases: 120, passed: 101, avgCostInr: 0.41, p50LatencyMs: 2350, note: "Hinglish few-shot examples" },
  { id: "E-10", promptVersion: "sales-v5", date: "Nov 22", cases: 110, passed: 88, avgCostInr: 0.44, p50LatencyMs: 2420, note: "Router split into intents" },
  { id: "E-09", promptVersion: "sales-v4", date: "Nov 15", cases: 110, passed: 79, avgCostInr: 0.52, p50LatencyMs: 2810, note: "Baseline single agent" },
];
