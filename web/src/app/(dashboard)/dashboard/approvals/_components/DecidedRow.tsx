"use client";

import { CircleCheck } from "lucide-react";
import { Badge } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import type { Approval } from "@/lib/types";
import { chatHref, decisionMeta } from "./approvals.utils";
import { Exchange, LeadLink, Replaced, Row, RowMain, SentLabel, Summary, When } from "./DecidedRow.styled";

/** A question the team dealt with: how, when, and what was said. */
export function DecidedRow({ approval: a, at }: { approval: Approval; at: Date }) {
  const decision = decisionMeta[a.decision ?? "answered"];
  return (
    <Row>
      <RowMain>
        <CircleCheck aria-hidden />
        <Summary>
          {a.summary} · <LeadLink href={chatHref(a)}>{a.leadName}</LeadLink>
        </Summary>
        <Badge tone={decision.tone}>{decision.label}</Badge>
        <When>{a.decidedAt ? timeAgo(a.decidedAt, at) : ""}</When>
      </RowMain>
      {a.decision === "answered" && (
        <Exchange>
          {a.question && (
            <>
              <dt>They asked</dt>
              <dd>{a.question}</dd>
            </>
          )}
          <SentLabel>Your team answered</SentLabel>
          <dd>{a.finalText}</dd>
        </Exchange>
      )}
      {a.decision === "edited" && (
        <Exchange>
          <dt>The AI wrote</dt>
          <Replaced>{a.draft}</Replaced>
          <SentLabel>Sent instead</SentLabel>
          <dd>{a.finalText}</dd>
        </Exchange>
      )}
    </Row>
  );
}
