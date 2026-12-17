"use client";

// When visits can be booked. The AI only offers and books free slots inside these hours.

import { useId, type ChangeEvent } from "react";
import { Button, FieldLabel, FormInput, FormSelect } from "@/components/ui";
import type { VisitHours } from "@/lib/types";
import { DAY_NAMES } from "@/lib/visits";
import { slotLengthLabel } from "../settings.utils";
import { FormStack, SaveRow, Small } from "../shared.styled";
import { useVisitHoursForm } from "./useVisitHoursForm";
import { DayButton, Days, DaysFieldset, Fields } from "./VisitHoursForm.styled";

const SLOT_LENGTHS = [30, 45, 60, 90, 120];

export function VisitHoursForm({ hours, booking }: { hours: VisitHours; booking: string }) {
  const { draft, set, toggleDay, perDay, submit, pending, canSave, result } = useVisitHoursForm(hours);
  const id = useId();
  const number = (key: "visitsPerSlot" | "noticeHours" | "daysAhead") => ({
    type: "number",
    value: draft[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => set(key, Number(e.target.value)),
  });

  return (
    <FormStack aria-label="Visit hours" onSubmit={submit}>
      <DaysFieldset>
        <legend>Days</legend>
        <Days>
          {DAY_NAMES.map((name, day) => (
            <DayButton key={name} type="button" aria-pressed={draft.days.includes(day)} onClick={() => toggleDay(day)}>
              {name}
            </DayButton>
          ))}
        </Days>
      </DaysFieldset>
      <Fields>
        <FieldLabel htmlFor={`${id}-start`}>
          From
          <FormInput id={`${id}-start`} type="time" value={draft.start} onChange={(e) => set("start", e.target.value)} />
        </FieldLabel>
        <FieldLabel htmlFor={`${id}-end`}>
          Until
          <FormInput id={`${id}-end`} type="time" value={draft.end} onChange={(e) => set("end", e.target.value)} />
        </FieldLabel>
        <div>
          <FieldLabel htmlFor={`${id}-length`}>Each {booking}</FieldLabel>
          <FormSelect
            id={`${id}-length`}
            value={draft.slotMinutes}
            onChange={(e) => set("slotMinutes", Number(e.target.value))}
          >
            {SLOT_LENGTHS.map((m) => (
              <option key={m} value={m}>
                {slotLengthLabel(m)}
              </option>
            ))}
          </FormSelect>
        </div>
        <FieldLabel htmlFor={`${id}-per-slot`}>
          At the same time
          <FormInput id={`${id}-per-slot`} min={1} max={20} {...number("visitsPerSlot")} />
        </FieldLabel>
        <FieldLabel htmlFor={`${id}-notice`}>
          Book at least (hours ahead)
          <FormInput id={`${id}-notice`} min={0} max={72} {...number("noticeHours")} />
        </FieldLabel>
        <FieldLabel htmlFor={`${id}-ahead`}>
          Book up to (days ahead)
          <FormInput id={`${id}-ahead`} min={1} max={60} {...number("daysAhead")} />
        </FieldLabel>
      </Fields>
      <Small>
        {perDay
          ? `${perDay} ${booking} slot${perDay === 1 ? "" : "s"} a day, ${draft.visitsPerSlot} at a time.`
          : "The day is shorter than one slot: change the times."}{" "}
        Customers asking for another time are handed to a person.
      </Small>
      <SaveRow>
        <Button type="submit" variant="primary" size="sm" disabled={!canSave}>
          {pending ? "Saving…" : "Save visit hours"}
        </Button>
        {result &&
          (result.ok ? (
            <Small role="status">Saved. The AI offers these times from the next message.</Small>
          ) : (
            <Small role="alert" $tone="critical">
              {result.error}
            </Small>
          ))}
      </SaveRow>
    </FormStack>
  );
}
