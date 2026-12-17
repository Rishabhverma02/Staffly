// Types shared by several areas of the dashboard.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

export type Channel = "whatsapp" | "email" | "web";
export type Language = "en" | "hi" | "hinglish";
export type AgentName = "router" | "sales" | "support" | "scheduler";

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
