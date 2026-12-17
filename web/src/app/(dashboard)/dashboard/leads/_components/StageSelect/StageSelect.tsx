"use client";

import { activeTemplate } from "@/lib/template";
import type { LeadStage } from "@/lib/types";
import { CompactSelect, StageError } from "./StageSelect.styled";
import { useStageSelect } from "./useStageSelect";

const stages = Object.keys(activeTemplate.stageLabels) as LeadStage[];

/** Move a lead to another stage. */
export function StageSelect({ leadId, stage, leadName }: { leadId: string; stage: LeadStage; leadName: string }) {
  const { value, error, pending, change } = useStageSelect(leadId, stage);

  return (
    <div>
      <CompactSelect
        aria-label={`Stage for ${leadName}`}
        value={value}
        disabled={pending}
        onChange={(e) => change(e.target.value as LeadStage)}
      >
        {stages.map((s) => (
          <option key={s} value={s}>
            {activeTemplate.stageLabels[s]}
          </option>
        ))}
      </CompactSelect>
      {error && <StageError>{error}</StageError>}
    </div>
  );
}
