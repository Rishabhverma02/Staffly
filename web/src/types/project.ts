// Projects the business sells.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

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
