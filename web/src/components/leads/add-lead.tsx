"use client";

import { Plus, X } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createLeadAction, type ActionResult } from "@/lib/actions";
import { activeTemplate } from "@/lib/template";

const field =
  "mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-accent";
const labelClass = "block text-xs text-muted";

/** "Add lead" button that opens an inline form. Typed values stay put if the API rejects them. */
export function AddLead() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const outcome = await createLeadAction(null, data);
      setResult(outcome);
      if (outcome.ok) {
        form.reset();
        setOpen(false);
      }
    });
  }

  return (
    <div className="relative">
      <Button
        size="sm"
        variant="primary"
        aria-expanded={open}
        aria-controls={open ? `${id}-panel` : undefined}
        onClick={() => {
          setResult(null);
          setOpen((o) => !o);
        }}
      >
        <Plus className="size-3.5" /> Add lead
      </Button>
      {open && (
        <Card
          id={`${id}-panel`}
          className="absolute top-full right-0 z-20 mt-2 w-[min(28rem,calc(100vw-2rem))] p-4 shadow-lg"
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        >
          <AddLeadForm id={id} pending={pending} result={result} onSubmit={onSubmit} onClose={() => setOpen(false)} />
        </Card>
      )}
    </div>
  );
}

function AddLeadForm({
  id,
  pending,
  result,
  onSubmit,
  onClose,
}: {
  id: string;
  pending: boolean;
  result: ActionResult | null;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}) {
  return (
    <form onSubmit={onSubmit} aria-labelledby={`${id}-title`} className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id={`${id}-title`} className="text-sm font-semibold">
          Add a lead
        </h2>
        <Button type="button" size="sm" variant="ghost" aria-label="Close" onClick={onClose}>
          <X className="size-3.5" />
        </Button>
      </div>
      {/* Labels point at their fields (htmlFor), so each field's accessible name is exactly its label. */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-name`} className={labelClass}>
            Name
          </label>
          <input id={`${id}-name`} name="name" autoFocus maxLength={200} className={field} />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={labelClass}>
            Phone
          </label>
          <input id={`${id}-phone`} name="phone" type="tel" placeholder="98765 43210" className={field} />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={labelClass}>
            Email
          </label>
          <input id={`${id}-email`} name="email" type="email" className={field} />
        </div>
        <div>
          <label htmlFor={`${id}-source`} className={labelClass}>
            Source
          </label>
          <select id={`${id}-source`} name="source" required defaultValue="" className={field}>
            <option value="" disabled>
              Choose…
            </option>
            {activeTemplate.leadSources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-score`} className={labelClass}>
            Score
          </label>
          <select id={`${id}-score`} name="score" defaultValue="cold" className={field}>
            <option value="hot">Hot</option>
            <option value="warm">Warm</option>
            <option value="cold">Cold</option>
          </select>
        </div>
      </div>
      <p className="text-xs text-muted">A phone number or an email is needed so Staffly can reply.</p>
      {result && !result.ok && (
        <p role="alert" className="text-sm text-critical-text">
          {result.error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {pending ? "Adding…" : "Add lead"}
        </Button>
      </div>
    </form>
  );
}
