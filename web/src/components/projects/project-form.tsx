"use client";

// Adding or changing a project. Prices are typed in lakh, as owners quote them.

import { Plus, X } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveProjectAction } from "@/lib/actions";
import {
  PROJECT_STATUSES,
  emptyConfiguration,
  type ConfigurationDraft,
  type ProjectDraft,
} from "@/lib/projects";
import type { ProjectStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const field =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-accent";
const labelClass = "block text-xs text-muted";

export function ProjectForm({
  projectId,
  initial,
  onDone,
}: {
  projectId: string | null; // null: a new project
  initial: ProjectDraft;
  onDone: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();

  const set = <K extends keyof ProjectDraft>(key: K, value: ProjectDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const setRow = (index: number, key: keyof ConfigurationDraft, value: string) =>
    set(
      "configurations",
      draft.configurations.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    );

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const outcome = await saveProjectAction(projectId, draft);
      if (outcome.ok) onDone();
      else setError(outcome.error);
    });
  }

  return (
    <form onSubmit={onSubmit} aria-label={projectId ? `Edit ${initial.name}` : "Add a project"} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass} htmlFor={`${id}-name`}>
          Project name
          <input
            id={`${id}-name`}
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
            required
            maxLength={200}
            placeholder="Green Meadows"
            className={cn(field, "h-9")}
          />
        </label>
        <label className={labelClass} htmlFor={`${id}-city`}>
          City
          <input
            id={`${id}-city`}
            value={draft.city}
            onChange={(e) => set("city", e.target.value)}
            required
            maxLength={100}
            placeholder="Pune"
            className={cn(field, "h-9")}
          />
        </label>
        <label className={labelClass} htmlFor={`${id}-locality`}>
          Area
          <input
            id={`${id}-locality`}
            value={draft.locality}
            onChange={(e) => set("locality", e.target.value)}
            maxLength={200}
            placeholder="Baner"
            className={cn(field, "h-9")}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelClass} htmlFor={`${id}-status`}>
            Status
            <select
              id={`${id}-status`}
              value={draft.status}
              onChange={(e) => set("status", e.target.value as ProjectStatus)}
              className={cn(field, "h-9")}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass} htmlFor={`${id}-possession`}>
            Possession
            <input
              id={`${id}-possession`}
              value={draft.possession}
              onChange={(e) => set("possession", e.target.value)}
              maxLength={200}
              placeholder="Dec 2027"
              className={cn(field, "h-9")}
            />
          </label>
        </div>
      </div>

      <fieldset>
        <legend className="text-xs font-medium">Configurations and prices</legend>
        <p className="text-xs text-muted">Prices in lakh: 45, or 1.2 Cr. Leave a price empty if it&apos;s on request.</p>
        <div className="mt-2 space-y-2">
          {draft.configurations.map((row, i) => (
            <div key={i} role="group" aria-label={`Configuration ${i + 1}`} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] items-end gap-2">
              <label className={labelClass}>
                Type
                <input
                  value={row.label}
                  onChange={(e) => setRow(i, "label", e.target.value)}
                  maxLength={50}
                  placeholder="2 BHK"
                  className={cn(field, "h-9")}
                />
              </label>
              <label className={labelClass}>
                Carpet sq ft
                <input
                  value={row.carpetSqft}
                  onChange={(e) => setRow(i, "carpetSqft", e.target.value)}
                  inputMode="numeric"
                  placeholder="650"
                  className={cn(field, "h-9")}
                />
              </label>
              <label className={labelClass}>
                From (lakh)
                <input
                  value={row.priceMinLakh}
                  onChange={(e) => setRow(i, "priceMinLakh", e.target.value)}
                  inputMode="decimal"
                  placeholder="45"
                  className={cn(field, "h-9")}
                />
              </label>
              <label className={labelClass}>
                To (lakh)
                <input
                  value={row.priceMaxLakh}
                  onChange={(e) => setRow(i, "priceMaxLakh", e.target.value)}
                  inputMode="decimal"
                  placeholder="52"
                  className={cn(field, "h-9")}
                />
              </label>
              <Button
                type="button"
                variant="ghost"
                size="md"
                aria-label={`Remove configuration ${i + 1}`}
                onClick={() =>
                  set(
                    "configurations",
                    draft.configurations.length > 1
                      ? draft.configurations.filter((_, j) => j !== i)
                      : [emptyConfiguration()],
                  )
                }
              >
                <X className="size-3.5" aria-hidden />
              </Button>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-2"
          onClick={() => set("configurations", [...draft.configurations, emptyConfiguration()])}
        >
          <Plus className="size-3.5" aria-hidden /> Add a configuration
        </Button>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass} htmlFor={`${id}-highlights`}>
          Why buyers like it (one per line)
          <textarea
            id={`${id}-highlights`}
            value={draft.highlights}
            onChange={(e) => set("highlights", e.target.value)}
            rows={4}
            placeholder={"5 min from Hinjewadi IT park\nClubhouse and pool\nRERA registered"}
            className={cn(field, "py-2")}
          />
        </label>
        <label className={labelClass} htmlFor={`${id}-investment`}>
          For investors (one per line)
          <textarea
            id={`${id}-investment`}
            value={draft.investmentPoints}
            onChange={(e) => set("investmentPoints", e.target.value)}
            rows={4}
            placeholder={"Rent around ₹22,000 a month\nMetro line opening 2027"}
            className={cn(field, "py-2")}
          />
        </label>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Saving…" : projectId ? "Save" : "Add project"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        {error && (
          <p role="alert" className="text-xs text-critical-text">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
