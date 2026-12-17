"use client";

import { useState, useTransition } from "react";
import { connectCalendarAction, disconnectCalendarAction, type ActionResult } from "@/lib/actions";

/** Connecting (Google's sign-in) and disconnecting the calendar. */
export function useCalendarConnection() {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  return {
    pending,
    error: result && !result.ok ? result.error : null,
    connect: () => startTransition(async () => setResult(await connectCalendarAction())),
    disconnect() {
      if (window.confirm("Disconnect Google Calendar? Visits already in it stay there.")) {
        startTransition(async () => setResult(await disconnectCalendarAction()));
      }
    },
  };
}
