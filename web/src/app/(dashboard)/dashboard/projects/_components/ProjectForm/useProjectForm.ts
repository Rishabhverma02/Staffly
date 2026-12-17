"use client";

import { useState, useTransition, type FormEvent } from "react";
import { saveProjectAction } from "@/lib/actions";
import { emptyConfiguration, type ConfigurationDraft, type ProjectDraft } from "@/lib/projects";

/** The form's draft, its configuration rows, and saving it. `projectId` null adds a new project. */
export function useProjectForm(projectId: string | null, initial: ProjectDraft, onDone: () => void) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof ProjectDraft>(key: K, value: ProjectDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const rows = draft.configurations;
  const setRow = (index: number, key: keyof ConfigurationDraft, value: string) =>
    set(
      "configurations",
      rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    );
  const addRow = () => set("configurations", [...rows, emptyConfiguration()]);
  // The last row is emptied rather than removed, so there is always one to type in.
  const removeRow = (index: number) =>
    set("configurations", rows.length > 1 ? rows.filter((_, j) => j !== index) : [emptyConfiguration()]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const outcome = await saveProjectAction(projectId, draft);
      if (outcome.ok) onDone();
      else setError(outcome.error);
    });
  }

  return { draft, set, setRow, addRow, removeRow, submit, error, pending };
}
