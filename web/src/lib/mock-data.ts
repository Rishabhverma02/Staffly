// Sample data for the screens whose API isn't built yet. All names and numbers are fictional.
// Leads, conversations and overview numbers come from the API; each export here is replaced by its
// checkpoint: evals (CP10), workspace (Phase 3).
import type { EvalRun } from "./types";

export const workspace = {
  name: "Sharma Realty",
  plan: "Growth",
  aiSpendThisMonthInr: 3840,
  aiSpendCapInr: 6000,
};

export const evalRuns: EvalRun[] = [
  { id: "E-12", promptVersion: "sales-v7", date: "Dec 3", cases: 120, passed: 109, avgCostInr: 0.38, p50LatencyMs: 2100, note: "Added budget follow-up question" },
  { id: "E-11", promptVersion: "sales-v6", date: "Nov 28", cases: 120, passed: 101, avgCostInr: 0.41, p50LatencyMs: 2350, note: "Hinglish few-shot examples" },
  { id: "E-10", promptVersion: "sales-v5", date: "Nov 22", cases: 110, passed: 88, avgCostInr: 0.44, p50LatencyMs: 2420, note: "Router split into intents" },
  { id: "E-09", promptVersion: "sales-v4", date: "Nov 15", cases: 110, passed: 79, avgCostInr: 0.52, p50LatencyMs: 2810, note: "Baseline single agent" },
];
