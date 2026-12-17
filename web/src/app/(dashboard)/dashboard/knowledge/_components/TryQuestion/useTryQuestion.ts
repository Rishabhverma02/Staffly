"use client";

import { useState, useTransition, type FormEvent } from "react";
import { searchKnowledgeAction, type SearchResult } from "@/lib/actions";

/** Searches the knowledge base the way the AI would, and keeps the passages it found. */
export function useTryQuestion() {
  const [outcome, setOutcome] = useState<SearchResult | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => setOutcome(await searchKnowledgeAction(null, data)));
  }

  return { outcome, pending, submit };
}
