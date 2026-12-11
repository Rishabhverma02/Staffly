// Builds the mailto: link the contact form opens, so the visitor's email app starts a filled-in message.
export type ContactFields = { name: string; business: string; city: string; phone: string; message: string };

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
