"use client";

import { useState, useTransition } from "react";
import { sendReplyAction, type ActionResult } from "@/lib/actions";

/** The reply box's text and sending. On failure the text stays, so nothing typed is lost. */
export function useReplyForm(conversationId: string) {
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
      if (outcome.ok) setText("");
    });
  }

  return { text, setText, send, pending, error: result && !result.ok ? result.error : null };
}
