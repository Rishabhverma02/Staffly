"use client";

import { ScoreBadge } from "@/components/domain-badges";
import { leadLabel, timeAgo } from "@/lib/format";
import { activeTemplate } from "@/lib/template";
import type { Lead } from "@/lib/types";
import {
  Board,
  CardList,
  EmptyStage,
  LeadCard,
  LeadFooter,
  LeadName,
  LeadSummary,
  LeadTime,
  StageColumn,
  StageHeading,
} from "./LeadsBoard.styled";
import { boardStages, qualificationSummary } from "./leads.utils";

/** The pipeline: one column per open stage, a card per lead. */
export function LeadsBoard({ leads, at }: { leads: Lead[]; at: Date }) {
  return (
    <Board>
      {boardStages.map((stage) => {
        const inStage = leads.filter((l) => l.stage === stage);
        return (
          <StageColumn key={stage} aria-label={activeTemplate.stageLabels[stage]}>
            <StageHeading>
              {activeTemplate.stageLabels[stage]}
              <span className="tabular">{inStage.length}</span>
            </StageHeading>
            <CardList>
              {inStage.map((l) => (
                <li key={l.id}>
                  <LeadCard interactive>
                    <LeadName>{leadLabel(l)}</LeadName>
                    <LeadSummary>{qualificationSummary(l)}</LeadSummary>
                    <LeadFooter>
                      <ScoreBadge score={l.score} />
                      <LeadTime>{timeAgo(l.updatedAt, at)}</LeadTime>
                    </LeadFooter>
                  </LeadCard>
                </li>
              ))}
              {inStage.length === 0 && <EmptyStage>Empty</EmptyStage>}
            </CardList>
          </StageColumn>
        );
      })}
    </Board>
  );
}
