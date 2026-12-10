// Domain types shared by the dashboard.
// The API types mirror api/app/schemas exactly (JSON fields are camelCase); keep the two in step.

export type Channel = "whatsapp" | "email" | "web";
export type Language = "en" | "hi" | "hinglish";
export type AgentName = "router" | "sales" | "support" | "scheduler";

export type LeadStage = "new" | "qualified" | "visit_booked" | "negotiation" | "won" | "lost";
export type LeadScore = "hot" | "warm" | "cold";

// ---- API: leads ------------------------------------------------------------------------------------

export interface Lead {
  id: string;
  name: string | null;
  phone: string | null; // E.164, e.g. +919876543210
  email: string | null;
  source: string; // e.g. "Meta Lead Ad", "Portal email", "Website form"
  stage: LeadStage;
  score: LeadScore;
  /** Industry-specific qualification answers, defined by the workspace's template. */
  qualification: Record<string, string>;
  /** The business's projects the customer showed interest in, most recent last. */
  interests: string[];
  firstReplySeconds: number | null;
  ownerUserId: string | null;
  createdAt: string; // ISO date-time
  updatedAt: string;
}

export interface LeadCreate {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  source: string;
  stage?: LeadStage;
  score?: LeadScore;
  qualification?: Record<string, string>;
}

export type LeadUpdate = Partial<Omit<LeadCreate, "qualification">> & {
  qualification?: Record<string, string | null>; // merged; null removes a key
};

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

// ---- API: conversations ----------------------------------------------------------------------------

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

// ---- API: the business and its AI assistant ---------------------------------------------------------

export type PersonaGender = "female" | "male";
export type PersonaTone = "friendly" | "professional";

/** How the AI assistant presents itself to customers. */
export interface Persona {
  name: string;
  gender: PersonaGender; // Hindi verbs agree with it: "karti hoon" / "karta hoon"
  tone: PersonaTone;
  emojis: boolean;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  templateId: string;
  monthlyAiCapInr: number;
  persona: Persona;
}

// ---- API: stats ------------------------------------------------------------------------------------

export interface OverviewStats {
  newLeadsToday: number;
  newLeadsYesterday: number;
  leadsLast30Days: number;
  medianFirstReplySeconds: number | null;
  qualifiedRate: number | null; // 0..1
  visitsBooked: number;
  needsHuman: number;
  leadsPerDay: { day: string; value: number }[]; // day is YYYY-MM-DD in India time
  funnel: { stage: LeadStage; value: number }[];
}

// ---- API: agent runs (traces) and the test chat ----------------------------------------------------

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

// ---- Approvals: questions only the team can answer ------------------------------------------------

/** What the question is about. `every_reply` only appears in older history. */
export type ApprovalKind = "discount" | "payment" | "commitment" | "complaint" | "question" | "every_reply";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "superseded";
/**
 * What the team did: answered it, took the chat over, or dismissed it. sent / edited / rewrite /
 * superseded: from the first version, when Approvals held AI replies before sending them.
 */
export type ApprovalDecision =
  | "answered"
  | "taken_over"
  | "dismissed"
  | "sent"
  | "edited"
  | "rewrite"
  | "superseded";

export interface ApprovalContextMessage {
  role: "customer" | "agent" | "human";
  text: string;
  createdAt: string;
}

export interface Approval {
  id: string;
  kind: ApprovalKind;
  risk: "low" | "medium" | "high";
  status: ApprovalStatus;
  decision: ApprovalDecision | null;
  /** One line for the queue, e.g. "Asked for a discount or an offer". */
  summary: string;
  /** The customer's message. */
  question: string | null;
  /** What the AI replied: that the team will get back to them. */
  draft: string;
  /** The team's answer, if any. */
  finalText: string | null;
  leadId: string;
  leadName: string;
  isTest: boolean;
  conversationId: string;
  context: ApprovalContextMessage[];
  createdAt: string;
  decidedAt: string | null;
}

export type DocumentKind = "pdf" | "docx" | "text";
export type DocumentStatus = "processing" | "indexed" | "failed";

/** A file or pasted text in the knowledge base, split into passages the AI searches. */
export interface KnowledgeDocument {
  id: string;
  name: string;
  kind: DocumentKind;
  status: DocumentStatus;
  sizeBytes: number;
  chunkCount: number;
  error: string | null; // why it failed
  createdAt: string;
  /** Projects the AI found in this document when it was added (only on the upload's response). */
  projectsFound?: string[];
}

export interface KnowledgePassage {
  documentId: string;
  documentName: string;
  text: string;
  score: number;
}

export interface KnowledgeSearchResult {
  passages: KnowledgePassage[];
  detail: string; // how the search went
}

// ---- API: projects --------------------------------------------------------------------------------

export type ProjectStatus = "upcoming" | "under_construction" | "ready";
export type ProjectSource = "manual" | "document";

export interface ProjectConfiguration {
  label: string; // "3 BHK"
  carpetSqft: number | null;
  priceMinInr: number | null;
  priceMaxInr: number | null;
}

/** A project the business sells. The AI only recommends active ones that suit the buyer. */
export interface Project {
  id: string;
  name: string;
  city: string;
  locality: string | null;
  status: ProjectStatus;
  possession: string | null;
  configurations: ProjectConfiguration[];
  highlights: string[];
  investmentPoints: string[];
  isActive: boolean;
  priceMinInr: number | null;
  priceMaxInr: number | null;
  source: ProjectSource;
  needsReview: boolean; // found in a document and not checked by the business yet
  sourceDocumentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectCreate {
  name: string;
  city: string;
  locality?: string | null;
  status?: ProjectStatus;
  possession?: string | null;
  configurations?: ProjectConfiguration[];
  highlights?: string[];
  investmentPoints?: string[];
  isActive?: boolean;
}

export type ProjectUpdate = Partial<ProjectCreate> & { needsReview?: boolean };

/** What reading the documents for projects did. */
export interface ProjectExtraction {
  created: string[];
  updated: string[];
  unchanged: string[];
  detail: string;
}

// ---- API: visits ----------------------------------------------------------------------------------

export type BookingStatus = "confirmed" | "cancelled" | "done" | "no_show";

/** A visit with a lead, booked by the AI in a chat or by the team. */
export interface Booking {
  id: string;
  leadId: string;
  leadName: string | null;
  leadPhone: string | null;
  conversationId: string | null;
  projectId: string | null;
  projectName: string | null;
  startsAt: string; // ISO date-time
  endsAt: string;
  status: BookingStatus;
  bookedBy: "ai" | "team";
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingUpdate {
  slot?: string; // new start, local time: "2026-12-13 11:00"
  status?: BookingStatus;
  note?: string | null;
  notifyCustomer?: boolean; // the AI writes to the customer about a new time or a cancellation
}

export interface FreeSlot {
  slot: string; // "2026-12-13 11:00"
  label: string; // "Sat 13 Dec, 11:00 am"
}

export interface Availability {
  hours: string; // "every day, 10:00–19:00"
  slots: FreeSlot[];
}

/** When visits can be booked. */
export interface VisitHours {
  days: number[]; // 0 = Monday … 6 = Sunday
  start: string; // "10:00"
  end: string; // "19:00"
  slotMinutes: number;
  visitsPerSlot: number;
  noticeHours: number;
  daysAhead: number;
  timezone: string;
}

/** The business's Google Calendar connection. */
/** The business's WhatsApp connection, and what's still missing. */
export interface WhatsAppSettings {
  /** From Meta: WhatsApp → API Setup → Phone number ID. */
  phoneNumberId: string | null;
  /** WHATSAPP_ACCESS_TOKEN is in api/.env. */
  accessTokenSet: boolean;
  /** WHATSAPP_APP_SECRET is in api/.env: webhook calls are checked to come from Meta. */
  appSecretSet: boolean;
  /** Messages can come in and go out. */
  connected: boolean;
  webhookPath: string;
}

export interface CalendarStatus {
  configured: boolean; // the server has a Google OAuth client
  connected: boolean;
  account: string | null; // the Google account's email
  calendarId: string | null;
  lastError: string | null; // the latest problem copying visits or reading busy times
  lastSyncedAt: string | null;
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

/** A point on the line chart: `day` is the label shown, e.g. "Dec 7". */
export interface DailyCount {
  day: string;
  value: number;
}
