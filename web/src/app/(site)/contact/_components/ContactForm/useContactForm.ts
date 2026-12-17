import type { FormEvent } from "react";
import { site } from "@/components/site";
import type { ContactFormProps } from "./ContactForm.types";
import { buildMailto, readFields } from "./contactForm.utils";

/** The contact form's logic: on submit, write the email to us and open it. */
export function useContactForm({ onSend }: ContactFormProps) {
  const send = (href: string) => {
    if (onSend) onSend(href);
    else window.location.href = href;
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    send(buildMailto(site.email, readFields(e.currentTarget)));
  };

  return { onSubmit, to: site.email };
}
