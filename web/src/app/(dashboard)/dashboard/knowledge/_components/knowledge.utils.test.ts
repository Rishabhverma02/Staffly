import { describe, expect, it } from "vitest";
import type { KnowledgeDocument } from "@/lib/types";
import { searchablePassages } from "./knowledge.utils";

const doc = (status: KnowledgeDocument["status"], chunkCount: number) => ({ status, chunkCount }) as KnowledgeDocument;

describe("searchablePassages", () => {
  it("counts passages of indexed documents only", () => {
    expect(searchablePassages([doc("indexed", 12), doc("processing", 5), doc("failed", 3), doc("indexed", 1)])).toBe(13);
    expect(searchablePassages([])).toBe(0);
  });
});
