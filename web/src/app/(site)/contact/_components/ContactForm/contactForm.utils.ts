import type { ContactFields } from "./ContactForm.types";

/** The mailto: link the contact form opens, so the visitor's email app starts a filled-in message. */
export function buildMailto(to: string, f: ContactFields): string {
  const subject = f.business.trim() ? `Staffly early access: ${f.business.trim()}` : "Staffly early access";
  const lines = [
    f.message.trim(),
    "",
    "—",
    f.name.trim() && `Name: ${f.name.trim()}`,
    f.business.trim() && `Business: ${f.business.trim()}`,
    f.city.trim() && `City: ${f.city.trim()}`,
    f.phone.trim() && `Phone: ${f.phone.trim()}`,
  ].filter((l) => l !== "");
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

/** Reads the form's fields; missing ones come back empty. */
export function readFields(form: HTMLFormElement): ContactFields {
  const data = new FormData(form);
  const get = (k: keyof ContactFields) => String(data.get(k) ?? "");
  return { name: get("name"), business: get("business"), city: get("city"), phone: get("phone"), message: get("message") };
}
