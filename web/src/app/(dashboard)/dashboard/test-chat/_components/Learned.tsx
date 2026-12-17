import { Fact, FactValue } from "@/components/conversation";
import { ScoreBadge, StageBadge } from "@/components/domain-badges";
import { activeTemplate } from "@/lib/template";
import type { Lead } from "@/lib/types";
import { LearnedFacts, LearnedSection, PanelHead, PanelTitle } from "./SidePanel.styled";

/** What the AI has learned about the test customer so far: saved to the lead as it would be for real. */
export function Learned({ lead }: { lead: Lead }) {
  return (
    <LearnedSection aria-label="What the AI learned">
      <PanelHead>
        <PanelTitle>What the AI learned</PanelTitle>
        <StageBadge stage={lead.stage} />
        <ScoreBadge score={lead.score} />
      </PanelHead>
      <LearnedFacts $gap={6}>
        {activeTemplate.qualificationFields.map((f) => (
          <Fact key={f.key}>
            <dt>{f.label}</dt>
            <FactValue $missing={!lead.qualification[f.key]}>{lead.qualification[f.key] ?? "Not yet"}</FactValue>
          </Fact>
        ))}
        <Fact>
          <dt>Interested in</dt>
          <FactValue $missing={!lead.interests.length}>
            {lead.interests.length ? lead.interests.join(", ") : "Not yet"}
          </FactValue>
        </Fact>
      </LearnedFacts>
    </LearnedSection>
  );
}
