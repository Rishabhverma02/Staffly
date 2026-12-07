"use client";

import { Send } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { sendReplyAction, type ActionResult } from "@/lib/actions";

/** A person replies in a conversation. Sending pauses the AI there (the API sets human_handling). */
export function ReplyForm({ conversationId }: { conversationId: string }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const outcome = await sendReplyAction(conversationId, null, data);
      setResult(outcome);
      if (outcome.ok) setText(""); // keep the text on failure, so nothing typed is lost
    });
  }

  return (
    <form className="border-t border-border p-3" onSubmit={onSubmit}>
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="reply">
          Reply as a person
        </label>
        <input
          id="reply"
          name="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={4096}
          autoComplete="off"
          placeholder="Type to reply yourself. The AI pauses on this chat while you do."
          className="h-9 flex-1 rounded-lg border border-border bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-accent"
        />
        <Button variant="primary" type="submit" aria-label="Send" disabled={pending || !text.trim()}>
          <Send className="size-4" />
        </Button>
      </div>
      {result && !result.ok && (
        <p role="alert" className="mt-2 text-sm text-critical-text">
          {result.error}
        </p>
      )}
    </form>
  );
}
