"use client";

// The business's visits, grouped by day. The AI books them in chats; the team can move a visit to
// another free time, cancel it, or mark it done or a no-show. When a visit is moved or cancelled, the
// AI can write to the customer about it.

import { CalendarClock, Check, MessageSquareText, UserX, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  loadAvailabilityAction,
  rescheduleVisitAction,
  setVisitStatusAction,
  type ActionResult,
} from "@/lib/actions";
import { formatPhone } from "@/lib/format";
import type { Booking, FreeSlot } from "@/lib/types";
import { cn } from "@/lib/utils";
import { VISIT_STATUS, byDay, visitDay, visitTime } from "@/lib/visits";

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
      <Card className="p-8 text-center text-sm text-muted">
        {past
          ? `No past ${booking}s yet.`
          : `No ${booking}s booked yet. When a customer agrees to a time in a chat, the AI books it and it shows here.`}
      </Card>
    );
  }
  return (
    <div className="space-y-4">
      {byDay(visits).map(({ day, visits: dayVisits }) => (
        <section key={day} aria-label={visitDay(day, new Date(now))}>
          <h2 className="mb-2 text-xs font-medium text-muted">{visitDay(day, new Date(now))}</h2>
          <Card>
            <ul className="divide-y divide-border">
              {dayVisits.map((visit) => (
                <VisitRow key={visit.id} visit={visit} now={now} />
              ))}
            </ul>
          </Card>
        </section>
      ))}
    </div>
  );
}

function VisitRow({ visit, now }: { visit: Booking; now: string }) {
  const [rescheduling, setRescheduling] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const status = VISIT_STATUS[visit.status];
  const started = new Date(visit.startsAt) <= new Date(now);
  const open = visit.status === "confirmed";

  function act(action: () => Promise<ActionResult>) {
    startTransition(async () => setResult(await action()));
  }

  return (
    <li aria-label={`${visitTime(visit.startsAt)} ${visit.leadName ?? "Customer"}`} className="px-5 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="w-20 tabular text-sm font-medium">{visitTime(visit.startsAt)}</span>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-sm", visit.status === "cancelled" && "text-muted line-through")}>
            {visit.leadName ?? "Customer"}
            {visit.projectName && <span className="text-muted"> · {visit.projectName}</span>}
          </p>
          <p className="text-xs text-muted">
            {visit.leadPhone ? formatPhone(visit.leadPhone) : "No phone"} · booked by{" "}
            {visit.bookedBy === "ai" ? "the AI" : "the team"}
            {visit.note && ` · ${visit.note}`}
          </p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
        <div className="flex flex-wrap items-center gap-1">
          {visit.conversationId && (
            <Link
              href={`/dashboard/inbox?c=${visit.conversationId}`}
              aria-label={`Open the chat with ${visit.leadName ?? "the customer"}`}
              className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-subtle"
            >
              <MessageSquareText className="size-3.5" aria-hidden />
            </Link>
          )}
          {open && !started && (
            <Button size="sm" disabled={pending} onClick={() => setRescheduling((r) => !r)}>
              <CalendarClock className="size-3.5" aria-hidden /> Reschedule
            </Button>
          )}
          {open && started && (
            <>
              <Button size="sm" disabled={pending} onClick={() => act(() => setVisitStatusAction(visit.id, "done"))}>
                <Check className="size-3.5" aria-hidden /> Done
              </Button>
              <Button size="sm" disabled={pending} onClick={() => act(() => setVisitStatusAction(visit.id, "no_show"))}>
                <UserX className="size-3.5" aria-hidden /> No-show
              </Button>
            </>
          )}
          {open && !started && (
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              aria-label={`Cancel the visit with ${visit.leadName ?? "the customer"}`}
              onClick={() => {
                if (window.confirm("Cancel this visit? The AI will tell the customer.")) {
                  act(() => setVisitStatusAction(visit.id, "cancelled", true));
                }
              }}
            >
              <X className="size-3.5" aria-hidden />
            </Button>
          )}
        </div>
      </div>
      {rescheduling && (
        <Reschedule
          visit={visit}
          onDone={(outcome) => {
            setResult(outcome);
            if (outcome.ok) setRescheduling(false);
          }}
        />
      )}
      {result && !result.ok && (
        <p role="alert" className="mt-2 text-xs text-critical-text">
          {result.error}
        </p>
      )}
    </li>
  );
}

function Reschedule({ visit, onDone }: { visit: Booking; onDone: (outcome: ActionResult) => void }) {
  const [slots, setSlots] = useState<FreeSlot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slot, setSlot] = useState("");
  const [notify, setNotify] = useState(true);
  const [pending, startTransition] = useTransition();
  const id = useId();

  useEffect(() => {
    let current = true; // ignore the answer if the form was closed meanwhile
    loadAvailabilityAction().then((outcome) => {
      if (!current) return;
      if (outcome.ok) setSlots(outcome.availability.slots);
      else setError(outcome.error);
    });
    return () => {
      current = false;
    };
  }, []);

  return (
    <form
      aria-label="Choose a new time"
      className="mt-3 flex flex-wrap items-end gap-3 rounded-lg bg-subtle p-3"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => onDone(await rescheduleVisitAction(visit.id, slot, notify)));
      }}
    >
      <div>
        {/* The select sits beside its label, not in it, so its name is just "New time". */}
        <label className="text-xs text-muted" htmlFor={`${id}-slot`}>
          New time
        </label>
        <select
          id={`${id}-slot`}
          value={slot}
          onChange={(e) => setSlot(e.target.value)}
          required
          disabled={!slots}
          className="mt-1 block h-9 rounded-lg border border-border bg-surface px-3 text-sm"
        >
          <option value="">{slots ? "Choose a free time" : "Loading free times…"}</option>
          {slots?.map((s) => (
            <option key={s.slot} value={s.slot}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <label className="inline-flex h-9 items-center gap-1.5 text-xs">
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
        AI tells the customer
      </label>
      <Button type="submit" variant="primary" size="sm" disabled={!slot || pending}>
        {pending ? "Moving…" : "Move visit"}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-critical-text">
          {error}
        </p>
      )}
    </form>
  );
}
