"use client";

import { useState, useTransition, type KeyboardEvent } from "react";
import { answerAction, dismissAction, takeOverAction, type ActionResult } from "@/lib/actions";

/** The answer being typed, and the three ways to deal with a question: answer, take over, or dismiss. */
export function usePendingCard(approvalId: string) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function act(action: () => Promise<ActionResult>) {
    startTransition(async () => setResult(await action()));
  }

  function send() {
    if (!answer.trim() || pending) return;
    const form = new FormData();
    form.set("answer", answer);
    act(() => answerAction(approvalId, null, form));
  }

  // Enter sends, Shift+Enter starts a new line
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  }

  return {
    answer,
    setAnswer,
    onKeyDown,
    send,
    takeOver: () => act(() => takeOverAction(approvalId)),
    dismiss: () => act(() => dismissAction(approvalId)),
    pending,
    error: result && !result.ok ? result.error : null,
  };
}
