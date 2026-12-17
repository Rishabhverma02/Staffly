"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button, ErrorText } from "@/components/ui";
import { useServerAction } from "@/hooks/useServerAction";
import { deleteTestChatAction, startTestChatAction } from "@/lib/actions";
import { DeleteRow, StartStack } from "./TestChatButtons.styled";

/** Starts a new test chat; on success the action opens it. */
export function StartTestChatButton({ variant = "secondary" }: { variant?: "primary" | "secondary" }) {
  const { run, pending, error } = useServerAction(startTestChatAction);
  return (
    <StartStack>
      <Button variant={variant} size="sm" disabled={pending} onClick={() => run()}>
        <Plus /> {pending ? "Starting…" : "New test chat"}
      </Button>
      {error && <ErrorText $small>{error}</ErrorText>}
    </StartStack>
  );
}

export function DeleteTestChatButton({ conversationId }: { conversationId: string }) {
  const { run, pending, error } = useServerAction(deleteTestChatAction);
  return (
    <DeleteRow>
      {error && <ErrorText $small>{error}</ErrorText>}
      <Button variant="danger" size="sm" disabled={pending} onClick={() => run(conversationId)}>
        <Trash2 /> Delete
      </Button>
    </DeleteRow>
  );
}
