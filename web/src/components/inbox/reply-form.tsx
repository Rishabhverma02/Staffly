"use client";

import { Send } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { sendReplyAction, type ActionResult } from "@/lib/actions";

/** A person replies in a conversation. Sending pauses the AI there (the API sets human_handling). */
export function ReplyForm({ conversationId, label = "Reply as a person" }: { conversationId: string; label?: string }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    if (!text.trim() || pending) return;
    const data = new FormData();
    data.set("text", text);
    startTransition(async () => {
      const outcome = await sendReplyAction(conversationId, null, data);
      setResult(outcome);
      if (outcome.ok) setText(""); // keep the text on failure, so nothing typed is lost
    });
  }

  return (
    <form
      className="border-t border-border p-3"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <div className="flex items-end gap-2">
        <label className="sr-only" htmlFor={`reply-${conversationId}`}>
          {label}
        </label>
        <textarea
          id={`reply-${conversationId}`}
          name="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault(); // Enter sends, Shift+Enter adds a line
              send();
            }
          }}
          rows={Math.min(6, Math.max(1, text.split("\n").length, Math.ceil(text.length / 90)))}
          maxLength={4096}
          autoComplete="off"
          placeholder="Type to reply yourself. The AI pauses on this chat while you do."
          className="min-h-9 flex-1 resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent"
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
