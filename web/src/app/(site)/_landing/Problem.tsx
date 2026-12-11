"use client";

import { Clock, MessagesSquare, Shuffle } from "lucide-react";
import { Container, Eyebrow, Reveal, Section } from "@/components/site/ui";
import { problems } from "./content";
import { CardGrid, IconBadge, PlainCard, Statement } from "./landing.styled";

const icons = [Clock, MessagesSquare, Shuffle];

export function Problem() {
  return (
    <Section $tone="surface">
      <Container>
        <Reveal>
          <Eyebrow>The problem</Eyebrow>
          <Statement>
            <strong>Leads go cold while they wait.</strong> A buyer who enquires on WhatsApp often messages several
            builders at once. The first one to reply well usually gets the visit.
          </Statement>
        </Reveal>
        <CardGrid>
          {problems.map((p, i) => {
            const Icon = icons[i];
            return (
              <Reveal key={p.title} $delay={i}>
                <PlainCard>
                  <IconBadge>
                    <Icon aria-hidden />
                  </IconBadge>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </PlainCard>
              </Reveal>
            );
          })}
        </CardGrid>
      </Container>
    </Section>
  );
}
