import { AlertTriangle, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { ApiErrorNotice, Card, CardHeader } from "@/components/ui";
import type { ApiError } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import type { Approval } from "@/lib/types";
import { riskTone } from "./overview.utils";
import { CardLink, Item, ItemBody, ItemIcon, ItemList, ItemText } from "./shared.styled";
import { ApprovalMeta, EmptyText, ErrorBox } from "./WaitingApprovals.styled";

/** The card around the approvals waiting for the team. The page puts the loaded list inside. */
export function WaitingApprovalsCard({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardHeader
        title="Approvals waiting"
        description="Customers waiting on an answer from your team"
        action={
          <CardLink href="/dashboard/approvals">
            All approvals <ArrowRight />
          </CardLink>
        }
      />
      {children}
    </Card>
  );
}

/** Shown in the card when the approvals could not be loaded. */
export function WaitingApprovalsError({ error }: { error: ApiError }) {
  return (
    <ErrorBox>
      <ApiErrorNotice error={error} what="the approvals" />
    </ErrorBox>
  );
}

/** Up to five approvals, newest first as the API sends them, or a note that none are waiting. */
export function WaitingApprovalsList({ approvals, now }: { approvals: Approval[]; now: Date }) {
  if (approvals.length === 0) return <EmptyText>Nothing is waiting. All caught up.</EmptyText>;
  return (
    <ItemList>
      {approvals.slice(0, 5).map((a) => (
        <Item key={a.id}>
          <ItemIcon $tone={riskTone(a.risk)} role="img" aria-label={`${a.risk} risk`}>
            <AlertTriangle aria-hidden />
          </ItemIcon>
          <ItemBody>
            <ItemText>{a.summary}</ItemText>
            <ApprovalMeta>
              {a.leadName} · {timeAgo(a.createdAt, now)}
            </ApprovalMeta>
          </ItemBody>
        </Item>
      ))}
    </ItemList>
  );
}
