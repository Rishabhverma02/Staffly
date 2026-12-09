"use client";

// Which AI replies wait in Approvals before they reach the customer. Saved per business.

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setReplyReviewAction, type ActionResult } from "@/lib/actions";
import type { ReplyReview } from "@/lib/types";

export const reviewModes: { value: ReplyReview; label: string; hint: string }[] = [
  {
    value: "sensitive",
    label: "Sensitive replies only (recommended)",
    hint: "Discount requests, prices or promises that aren't in your documents, and complaints wait for you. Everything else is sent straight away.",
  },
  {
    value: "all",
    label: "Every reply",
    hint: "You check every reply before it's sent. Good for the first weeks: you see how the AI writes, and every edit teaches it.",
  },
  {
    value: "off",
    label: "Off",
    hint: "Every reply is sent straight away. Discount requests still go to a person.",
  },
];

export function ReplyReviewForm({ mode }: { mode: ReplyReview }) {
  const [choice, setChoice] = useState(mode);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => setResult(await setReplyReviewAction(choice)));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="sr-only">Which replies wait for you</legend>
        {reviewModes.map((m) => (
          <label
            key={m.value}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-border px-4 py-3 has-[:checked]:border-accent has-[:checked]:bg-accent-soft/40"
          >
            <input
              type="radio"
              name="replyReview"
              value={m.value}
              checked={choice === m.value}
              onChange={() => setChoice(m.value)}
              className="mt-1 accent-[var(--accent)]"
            />
            <span>
              <span className="block text-sm font-medium">{m.label}</span>
              <span className="mt-0.5 block text-xs text-muted">{m.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="sm" disabled={pending || choice === mode}>
          Save
        </Button>
        {result?.ok && choice === mode && <span className="text-xs text-good-text">Saved</span>}
        {result && !result.ok && (
          <p role="alert" className="text-sm text-critical-text">
            {result.error}
          </p>
        )}
      </div>
    </form>
  );
}
