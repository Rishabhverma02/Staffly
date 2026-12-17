"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/actions";

/**
 * Runs a Server Action from a button and keeps its error to show.
 * `pending` is true while it runs; the page re-renders with fresh data when it succeeds.
 *
 *   const { run, pending, error } = useServerAction(deleteTestChatAction);
 *   <Button disabled={pending} onClick={() => run(id)}>Delete</Button>
 */
export function useServerAction<Args extends unknown[]>(action: (...args: Args) => Promise<ActionResult>) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(...args: Args) {
    setError(null);
    startTransition(async () => {
      const result = await action(...args);
      if (!result.ok) setError(result.error);
    });
  }

  return { run, pending, error };
}
