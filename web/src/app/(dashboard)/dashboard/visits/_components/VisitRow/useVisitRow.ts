"use client";

import { useState, useTransition } from "react";
import { setVisitStatusAction, type ActionResult } from "@/lib/actions";
import type { Booking } from "@/lib/types";

/** A visit's actions: mark it done or a no-show, cancel it, or open the reschedule form. */
export function useVisitRow(visit: Booking, now: string) {
  const [rescheduling, setRescheduling] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const open = visit.status === "confirmed";
  const started = new Date(visit.startsAt) <= new Date(now);

  function act(action: () => Promise<ActionResult>) {
    startTransition(async () => setResult(await action()));
  }

  return {
    pending,
    error: result && !result.ok ? result.error : null,
    canMove: open && !started, // reschedule or cancel
    canClose: open && started, // done or no-show
    rescheduling,
    toggleReschedule: () => setRescheduling((r) => !r),
    rescheduled(outcome: ActionResult) {
      setResult(outcome);
      if (outcome.ok) setRescheduling(false);
    },
    markDone: () => act(() => setVisitStatusAction(visit.id, "done")),
    markNoShow: () => act(() => setVisitStatusAction(visit.id, "no_show")),
    cancel() {
      if (window.confirm("Cancel this visit? The AI will tell the customer.")) {
        act(() => setVisitStatusAction(visit.id, "cancelled", true));
      }
    },
  };
}
