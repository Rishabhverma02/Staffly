"use client";

import { Send } from "lucide-react";
import { Button, VisuallyHidden } from "@/components/ui";
import { replyRows } from "../conversation.utils";
import { Form, ReplyBox, Row, SendError } from "./ReplyForm.styled";
import { useReplyForm } from "./useReplyForm";

/** A person replies in a conversation. Sending pauses the AI there (the API sets human_handling). */
export function ReplyForm({ conversationId, label = "Reply as a person" }: { conversationId: string; label?: string }) {
  const { text, setText, send, pending, error } = useReplyForm(conversationId);
  const id = `reply-${conversationId}`;

  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <Row>
        <VisuallyHidden as="label" htmlFor={id}>
          {label}
        </VisuallyHidden>
        <ReplyBox
          id={id}
          name="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault(); // Enter sends, Shift+Enter adds a line
              send();
            }
          }}
          rows={replyRows(text)}
          maxLength={4096}
          autoComplete="off"
          placeholder="Type to reply yourself. The AI pauses on this chat while you do."
        />
        <Button variant="primary" type="submit" aria-label="Send" disabled={pending || !text.trim()}>
          <Send />
        </Button>
      </Row>
      {error && <SendError>{error}</SendError>}
    </Form>
  );
}
