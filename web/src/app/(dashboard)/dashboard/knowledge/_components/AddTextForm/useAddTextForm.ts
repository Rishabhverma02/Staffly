"use client";

import { useState, useTransition, type FormEvent } from "react";
import { addTextDocumentAction, type ActionResult } from "@/lib/actions";

/** Sends the title and text; clears the form only when it was added, so nothing typed is lost. */
export function useAddTextForm() {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const outcome = await addTextDocumentAction(null, data);
      setResult(outcome);
      if (outcome.ok) form.reset();
    });
  }

  return { result, pending, submit };
}
