"use client";

import { useOptimistic, useState, useTransition } from "react";
import {
  deleteProjectAction,
  markProjectReviewedAction,
  setProjectActiveAction,
  type ActionResult,
} from "@/lib/actions";
import type { Project } from "@/lib/types";

/** A project's actions: confirm what the AI found, let the AI suggest it or not, or remove it. */
export function useProjectCard(project: Project) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useOptimistic(project.isActive); // the box shows the change at once

  const act = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const outcome = await action();
      setError(outcome.ok ? null : outcome.error);
    });

  return {
    error,
    pending,
    active,
    markReviewed: () => act(() => markProjectReviewedAction(project.id)),
    setSuggested: (next: boolean) =>
      act(async () => {
        setActive(next);
        return setProjectActiveAction(project.id, next);
      }),
    remove() {
      if (window.confirm(`Remove “${project.name}”? The AI will stop suggesting it.`)) {
        act(() => deleteProjectAction(project.id));
      }
    },
  };
}
