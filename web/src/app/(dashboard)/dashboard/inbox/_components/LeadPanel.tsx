import { UserRound } from "lucide-react";
import { Fact, Facts, FactValue, PanelHeading, SidePanel } from "@/components/conversation";
import { ScoreBadge, StageBadge } from "@/components/domain-badges";
import { formatDuration, formatPhone, leadLabel, timeAgo } from "@/lib/format";
import { activeTemplate } from "@/lib/template";
import type { Lead } from "@/lib/types";
import { Avatar, Badges, Contact, Identity, IdentityText, Name } from "./LeadPanel.styled";

/** Who the customer is and what the AI has learned about them. Shown on wide screens. */
export function LeadPanel({ lead, now }: { lead: Lead; now: Date }) {
  const known = new Set(activeTemplate.qualificationFields.map((f) => f.key));
  const extra = Object.entries(lead.qualification).filter(([key]) => !known.has(key));

  return (
    <SidePanel aria-label="Lead details">
      <Identity>
        <Avatar>
          <UserRound />
        </Avatar>
        <IdentityText>
          <Name>{leadLabel(lead)}</Name>
          {lead.phone && <Contact>{formatPhone(lead.phone)}</Contact>}
          {lead.email && <Contact>{lead.email}</Contact>}
        </IdentityText>
      </Identity>
      <Badges>
        <StageBadge stage={lead.stage} />
        <ScoreBadge score={lead.score} />
      </Badges>

      <PanelHeading>Qualification</PanelHeading>
      <Facts $gap={8}>
        {activeTemplate.qualificationFields.map((f) => (
          <Fact key={f.key}>
            <dt>{f.label}</dt>
            <FactValue $missing={!lead.qualification[f.key]}>{lead.qualification[f.key] ?? "Not asked yet"}</FactValue>
          </Fact>
        ))}
        {extra.map(([key, value]) => (
          <Fact key={key}>
            <dt>{key}</dt>
            <FactValue>{value}</FactValue>
          </Fact>
        ))}
        <Fact>
          <dt>Interested in</dt>
          <FactValue $missing={!lead.interests.length}>
            {lead.interests.length ? lead.interests.join(", ") : "No project yet"}
          </FactValue>
        </Fact>
      </Facts>

      <PanelHeading>Details</PanelHeading>
      <Facts $gap={8}>
        <Fact>
          <dt>Source</dt>
          <FactValue>{lead.source}</FactValue>
        </Fact>
        <Fact>
          <dt>First reply</dt>
          <FactValue className="tabular">{formatDuration(lead.firstReplySeconds)}</FactValue>
        </Fact>
        <Fact>
          <dt>Lead since</dt>
          <FactValue>{timeAgo(lead.createdAt, now)}</FactValue>
        </Fact>
      </Facts>
    </SidePanel>
  );
}
