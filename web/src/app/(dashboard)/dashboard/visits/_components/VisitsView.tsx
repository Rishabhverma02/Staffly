"use client";

// The business's visits, grouped by day. The AI books them in chats; the team can move a visit to
// another free time, cancel it, or mark it done or a no-show. When a visit is moved or cancelled, the
// AI can write to the customer about it.

import { Card } from "@/components/ui";
import type { Booking } from "@/lib/types";
import { byDay, visitDay } from "@/lib/visits";
import { VisitRow } from "./VisitRow";
import { DayHeading, Days, EmptyCard, VisitList } from "./VisitsView.styled";

export function VisitsView({
  visits,
  now,
  past = false,
  booking = "site visit",
}: {
  visits: Booking[];
  now: string;
  past?: boolean;
  booking?: string;
}) {
  if (!visits.length) {
    return (
      <EmptyCard>
        {past
          ? `No past ${booking}s yet.`
          : `No ${booking}s booked yet. When a customer agrees to a time in a chat, the AI books it and it shows here.`}
      </EmptyCard>
    );
  }
  const at = new Date(now);
  return (
    <Days>
      {byDay(visits).map(({ day, visits: dayVisits }) => (
        <section key={day} aria-label={visitDay(day, at)}>
          <DayHeading>{visitDay(day, at)}</DayHeading>
          <Card>
            <VisitList>
              {dayVisits.map((visit) => (
                <VisitRow key={visit.id} visit={visit} now={now} />
              ))}
            </VisitList>
          </Card>
        </section>
      ))}
    </Days>
  );
}
