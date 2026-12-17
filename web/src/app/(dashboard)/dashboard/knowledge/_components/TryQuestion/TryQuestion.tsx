"use client";

import { Search } from "lucide-react";
import { useId } from "react";
import { Button, ErrorText, FormInput } from "@/components/ui";
import { Detail, Passage, PassageText, Passages, QuestionForm, QuestionLabel, Wrap } from "./TryQuestion.styled";
import { useTryQuestion } from "./useTryQuestion";

/** Type a customer's question and see which passages the AI would read before answering. */
export function TryQuestion() {
  const { outcome, pending, submit } = useTryQuestion();
  const id = useId();

  return (
    <Wrap>
      <QuestionForm onSubmit={submit} aria-label="Try a question">
        <QuestionLabel htmlFor={`${id}-query`}>
          A customer&apos;s question
          <FormInput id={`${id}-query`} name="query" required maxLength={500} placeholder="Possession kab tak milega?" />
        </QuestionLabel>
        <Button type="submit" size="md" disabled={pending}>
          <Search aria-hidden /> {pending ? "Searching…" : "Search"}
        </Button>
      </QuestionForm>

      {outcome && !outcome.ok && <ErrorText $small>{outcome.error}</ErrorText>}
      {outcome?.ok && (
        <Passages aria-label="What the AI would read" role="region">
          <Detail>{outcome.result.detail}</Detail>
          {outcome.result.passages.map((p, i) => (
            <Passage key={`${p.documentId}-${i}`}>
              <figcaption>
                [{i + 1}] {p.documentName}
              </figcaption>
              <PassageText>{p.text}</PassageText>
            </Passage>
          ))}
        </Passages>
      )}
    </Wrap>
  );
}
