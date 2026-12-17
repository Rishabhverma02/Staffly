"use client";

import { BookOpen, CalendarCheck, MessageCircle, Target, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Container, Eyebrow, Lead, Reveal, Section, SectionHead, SectionTitle } from "@/components/site";
import { features } from "./content";
import { Bento, BentoCard, CardText, Chip, MiniInbox, Timeline, Visual } from "./Features.styled";
import { Avatar, IconBadge, Pill } from "./shared.styled";

function Feature({
  title,
  text,
  span,
  children,
}: {
  title: string;
  text: string;
  span?: number;
  children: ReactNode;
}) {
  return (
    <BentoCard $span={span}>
      <Visual>{children}</Visual>
      <CardText>
        <h3>{title}</h3>
        <p>{text}</p>
      </CardText>
    </BentoCard>
  );
}

export function Features() {
  return (
    <Section id="features">
      <Container>
        <Reveal>
          <SectionHead>
            <Eyebrow>Features</Eyebrow>
            <SectionTitle>What Staffly does</SectionTitle>
            <Lead>Like a sales executive who never sleeps, never forgets a detail and always asks before promising.</Lead>
          </SectionHead>
        </Reveal>

        <Reveal>
          <Bento>
            <Feature {...features.replies} span={2}>
              <Timeline aria-hidden>
                <li>
                  <span>
                    <MessageCircle /> New lead: &ldquo;2BHK chahiye, 60 lakh&rdquo;
                  </span>
                  <time>2:14:02 AM</time>
                </li>
                <li>
                  <span>
                    <Zap /> Staffly replied with Green Valley
                  </span>
                  <time>2:14:06 AM</time>
                </li>
              </Timeline>
            </Feature>

            <Feature {...features.languages}>
              <Chip $strong>English</Chip>
              <Chip>हिंदी</Chip>
              <Chip>Hinglish</Chip>
            </Feature>

            <Feature {...features.knowledge}>
              <IconBadge>
                <BookOpen aria-hidden />
              </IconBadge>
            </Feature>

            <Feature {...features.needs}>
              <IconBadge>
                <Target aria-hidden />
              </IconBadge>
            </Feature>

            <Feature {...features.visits}>
              <IconBadge>
                <CalendarCheck aria-hidden />
              </IconBadge>
            </Feature>

            <Feature {...features.inbox} span={3}>
              <MiniInbox aria-hidden>
                <li>
                  <Avatar $index={0}>AJ</Avatar>
                  <span>Amit Jain · Saturday 11:00 AM, Green Valley</span>
                  <Pill $tone="green">Visit booked</Pill>
                </li>
                <li>
                  <Avatar $index={3}>RM</Avatar>
                  <span>Rohit Mehta · &ldquo;Can I get 2% off this week?&rdquo;</span>
                  <Pill $tone="amber">Asking team</Pill>
                </li>
                <li>
                  <Avatar $index={1}>PS</Avatar>
                  <span>Priya S. · Possession date answered</span>
                  <Pill $tone="blue">Replied</Pill>
                </li>
              </MiniInbox>
            </Feature>
          </Bento>
        </Reveal>
      </Container>
    </Section>
  );
}
