"use client";

import { useState, useTransition, type FormEvent } from "react";
import { createLeadAction, type ActionResult } from "@/lib/actions";

/** Opens and closes the form, and sends it. Typed values stay put if the API rejects them. */
export function useAddLead() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    setResult(null);
    setOpen((o) => !o);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const outcome = await createLeadAction(null, data);
      setResult(outcome);
      if (outcome.ok) {
        form.reset();
        setOpen(false);
      }
    });
  }

  return { open, close: () => setOpen(false), toggle, result, pending, submit };
}
