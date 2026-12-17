"use client";

import { useState, useTransition, type FormEvent } from "react";
import { updatePersonaAction, type ActionResult } from "@/lib/actions";
import type { Persona } from "@/lib/types";

/** The persona being edited, whether it differs from the saved one, and saving it. */
export function usePersonaForm(persona: Persona) {
  const [draft, setDraft] = useState(persona);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const changed = JSON.stringify(draft) !== JSON.stringify(persona);

  const set = <K extends keyof Persona>(key: K, value: Persona[K]) => setDraft((d) => ({ ...d, [key]: value }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => setResult(await updatePersonaAction(null, data)));
  }

  return {
    draft,
    set,
    submit,
    pending,
    canSave: !pending && changed && Boolean(draft.name.trim()),
    saved: Boolean(result?.ok) && !changed,
    error: result && !result.ok ? result.error : null,
  };
}
