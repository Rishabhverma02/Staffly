"use client";

import { useState, useTransition } from "react";
import { extractProjectsAction, type ExtractionResult } from "@/lib/actions";

/** Asks the AI to read the uploaded documents for projects, and keeps what it said. */
export function useFindInDocuments() {
  const [outcome, setOutcome] = useState<ExtractionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const find = () => startTransition(async () => setOutcome(await extractProjectsAction()));
  return { outcome, pending, find };
}
