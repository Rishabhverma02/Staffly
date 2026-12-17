import type { Metadata } from "next";
import { ContactHero, ContactSection } from "./_components";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <>
      <ContactHero />
      <ContactSection />
    </>
  );
}
