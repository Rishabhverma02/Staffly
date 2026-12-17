"use client";

import { AlertTriangle, FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import type { Approval } from "@/lib/types";
import { chatHref, kindMeta, riskTone } from "../approvals.utils";
import { ChatLink, Head, Who } from "./PendingCard.styled";

/** The kind of question, its risk, and who asked when. */
export function ApprovalHeader({ approval: a, at }: { approval: Approval; at: Date }) {
  const { label, Icon } = kindMeta[a.kind];
  return (
    <Head>
      <Badge>
        <Icon aria-hidden /> {label}
      </Badge>
      {a.risk !== "low" && (
        <Badge tone={riskTone[a.risk]}>
          <AlertTriangle aria-hidden /> {a.risk} risk
        </Badge>
      )}
      {a.isTest && (
        <Badge>
          <FlaskConical aria-hidden /> Test chat
        </Badge>
      )}
      <Who>
        <ChatLink href={chatHref(a)}>{a.leadName}</ChatLink> · {timeAgo(a.createdAt, at)}
      </Who>
    </Head>
  );
}
