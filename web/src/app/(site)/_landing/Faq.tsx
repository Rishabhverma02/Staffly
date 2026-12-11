"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { Eyebrow, Lead, Reveal, Section, SectionTitle } from "@/components/site/ui";
import { faqs } from "./content";
import { FaqGrid, FaqList } from "./landing.styled";

export function Faq() {
  return (
    <Section id="faq">
      <FaqGrid>
        <Reveal>
          <Eyebrow>FAQ</Eyebrow>
          <SectionTitle>Questions businesses ask</SectionTitle>
          <Lead>
            Something else on your mind? <Link href="/contact">Write to us</Link>.
          </Lead>
        </Reveal>
        <Reveal $delay={1}>
          <FaqList>
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>
                  {f.q}
                  <Plus aria-hidden />
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </FaqList>
        </Reveal>
      </FaqGrid>
    </Section>
  );
}
