"use client";

import { ArrowRight } from "lucide-react";
import { Field, Fields, FormCard, FormFoot, Submit } from "./ContactForm.styled";
import type { ContactFormProps } from "./ContactForm.types";
import { useContactForm } from "./useContactForm";

// The form has no server behind it: it opens the visitor's email app with a message to us already filled in.
export function ContactForm(props: ContactFormProps) {
  const { onSubmit, to } = useContactForm(props);

  return (
    <FormCard onSubmit={onSubmit} aria-labelledby="contact-form-title">
      <h2 id="contact-form-title">Try Staffly for your business</h2>
      <p>Tell us a little about your business and we&apos;ll get back to you by email.</p>
      <Fields>
        <Field>
          <span>Your name</span>
          <input name="name" autoComplete="name" required />
        </Field>
        <Field>
          <span>Business name</span>
          <input name="business" autoComplete="organization" required />
        </Field>
        <Field>
          <span>City</span>
          <input name="city" autoComplete="address-level2" />
        </Field>
        <Field>
          <span>
            Phone <small>(optional)</small>
          </span>
          <input name="phone" type="tel" autoComplete="tel" />
        </Field>
        <Field $wide>
          <span>Message</span>
          <textarea
            name="message"
            required
            placeholder="For example: we sell flats in three projects and get about 200 WhatsApp enquiries a month."
          />
        </Field>
      </Fields>
      <FormFoot>
        <Submit type="submit" $size="lg">
          Write the email <ArrowRight aria-hidden />
        </Submit>
        <p>Opens your email app, addressed to {to}.</p>
      </FormFoot>
    </FormCard>
  );
}
