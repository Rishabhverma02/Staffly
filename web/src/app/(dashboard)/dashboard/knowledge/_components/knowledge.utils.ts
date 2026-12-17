import type { KnowledgeDocument } from "@/lib/types";

/** Passages the AI can search: only indexed documents count. */
export function searchablePassages(documents: KnowledgeDocument[]): number {
  return documents.reduce((n, d) => n + (d.status === "indexed" ? d.chunkCount : 0), 0);
}
