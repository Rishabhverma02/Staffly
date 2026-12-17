"use client";

import { Send } from "lucide-react";
import { Button, VisuallyHidden } from "@/components/ui";
import { suggestions } from "../content";
import {
  Composer,
  Form,
  MessageInput,
  SendError,
  Sending,
  SentBubble,
  Suggestion,
  Suggestions,
  Typing,
} from "./TestChatComposer.styled";
import { useTestChatComposer } from "./useTestChatComposer";

/** Write as the customer. While the AI works, the message shows as sent with "AI is typing…". */
export function TestChatComposer({ conversationId, aiPaused }: { conversationId: string; aiPaused: boolean }) {
  const { text, setText, send, sending, error, pending } = useTestChatComposer(conversationId);

  return (
    <Composer>
      {sending && (
        <Sending aria-live="polite">
          <SentBubble>{sending}</SentBubble>
          {!aiPaused && <Typing>AI is typing…</Typing>}
        </Sending>
      )}
      <Suggestions aria-label="Try a message">
        {suggestions.map((s) => (
          <Suggestion key={s} type="button" disabled={pending} onClick={() => send(s)}>
            {s}
          </Suggestion>
        ))}
      </Suggestions>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          send(text);
        }}
      >
        <VisuallyHidden as="label" htmlFor="test-message">
          Message as the customer
        </VisuallyHidden>
        <MessageInput
          id="test-message"
          name="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={4096}
          autoComplete="off"
          placeholder="Write as a customer would, in English, Hindi or Hinglish"
        />
        <Button variant="primary" type="submit" aria-label="Send" disabled={pending || !text.trim()}>
          <Send />
        </Button>
      </Form>
      {error && <SendError>{error}</SendError>}
    </Composer>
  );
}
