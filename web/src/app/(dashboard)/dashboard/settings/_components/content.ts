import { Hash, Mail, Sheet } from "lucide-react";
import { workspace } from "@/lib/mockData";
import { formatRupees } from "@/lib/format";

// Example data for the cards that aren't wired to the API yet.

export const integrations = [
  { name: "Gmail", detail: "sales@sharmarealty.example", Icon: Mail, connected: true },
  { name: "Google Sheets (CRM)", detail: "Not connected", Icon: Sheet, connected: false },
  { name: "Slack", detail: "Alerts to #leads", Icon: Hash, connected: false },
];

export const guardrails = [
  { label: "Monthly AI spend cap", value: formatRupees(workspace.aiSpendCapInr, 0), hint: "The AI pauses and alerts you at the cap." },
  { label: "Visits outside visit hours", value: "Go to a person", hint: "The AI only books free slots inside your visit hours." },
  { label: "Prompt-injection protection", value: "On", hint: "Suspicious messages are blocked and logged." },
  { label: "Mask phone numbers & emails", value: "On", hint: "PII is masked before any LLM call." },
];

export const workspaceRows = [
  { label: "Business name", value: workspace.name },
  { label: "Plan", value: workspace.plan },
  { label: "Reply languages", value: "English, Hindi, Hinglish", hint: "The AI replies in the customer's language." },
];
