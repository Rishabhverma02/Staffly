"use client";

import { X } from "lucide-react";
import type { FormEvent } from "react";
import { Button, ErrorText, FieldLabel, FormInput, FormSelect } from "@/components/ui";
import type { ActionResult } from "@/lib/actions";
import { activeTemplate } from "@/lib/template";
import { Buttons, Fields, Form, Header, Hint, WideField } from "./AddLead.styled";

/** The new lead's name, contact, source and score. Labels point at their fields, so each field is named by its label. */
export function AddLeadForm({
  id,
  pending,
  result,
  onSubmit,
  onClose,
}: {
  id: string;
  pending: boolean;
  result: ActionResult | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}) {
  return (
    <Form onSubmit={onSubmit} aria-labelledby={`${id}-title`}>
      <Header>
        <h2 id={`${id}-title`}>Add a lead</h2>
        <Button type="button" size="sm" variant="ghost" aria-label="Close" onClick={onClose}>
          <X />
        </Button>
      </Header>
      <Fields>
        <WideField>
          <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
          <FormInput id={`${id}-name`} name="name" autoFocus maxLength={200} />
        </WideField>
        <div>
          <FieldLabel htmlFor={`${id}-phone`}>Phone</FieldLabel>
          <FormInput id={`${id}-phone`} name="phone" type="tel" placeholder="98765 43210" />
        </div>
        <div>
          <FieldLabel htmlFor={`${id}-email`}>Email</FieldLabel>
          <FormInput id={`${id}-email`} name="email" type="email" />
        </div>
        <div>
          <FieldLabel htmlFor={`${id}-source`}>Source</FieldLabel>
          <FormSelect id={`${id}-source`} name="source" required defaultValue="">
            <option value="" disabled>
              Choose…
            </option>
            {activeTemplate.leadSources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </FormSelect>
        </div>
        <div>
          <FieldLabel htmlFor={`${id}-score`}>Score</FieldLabel>
          <FormSelect id={`${id}-score`} name="score" defaultValue="cold">
            <option value="hot">Hot</option>
            <option value="warm">Warm</option>
            <option value="cold">Cold</option>
          </FormSelect>
        </div>
      </Fields>
      <Hint>A phone number or an email is needed so Staffly can reply.</Hint>
      {result && !result.ok && <ErrorText>{result.error}</ErrorText>}
      <Buttons>
        <Button type="button" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" variant="primary" disabled={pending}>
          {pending ? "Adding…" : "Add lead"}
        </Button>
      </Buttons>
    </Form>
  );
}
