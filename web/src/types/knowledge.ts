// The knowledge base the AI searches.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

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
