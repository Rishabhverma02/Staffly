"use client";

import { Send, UserRound, X } from "lucide-react";
import { Button, FormTextArea } from "@/components/ui";
import type { Approval } from "@/lib/types";
import { kindMeta } from "../approvals.utils";
import { ApprovalHeader } from "./ApprovalHeader";
import { ChatExcerpt } from "./ChatExcerpt";
import { ActionError, Actions, AnswerLabel, CardFrame, Muted, Summary, Working } from "./PendingCard.styled";
import { usePendingCard } from "./usePendingCard";

/** A question waiting for the team, with the chat so far and a box for the answer. */
export function PendingCard({ approval: a, at }: { approval: Approval; at: Date }) {
  const card = usePendingCard(a.id);
  const example = kindMeta[a.kind].example;

  return (
    <CardFrame>
      <ApprovalHeader approval={a} at={at} />
      <Summary>{a.summary}</Summary>
      <Muted>The AI told them the team will get back to them, and is carrying on with the chat.</Muted>

      <ChatExcerpt messages={a.context} />

      <AnswerLabel htmlFor={`answer-${a.id}`}>Your answer</AnswerLabel>
      <FormTextArea
        id={`answer-${a.id}`}
        value={card.answer}
        onChange={(e) => card.setAnswer(e.target.value)}
        onKeyDown={card.onKeyDown}
        rows={2}
        maxLength={4096}
        placeholder={example ? `e.g. ${example}` : undefined}
      />
      <Muted $small>
        Sent to {a.leadName} as a message from your team. The AI remembers it and carries on from there.
      </Muted>

      <Actions>
        <Button variant="primary" size="sm" onClick={card.send} disabled={card.pending || !card.answer.trim()}>
          <Send /> Send answer
        </Button>
        <Button size="sm" onClick={card.takeOver} disabled={card.pending}>
          <UserRound /> Take over
        </Button>
        <Button variant="ghost" size="sm" onClick={card.dismiss} disabled={card.pending}>
          <X /> No answer needed
        </Button>
      </Actions>
      {card.pending && <Working>Working…</Working>}
      {card.error && <ActionError>{card.error}</ActionError>}
    </CardFrame>
  );
}
