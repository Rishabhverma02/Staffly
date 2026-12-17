"use client";

import { useId, useState, useTransition } from "react";
import { Button, ErrorText } from "@/components/ui";
import { rescheduleVisitAction, type ActionResult } from "@/lib/actions";
import type { Booking } from "@/lib/types";
import { useFreeSlots } from "./useFreeSlots";
import { NotifyLabel, RescheduleForm, SlotLabel, SlotSelect } from "./VisitRow.styled";

/** Pick another free time for a visit, and whether the AI tells the customer. */
export function Reschedule({ visit, onDone }: { visit: Booking; onDone: (outcome: ActionResult) => void }) {
  const { slots, error } = useFreeSlots();
  const [slot, setSlot] = useState("");
  const [notify, setNotify] = useState(true);
  const [pending, startTransition] = useTransition();
  const id = useId();

  return (
    <RescheduleForm
      aria-label="Choose a new time"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => onDone(await rescheduleVisitAction(visit.id, slot, notify)));
      }}
    >
      <div>
        {/* The select sits beside its label, not in it, so its name is just "New time". */}
        <SlotLabel htmlFor={`${id}-slot`}>New time</SlotLabel>
        <SlotSelect id={`${id}-slot`} value={slot} onChange={(e) => setSlot(e.target.value)} required disabled={!slots}>
          <option value="">{slots ? "Choose a free time" : "Loading free times…"}</option>
          {slots?.map((s) => (
            <option key={s.slot} value={s.slot}>
              {s.label}
            </option>
          ))}
        </SlotSelect>
      </div>
      <NotifyLabel>
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
        AI tells the customer
      </NotifyLabel>
      <Button type="submit" variant="primary" size="sm" disabled={!slot || pending}>
        {pending ? "Moving…" : "Move visit"}
      </Button>
      {error && <ErrorText $small>{error}</ErrorText>}
    </RescheduleForm>
  );
}
