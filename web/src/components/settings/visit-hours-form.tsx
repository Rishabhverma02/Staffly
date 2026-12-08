"use client";

// When visits can be booked. The AI only offers and books free slots inside these hours.

import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { updateVisitHoursAction, type ActionResult } from "@/lib/actions";
import type { VisitHours } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DAY_NAMES } from "@/lib/visits";

const field =
  "mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus:border-accent";
const labelClass = "block text-xs text-muted";
const SLOT_LENGTHS = [30, 45, 60, 90, 120];

/** How many visits fit in a day with these hours: shown so the owner sees what they're choosing. */
export function slotsPerDay(hours: Pick<VisitHours, "start" | "end" | "slotMinutes">): number {
  const minutes = (clock: string) => {
    const [h, m] = clock.split(":").map(Number);
    return h * 60 + (m || 0);
  };
  return Math.max(0, Math.floor((minutes(hours.end) - minutes(hours.start)) / hours.slotMinutes));
}

export function VisitHoursForm({ hours, booking }: { hours: VisitHours; booking: string }) {
  const [draft, setDraft] = useState(hours);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();
  const changed = JSON.stringify(draft) !== JSON.stringify(hours);
  const perDay = slotsPerDay(draft);
  const set = <K extends keyof VisitHours>(key: K, value: VisitHours[K]) => {
    setResult(null);
    setDraft((d) => ({ ...d, [key]: value }));
  };
  const toggleDay = (day: number) =>
    set("days", draft.days.includes(day) ? draft.days.filter((d) => d !== day) : [...draft.days, day].sort());

  return (
    <form
      aria-label="Visit hours"
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => setResult(await updateVisitHoursAction(draft)));
      }}
    >
      <fieldset>
        <legend className={labelClass}>Days</legend>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {DAY_NAMES.map((name, day) => (
            <button
              key={name}
              type="button"
              aria-pressed={draft.days.includes(day)}
              onClick={() => toggleDay(day)}
              className={cn(
                "h-8 w-12 rounded-lg border text-xs font-medium",
                draft.days.includes(day) ? "border-accent bg-accent-soft text-accent" : "border-border text-muted",
              )}
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className={labelClass} htmlFor={`${id}-start`}>
          From
          <input id={`${id}-start`} type="time" value={draft.start} onChange={(e) => set("start", e.target.value)} className={field} />
        </label>
        <label className={labelClass} htmlFor={`${id}-end`}>
          Until
          <input id={`${id}-end`} type="time" value={draft.end} onChange={(e) => set("end", e.target.value)} className={field} />
        </label>
        <div>
          <label className={labelClass} htmlFor={`${id}-length`}>
            Each {booking}
          </label>
          <select
            id={`${id}-length`}
            value={draft.slotMinutes}
            onChange={(e) => set("slotMinutes", Number(e.target.value))}
            className={field}
          >
            {SLOT_LENGTHS.map((m) => (
              <option key={m} value={m}>
                {m < 60 ? `${m} min` : `${m / 60} hour${m > 60 ? "s" : ""}`}
              </option>
            ))}
          </select>
        </div>
        <label className={labelClass} htmlFor={`${id}-per-slot`}>
          At the same time
          <input
            id={`${id}-per-slot`}
            type="number"
            min={1}
            max={20}
            value={draft.visitsPerSlot}
            onChange={(e) => set("visitsPerSlot", Number(e.target.value))}
            className={field}
          />
        </label>
        <label className={labelClass} htmlFor={`${id}-notice`}>
          Book at least (hours ahead)
          <input
            id={`${id}-notice`}
            type="number"
            min={0}
            max={72}
            value={draft.noticeHours}
            onChange={(e) => set("noticeHours", Number(e.target.value))}
            className={field}
          />
        </label>
        <label className={labelClass} htmlFor={`${id}-ahead`}>
          Book up to (days ahead)
          <input
            id={`${id}-ahead`}
            type="number"
            min={1}
            max={60}
            value={draft.daysAhead}
            onChange={(e) => set("daysAhead", Number(e.target.value))}
            className={field}
          />
        </label>
      </div>
      <p className="text-xs text-muted">
        {perDay
          ? `${perDay} ${booking} slot${perDay === 1 ? "" : "s"} a day, ${draft.visitsPerSlot} at a time.`
          : "The day is shorter than one slot: change the times."}{" "}
        Customers asking for another time are handed to a person.
      </p>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="sm" disabled={!changed || pending || !perDay || !draft.days.length}>
          {pending ? "Saving…" : "Save visit hours"}
        </Button>
        {result &&
          (result.ok ? (
            <p role="status" className="text-xs text-muted">
              Saved. The AI offers these times from the next message.
            </p>
          ) : (
            <p role="alert" className="text-xs text-critical-text">
              {result.error}
            </p>
          ))}
      </div>
    </form>
  );
}
