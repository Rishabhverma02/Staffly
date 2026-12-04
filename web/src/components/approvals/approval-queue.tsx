"use client";

import { AlertTriangle, CalendarClock, Check, CircleCheck, CircleX, IndianRupee, Send, X } from "lucide-react";
import { useState } from "react";
import { AgentBadge } from "@/components/domain-badges";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Approval, ApprovalKind, ApprovalStatus, Lead } from "@/lib/types";

const kindMeta: Record<ApprovalKind, { label: string; Icon: typeof Send }> = {
  discount: { label: "Discount", Icon: IndianRupee },
  refund: { label: "Refund", Icon: IndianRupee },
  booking: { label: "Booking", Icon: CalendarClock },
  outbound_message: { label: "Outbound message", Icon: Send },
};

const riskTone: Record<Approval["risk"], Tone> = { low: "neutral", medium: "warning", high: "critical" };

export function ApprovalQueue({ approvals, leads }: { approvals: Approval[]; leads: Lead[] }) {
  // Local state only for now; this becomes POST /approvals/{id}/decision once the API is running.
  const [statuses, setStatuses] = useState<Record<string, ApprovalStatus>>(
    Object.fromEntries(approvals.map((a) => [a.id, a.status])),
  );
  const decide = (id: string, status: ApprovalStatus) => setStatuses((s) => ({ ...s, [id]: status }));

  const pending = approvals.filter((a) => statuses[a.id] === "pending");
  const decided = approvals.filter((a) => statuses[a.id] !== "pending");

  return (
    <div className="space-y-8">
      <section aria-labelledby="pending-h">
        <h2 id="pending-h" className="mb-3 text-sm font-semibold">
          Waiting for you <span className="tabular font-normal text-muted">· {pending.length}</span>
        </h2>
        {pending.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted">All caught up. Nothing is waiting for approval.</Card>
        ) : (
          <ul className="space-y-3">
            {pending.map((a) => {
              const { label, Icon } = kindMeta[a.kind];
              const lead = leads.find((l) => l.id === a.leadId);
              return (
                <li key={a.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>
                        <Icon className="size-3" aria-hidden /> {label}
                      </Badge>
                      <Badge tone={riskTone[a.risk]}>
                        <AlertTriangle className="size-3" aria-hidden /> {a.risk} risk
                      </Badge>
                      <AgentBadge agent={a.requestedBy} />
                      <span className="ml-auto text-xs text-muted">
                        {lead?.name} · {a.time}
                      </span>
                    </div>
                    <p className="mt-3 font-medium">{a.summary}</p>
                    <p className="mt-1 text-sm text-muted">{a.reason}</p>
                    <div className="mt-3 rounded-lg border border-border bg-bg px-3 py-2 text-sm">
                      <span className="text-xs font-medium text-muted">If approved, Staffly will: </span>
                      {a.proposedAction}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button variant="primary" size="sm" onClick={() => decide(a.id, "approved")}>
                        <Check className="size-3.5" /> Approve
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => decide(a.id, "rejected")}>
                        <X className="size-3.5" /> Reject
                      </Button>
                      <Button variant="ghost" size="sm">
                        Edit before sending
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="decided-h">
        <h2 id="decided-h" className="mb-3 text-sm font-semibold">
          Recently decided
        </h2>
        <Card>
          <ul className="divide-y divide-border">
            {decided.map((a) => {
              const status = statuses[a.id];
              return (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  {status === "approved" ? (
                    <CircleCheck className="size-4 text-good" aria-hidden />
                  ) : (
                    <CircleX className="size-4 text-critical" aria-hidden />
                  )}
                  <span className="flex-1">{a.summary}</span>
                  <Badge tone={status === "approved" ? "good" : "critical"}>
                    {status === "approved" ? "Approved" : "Rejected"}
                  </Badge>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>
    </div>
  );
}
