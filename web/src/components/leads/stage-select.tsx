"use client";

import { useState, useTransition } from "react";
import { updateLeadStageAction } from "@/lib/actions";
import { activeTemplate } from "@/lib/template";
import type { LeadStage } from "@/lib/types";

const stages = Object.keys(activeTemplate.stageLabels) as LeadStage[];

/** Move a lead to another stage. Shows the new stage at once and puts it back if the API refuses. */
export function StageSelect({ leadId, stage, leadName }: { leadId: string; stage: LeadStage; leadName: string }) {
  const [value, setValue] = useState(stage);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onChange(next: LeadStage) {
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

  return (
    <div>
      <select
        aria-label={`Stage for ${leadName}`}
        value={value}
        disabled={pending}
        onChange={(e) => onChange(e.target.value as LeadStage)}
        className="h-7 rounded-md border border-border bg-surface px-1.5 text-xs outline-none focus:border-accent disabled:opacity-60"
      >
        {stages.map((s) => (
          <option key={s} value={s}>
            {activeTemplate.stageLabels[s]}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="mt-1 text-[11px] text-critical-text">
          {error}
        </p>
      )}
    </div>
  );
}
