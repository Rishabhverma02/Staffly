"use client";

import { Container, Eyebrow, Lead, Reveal, Section, SectionHead, SectionTitle } from "@/components/site/ui";
import { steps } from "./content";
import { Step, StepList } from "./landing.styled";

export function HowItWorks() {
  return (
    <Section id="how-it-works" $tone="surface">
      <Container>
        <Reveal>
          <SectionHead>
            <Eyebrow>How it works</Eyebrow>
            <SectionTitle>Up and running in four steps</SectionTitle>
            <Lead>
              No new app for your customers: they keep using WhatsApp, and your team uses the Staffly dashboard.
            </Lead>
          </SectionHead>
        </Reveal>
        <StepList>
          {steps.map((s, i) => (
            <Reveal as={Step} key={s.title} $delay={i}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </StepList>
      </Container>
    </Section>
  );
}
