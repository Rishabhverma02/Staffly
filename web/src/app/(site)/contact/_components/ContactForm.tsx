"use client";

import { ArrowRight } from "lucide-react";
import type { FormEvent } from "react";
import { site } from "@/components/site/info";
import { Field, Fields, FormCard, FormFoot, Submit } from "./contact.styled";
import { buildMailto, type ContactFields } from "./mailto";

// The form has no server behind it: it opens the visitor's email app with a message to us already filled in.
export function ContactForm({ onSend }: { onSend?: (href: string) => void }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (k: keyof ContactFields) => String(data.get(k) ?? "");
    const href = buildMailto(site.email, {
      name: get("name"),
      business: get("business"),
      city: get("city"),
      phone: get("phone"),
      message: get("message"),
    });
    if (onSend) onSend(href);
    else window.location.href = href;
  }

  return (
    <FormCard onSubmit={submit} aria-labelledby="contact-form-title">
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
        <p>Opens your email app, addressed to {site.email}.</p>
      </FormFoot>
    </FormCard>
  );
}
