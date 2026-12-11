import type { Metadata } from "next";
import { ContactSection } from "./_components/ContactSection";
import { Hero } from "./_components/Hero";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <>
      <Hero />
      <ContactSection />
    </>
  );
}
