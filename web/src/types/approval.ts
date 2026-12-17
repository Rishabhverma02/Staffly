// Approvals: questions only the team can answer.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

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
