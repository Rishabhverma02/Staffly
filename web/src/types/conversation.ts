// Conversations on WhatsApp, email and the web chat.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

import type { AgentName, Channel, Language } from "./common";

// ai_handling: the AI replies. needs_human: the AI asked for a person.
// human_handling: a person took over and the AI is paused. closed: finished.
export type ConversationStatus = "ai_handling" | "needs_human" | "human_handling" | "closed";
export type MessageRole = "customer" | "agent" | "human" | "system";

/** A knowledge base passage an AI reply relied on. */
export interface Citation {
  docName: string;
  snippet: string;
  documentId?: string;
}

export interface Message {
  id: string;
  role: MessageRole;
  agent: AgentName | null;
  text: string;
  citations: Citation[] | null;
  traceId: string | null; // the agent run that wrote this reply
  /** On WhatsApp: pending (being sent), sent, delivered, read or failed. Absent: not sent on a channel. */
  deliveryStatus?: DeliveryStatus | null;
  /** Why it wasn't delivered. */
  deliveryError?: string | null;
  createdAt: string;
}

export type DeliveryStatus = "pending" | "sent" | "delivered" | "read" | "failed";

export interface LeadSummary {
  id: string;
  name: string | null;
  phone: string | null;
}

export interface Conversation {
  id: string;
  leadId: string;
  channel: Channel;
  language: Language | null;
  status: ConversationStatus;
  createdAt: string;
  updatedAt: string;
  lead: LeadSummary;
  lastMessage: Message | null;
}

export interface ConversationDetail extends Conversation {
  messages: Message[];
}
