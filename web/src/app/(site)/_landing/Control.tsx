"use client";

import { CircleCheck, MessageCircleQuestion } from "lucide-react";
import { Eyebrow, Lead, Reveal, Section, SectionTitle } from "@/components/site";
import { controls } from "./content";
import { AskCard, AskTitle, CheckList, FakeButtons, Quote, Split } from "./Control.styled";
import { IconBadge, Pill } from "./shared.styled";

export function Control() {
  return (
    <Section $tone="night">
      <Split>
        <Reveal>
          <Eyebrow $onDark>Your team in control</Eyebrow>
          <SectionTitle>AI that knows when to ask</SectionTitle>
          <Lead>Staffly handles the everyday questions and hands the important decisions to your team.</Lead>
          <CheckList>
            {controls.map((c) => (
              <li key={c.title}>
                <CircleCheck aria-hidden />
                <span>
                  <strong>{c.title}</strong> {c.text}
                </span>
              </li>
            ))}
          </CheckList>
        </Reveal>

        <Reveal $delay={1}>
          <AskCard aria-label="Example question for the team">
            <header>
              <AskTitle>
                <IconBadge $onDark>
                  <MessageCircleQuestion aria-hidden />
                </IconBadge>
                <strong>Question for your team</strong>
              </AskTitle>
              <Pill $tone="amber">Waiting</Pill>
            </header>
            <Quote>
              <small>Rohit Mehta asked</small>
              <p>Agar is hafte book karun toh 2% discount milega?</p>
            </Quote>
            <Quote $ai>
              <small>Staffly replied</small>
              <p>Main team se confirm karke aapko jaldi batata hoon.</p>
            </Quote>
            <FakeButtons aria-hidden>
              <span>Answer</span>
              <span>Take over chat</span>
              <span>Dismiss</span>
            </FakeButtons>
          </AskCard>
        </Reveal>
      </Split>
    </Section>
  );
}
