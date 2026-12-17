import type { BannerTone } from "@/components/conversation";
import type { ConversationStatus, Message } from "@/lib/types";

export type InboxFilter = ConversationStatus | "all";

export const inboxFilters: { id: InboxFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "needs_human", label: "Needs a person" },
  { id: "human_handling", label: "You're handling" },
  { id: "ai_handling", label: "AI handling" },
  { id: "closed", label: "Closed" },
];

/** The filter named in the URL, or "all" for anything unknown. */
export function parseFilter(value: unknown): InboxFilter {
  return inboxFilters.find((f) => f.id === value)?.id ?? "all";
}

/** The inbox URL for a filter and an open conversation: ?status=…&c=… */
export function inboxHref(filter: InboxFilter, conversationId?: string): string {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (conversationId) params.set("c", conversationId);
  const query = params.toString();
  return query ? `/dashboard/inbox?${query}` : "/dashboard/inbox";
}

/** What the list shows under the name: the last message, with who sent it if it wasn't the customer. */
export function preview(message: Message | null): string {
  if (!message) return "No messages yet";
  const who = message.role === "agent" ? "AI: " : message.role === "human" ? "You: " : "";
  return who + message.text;
}

/** The strip above the thread, for statuses that need explaining. */
export const statusBanner: Partial<Record<ConversationStatus, { tone: BannerTone; text: string }>> = {
  needs_human: { tone: "warning", text: "The AI asked for a person on this chat. Take over or hand it back." },
  human_handling: { tone: "accent", text: "You're handling this chat. The AI stays quiet until you hand it back." },
  closed: { tone: "neutral", text: "This conversation is closed." },
};
