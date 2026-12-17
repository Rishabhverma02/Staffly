"use client";

import { useState, useTransition } from "react";
import { sendTestMessageAction } from "@/lib/actions";

/**
 * Sending a test message. While the AI works, `sending` holds the message so it can show as sent.
 * On failure the text stays in the box, so nothing typed is lost.
 */
export function useTestChatComposer(conversationId: string) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send(message: string) {
    const trimmed = message.trim();
    if (!trimmed || pending) return;
    setError(null);
    setSending(trimmed);
    const form = new FormData();
    form.set("text", trimmed);
    startTransition(async () => {
      const result = await sendTestMessageAction(conversationId, null, form);
      setSending(null);
      if (result.ok) setText("");
      else setError(result.error);
    });
  }

  return { text, setText, send, sending: pending ? sending : null, error, pending };
}
