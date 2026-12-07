"use client";

import { Archive, Bot, Hand, RotateCcw } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { setConversationStatusAction } from "@/lib/actions";
import type { ConversationStatus } from "@/lib/types";

type Action = { label: string; to: ConversationStatus; Icon: typeof Hand };

/** The buttons that make sense for each status: take over from the AI, hand back, close, reopen. */
export function actionsFor(status: ConversationStatus): Action[] {
  switch (status) {
    case "ai_handling":
    case "needs_human":
      return [
        { label: "Take over", to: "human_handling", Icon: Hand },
        { label: "Close", to: "closed", Icon: Archive },
      ];
    case "human_handling":
      return [
        { label: "Hand back to AI", to: "ai_handling", Icon: Bot },
        { label: "Close", to: "closed", Icon: Archive },
      ];
    case "closed":
      return [{ label: "Reopen", to: "ai_handling", Icon: RotateCcw }];
  }
}

export function ConversationActions({ conversationId, status }: { conversationId: string; status: ConversationStatus }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(to: ConversationStatus) {
    setError(null);
    startTransition(async () => {
      const result = await setConversationStatusAction(conversationId, to);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex items-center gap-2">
      {error && (
        <span role="alert" className="text-xs text-critical-text">
          {error}
        </span>
      )}
      {actionsFor(status).map(({ label, to, Icon }) => (
        <Button key={label} size="sm" variant={to === "closed" ? "ghost" : "secondary"} disabled={pending} onClick={() => change(to)}>
          <Icon className="size-3.5" /> {label}
        </Button>
      ))}
    </div>
  );
}
