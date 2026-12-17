"use client";

import { ScoreBadge } from "@/components/domain-badges";
import { DataTable, Td, Th } from "@/components/ui";
import { formatDuration, formatPhone, leadLabel, timeAgo } from "@/lib/format";
import type { Lead } from "@/lib/types";
import { qualificationSummary } from "./leads.utils";
import { LeadContact, LeadName, SummaryCell, TableCard } from "./LeadsTable.styled";
import { StageSelect } from "./StageSelect";

/** Every lead in one table, with the stage editable in place. */
export function LeadsTable({ leads, at }: { leads: Lead[]; at: Date }) {
  return (
    <TableCard>
      <DataTable>
        <thead>
          <tr>
            <th>Lead</th>
            <th>Stage</th>
            <th>Score</th>
            <th>Source</th>
            <th>Looking for</th>
            <Th $align="right">First reply</Th>
            <th>Last activity</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((l) => (
            <tr key={l.id}>
              <td>
                <LeadName>{leadLabel(l)}</LeadName>
                <LeadContact>{l.name ? formatPhone(l.phone) || l.email : l.email}</LeadContact>
              </td>
              <td>
                <StageSelect leadId={l.id} stage={l.stage} leadName={leadLabel(l)} />
              </td>
              <td>
                <ScoreBadge score={l.score} />
              </td>
              <Td $muted>{l.source}</Td>
              <SummaryCell>{qualificationSummary(l)}</SummaryCell>
              <Td $align="right" className="tabular">
                {formatDuration(l.firstReplySeconds)}
              </Td>
              <Td $muted>{timeAgo(l.updatedAt, at)}</Td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </TableCard>
  );
}
