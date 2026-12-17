"use client";

import { Button, ErrorText } from "@/components/ui";
import { useServerAction } from "@/hooks/useServerAction";
import { setConversationStatusAction } from "@/lib/actions";
import type { ConversationStatus } from "@/lib/types";
import { ActionsRow } from "./ConversationActions.styled";
import { actionsFor } from "./conversation.utils";

/** Take over from the AI, hand back, close or reopen: whichever fit the chat's status. */
export function ConversationActions({ conversationId, status }: { conversationId: string; status: ConversationStatus }) {
  const { run, pending, error } = useServerAction(setConversationStatusAction);

  return (
    <ActionsRow>
      {error && (
        <ErrorText as="span" $small>
          {error}
        </ErrorText>
      )}
      {actionsFor(status).map(({ label, to, Icon }) => (
        <Button
          key={label}
          size="sm"
          variant={to === "closed" ? "ghost" : "secondary"}
          disabled={pending}
          onClick={() => run(conversationId, to)}
        >
          <Icon /> {label}
        </Button>
      ))}
    </ActionsRow>
  );
}
