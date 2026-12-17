"use client";

import { CalendarClock, Check, MessageSquareText, UserX, X } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { formatPhone } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { VISIT_STATUS, visitTime } from "@/lib/visits";
import { Reschedule } from "./Reschedule";
import { useVisitRow } from "./useVisitRow";
import { Actions, ChatLink, Details, Meta, Row, RowError, RowMain, Time, Who } from "./VisitRow.styled";

/** One visit: when, who, its status, and what the team can do with it. */
export function VisitRow({ visit, now }: { visit: Booking; now: string }) {
  const row = useVisitRow(visit, now);
  const status = VISIT_STATUS[visit.status];
  const who = visit.leadName ?? "the customer";

  return (
    <Row aria-label={`${visitTime(visit.startsAt)} ${visit.leadName ?? "Customer"}`}>
      <RowMain>
        <Time className="tabular">{visitTime(visit.startsAt)}</Time>
        <Details>
          <Who $cancelled={visit.status === "cancelled"}>
            {visit.leadName ?? "Customer"}
            {visit.projectName && <span> · {visit.projectName}</span>}
          </Who>
          <Meta>
            {visit.leadPhone ? formatPhone(visit.leadPhone) : "No phone"} · booked by{" "}
            {visit.bookedBy === "ai" ? "the AI" : "the team"}
            {visit.note && ` · ${visit.note}`}
          </Meta>
        </Details>
        <Badge tone={status.tone}>{status.label}</Badge>
        <Actions>
          {visit.conversationId && (
            <ChatLink href={`/dashboard/inbox?c=${visit.conversationId}`} aria-label={`Open the chat with ${who}`}>
              <MessageSquareText aria-hidden />
            </ChatLink>
          )}
          {row.canMove && (
            <Button size="sm" disabled={row.pending} onClick={row.toggleReschedule}>
              <CalendarClock aria-hidden /> Reschedule
            </Button>
          )}
          {row.canClose && (
            <>
              <Button size="sm" disabled={row.pending} onClick={row.markDone}>
                <Check aria-hidden /> Done
              </Button>
              <Button size="sm" disabled={row.pending} onClick={row.markNoShow}>
                <UserX aria-hidden /> No-show
              </Button>
            </>
          )}
          {row.canMove && (
            <Button
              variant="ghost"
              size="sm"
              disabled={row.pending}
              aria-label={`Cancel the visit with ${who}`}
              onClick={row.cancel}
            >
              <X aria-hidden />
            </Button>
          )}
        </Actions>
      </RowMain>
      {row.rescheduling && <Reschedule visit={visit} onDone={row.rescheduled} />}
      {row.error && <RowError $small>{row.error}</RowError>}
    </Row>
  );
}
