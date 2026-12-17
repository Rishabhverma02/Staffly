"use client";

import { useState, useTransition } from "react";
import { updateLeadStageAction } from "@/lib/actions";
import type { LeadStage } from "@/lib/types";

/** Shows the new stage at once and puts the old one back if the API refuses. */
export function useStageSelect(leadId: string, stage: LeadStage) {
  const [value, setValue] = useState(stage);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: LeadStage) {
    setValue(next);
    setError(null);
    startTransition(async () => {
      const result = await updateLeadStageAction(leadId, next);
      if (!result.ok) {
        setValue(stage);
        setError(result.error);
      }
    });
  }

  return { value, error, pending, change };
}
