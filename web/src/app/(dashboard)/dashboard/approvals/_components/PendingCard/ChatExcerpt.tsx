"use client";

import { VisuallyHidden } from "@/components/ui";
import type { Approval } from "@/lib/types";
import { speaker } from "../approvals.utils";
import { Bubble, Excerpt, ExcerptItem, TeamTag } from "./PendingCard.styled";

/** The messages before the question, so the team can answer without opening the chat. */
export function ChatExcerpt({ messages }: { messages: Approval["context"] }) {
  if (!messages.length) return null;
  return (
    <Excerpt aria-label="The chat so far">
      {messages.map((m, i) => {
        const customer = m.role === "customer";
        return (
          <ExcerptItem key={i} $customer={customer}>
            <Bubble $customer={customer}>
              <VisuallyHidden>{speaker[m.role]}: </VisuallyHidden>
              {m.role === "human" && <TeamTag aria-hidden>Team</TeamTag>}
              {m.text}
            </Bubble>
          </ExcerptItem>
        );
      })}
    </Excerpt>
  );
}
