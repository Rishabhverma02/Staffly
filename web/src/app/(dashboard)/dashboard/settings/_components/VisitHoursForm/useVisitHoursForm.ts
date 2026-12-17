"use client";

import { useState, useTransition, type FormEvent } from "react";
import { updateVisitHoursAction, type ActionResult } from "@/lib/actions";
import type { VisitHours } from "@/lib/types";
import { slotsPerDay } from "../settings.utils";

/** The hours being edited, how many slots they make, and saving them. */
export function useVisitHoursForm(hours: VisitHours) {
  const [draft, setDraft] = useState(hours);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const changed = JSON.stringify(draft) !== JSON.stringify(hours);
  const perDay = slotsPerDay(draft);

  const set = <K extends keyof VisitHours>(key: K, value: VisitHours[K]) => {
    setResult(null);
    setDraft((d) => ({ ...d, [key]: value }));
  };
  const toggleDay = (day: number) =>
    set("days", draft.days.includes(day) ? draft.days.filter((d) => d !== day) : [...draft.days, day].sort());

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => setResult(await updateVisitHoursAction(draft)));
  }

  return {
    draft,
    set,
    toggleDay,
    perDay,
    submit,
    pending,
    canSave: changed && !pending && perDay > 0 && draft.days.length > 0,
    result,
  };
}
