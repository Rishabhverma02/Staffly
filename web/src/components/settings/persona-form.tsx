"use client";

// How the AI assistant presents itself: name, gender, tone and emojis. Saved per business; the next AI
// reply already uses it.

import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { updatePersonaAction, type ActionResult } from "@/lib/actions";
import type { Persona } from "@/lib/types";

const field =
  "mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-accent";
const labelClass = "block text-xs text-muted";

/** What a customer would read, so the owner can hear the voice they're choosing. */
export function samplePhrase(
  { name, gender, tone, emojis }: Persona,
  business: string,
): string {
  const woman = gender === "female";
  const hello =
    tone === "friendly" ? `Hi! Main ${name}` : `Namaste, main ${name}`;
  const end = emojis && tone === "friendly" ? " 🙂" : ".";
  return `${hello}, ${business} se. Main details check ${woman ? "karti" : "karta"} hoon aur aapko ${woman ? "batati" : "batata"} hoon${end}`;
}

export function PersonaForm({
  persona,
  business,
}: {
  persona: Persona;
  business: string;
}) {
  const [draft, setDraft] = useState(persona);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();
  const changed = JSON.stringify(draft) !== JSON.stringify(persona);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () =>
      setResult(await updatePersonaAction(null, data)),
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" aria-label="AI assistant">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass} htmlFor={`${id}-name`}>
          Name customers see
          <input
            id={`${id}-name`}
            name="name"
            required
            maxLength={40}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className={field}
          />
        </label>
        <label className={labelClass} htmlFor={`${id}-gender`}>
          Speaks as
          <select
            id={`${id}-gender`}
            name="gender"
            value={draft.gender}
            onChange={(e) =>
              setDraft({
                ...draft,
                gender: e.target.value as Persona["gender"],
              })
            }
            className={field}
          >
            <option value="female">A woman (“main check karti hoon”)</option>
            <option value="male">A man (“main check karta hoon”)</option>
          </select>
        </label>
        <label className={labelClass} htmlFor={`${id}-tone`}>
          Tone
          <select
            id={`${id}-tone`}
            name="tone"
            value={draft.tone}
            onChange={(e) =>
              setDraft({ ...draft, tone: e.target.value as Persona["tone"] })
            }
            className={field}
          >
            <option value="friendly">Friendly and easy-going</option>
            <option value="professional">Professional and crisp</option>
          </select>
        </label>
        <label
          className="flex items-center gap-2 self-end pb-2 text-sm"
          htmlFor={`${id}-emojis`}
        >
          <input
            id={`${id}-emojis`}
            name="emojis"
            type="checkbox"
            checked={draft.emojis}
            onChange={(e) => setDraft({ ...draft, emojis: e.target.checked })}
            className="size-4 accent-[var(--accent)]"
          />
          Occasional emoji when the customer is casual
        </label>
      </div>

      <p className="rounded-lg bg-subtle px-3 py-2 text-sm">
        <span className="text-xs text-muted">Sounds like: </span>
        {samplePhrase(draft, business)}
      </p>

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={pending || !changed || !draft.name.trim()}
        >
          {pending ? "Saving…" : "Save"}
        </Button>
        <p role="status" className="text-xs text-muted">
          {result?.ok && !changed ? "Saved. The next AI reply uses it." : ""}
        </p>
        {result && !result.ok && (
          <p role="alert" className="text-xs text-critical-text">
            {result.error}
          </p>
        )}
      </div>
      <p className="text-xs text-muted">
        The assistant writes like a person, and never claims to be human if a
        customer sincerely asks.
      </p>
    </form>
  );
}
