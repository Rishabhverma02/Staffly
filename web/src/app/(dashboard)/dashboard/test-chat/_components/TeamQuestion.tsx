import { UsersRound } from "lucide-react";
import type { Approval } from "@/lib/types";
import { AnswerLink, QuestionItem, QuestionNote } from "./TeamQuestion.styled";

/** The customer asked something only the team can answer: it waits in Approvals. */
export function TeamQuestion({ approval }: { approval: Approval }) {
  return (
    <QuestionItem>
      <QuestionNote>
        <UsersRound aria-hidden /> Asked the team: {approval.summary.toLowerCase()}.
        <AnswerLink href="/dashboard/approvals">Answer it in Approvals</AnswerLink>
      </QuestionNote>
    </QuestionItem>
  );
}
