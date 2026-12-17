"use client";

import { Card } from "@/components/ui";
import type { Approval } from "@/lib/types";
import { DecidedList, EmptyCard, PendingList, SectionHeading, Sections } from "./ApprovalQueue.styled";
import { DecidedRow } from "./DecidedRow";
import { PendingCard } from "./PendingCard";

/** Questions only the team can answer, and the ones dealt with recently. */
export function ApprovalQueue({ pending, decided, now }: { pending: Approval[]; decided: Approval[]; now: string }) {
  const at = new Date(now);
  return (
    <Sections>
      <section aria-labelledby="pending-h">
        <SectionHeading id="pending-h">
          Waiting for you <span className="tabular">· {pending.length}</span>
        </SectionHeading>
        {pending.length === 0 ? (
          <EmptyCard>All caught up. No customer is waiting on you.</EmptyCard>
        ) : (
          <PendingList>
            {pending.map((a) => (
              <li key={a.id}>
                <PendingCard approval={a} at={at} />
              </li>
            ))}
          </PendingList>
        )}
      </section>

      {decided.length > 0 && (
        <section aria-labelledby="decided-h">
          <SectionHeading id="decided-h">Recently decided</SectionHeading>
          <Card>
            <DecidedList>
              {decided.map((a) => (
                <li key={a.id}>
                  <DecidedRow approval={a} at={at} />
                </li>
              ))}
            </DecidedList>
          </Card>
        </section>
      )}
    </Sections>
  );
}
