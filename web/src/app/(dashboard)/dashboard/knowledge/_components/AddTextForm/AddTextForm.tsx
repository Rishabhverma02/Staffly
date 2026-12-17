"use client";

import { useId } from "react";
import { Button, FieldLabel, FormInput, FormTextArea } from "@/components/ui";
import { Feedback } from "../Feedback";
import { FormStack, SubmitRow } from "../shared.styled";
import { useAddTextForm } from "./useAddTextForm";

/** Text that isn't in a file (FAQs, payment plans, office timings), added as a document. */
export function AddTextForm() {
  const { result, pending, submit } = useAddTextForm();
  const id = useId();

  return (
    <FormStack onSubmit={submit} aria-label="Add text">
      <FieldLabel htmlFor={`${id}-name`}>
        Title
        <FormInput id={`${id}-name`} name="name" required maxLength={300} placeholder="FAQ, Payment plan, Office timings…" />
      </FieldLabel>
      <FieldLabel htmlFor={`${id}-text`}>
        Text
        <FormTextArea
          id={`${id}-text`}
          name="text"
          required
          rows={6}
          placeholder={"Q: Is a home loan available?\nA: Yes, approved by SBI, HDFC and ICICI."}
        />
      </FieldLabel>
      <SubmitRow>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Adding…" : "Add text"}
        </Button>
        <Feedback result={result} done="Added. The AI can use it from the next message." />
      </SubmitRow>
    </FormStack>
  );
}
