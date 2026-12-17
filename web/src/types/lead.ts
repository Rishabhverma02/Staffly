// Leads: the people the business is trying to win.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

export type LeadStage = "new" | "qualified" | "visit_booked" | "negotiation" | "won" | "lost";
export type LeadScore = "hot" | "warm" | "cold";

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
