"use client";

import { CalendarCheck } from "lucide-react";
import { chat, learned, leads } from "./content";
import {
  Bubble,
  ChatBody,
  ChatHead,
  ChatPane,
  Facts,
  LeadRow,
  Pane,
  PaneTitle,
  PreviewCaption,
  PreviewFrame,
  PreviewStage,
  VisitCard,
  Window,
  WindowBar,
  WindowBody,
  WindowDot,
} from "./ProductPreview.styled";
import { Avatar, Pill } from "./shared.styled";

// An illustration of the Staffly dashboard: the team's inbox, a WhatsApp chat the AI handled, and
// what it learned about the buyer.

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

export function ProductPreview() {
  return (
    <PreviewStage>
      <PreviewFrame aria-label="Example of a lead chat in the Staffly dashboard">
        <Window>
          <WindowBar aria-hidden>
            <WindowDot $index={0} />
            <WindowDot $index={1} />
            <WindowDot $index={2} />
            <span>Staffly · Inbox</span>
          </WindowBar>
          <WindowBody>
            <Pane $hideBelow="mobile" aria-hidden>
              <PaneTitle>Leads</PaneTitle>
              {leads.map((l, i) => (
                <LeadRow key={l.name} $active={l.active}>
                  <Avatar $index={i}>{initials(l.name)}</Avatar>
                  <div>
                    <strong>
                      {l.name} <Pill $tone={l.tone}>{l.status}</Pill>
                    </strong>
                    <p>{l.text}</p>
                  </div>
                </LeadRow>
              ))}
            </Pane>

            <Pane as={ChatPane}>
              <ChatHead>
                <Avatar $onDark>AJ</Avatar>
                <div>
                  <strong>Amit Jain</strong>
                  <small>Replied by Staffly for Sharma Realty</small>
                </div>
              </ChatHead>
              <ChatBody>
                {chat.map((m, i) => (
                  <Bubble key={i} $out={m.out} $index={i}>
                    {m.text}
                    <time>{m.time}</time>
                  </Bubble>
                ))}
              </ChatBody>
            </Pane>

            <Pane $hideBelow="tablet" aria-hidden>
              <PaneTitle>What Staffly learned</PaneTitle>
              <Facts>
                {learned.map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </Facts>
              <VisitCard>
                <small>
                  <CalendarCheck aria-hidden /> Site visit booked
                </small>
                <strong>Saturday, 11:00 AM</strong>
                <p>Green Valley · added to Google Calendar</p>
              </VisitCard>
            </Pane>
          </WindowBody>
        </Window>
        <PreviewCaption>Example chat. Every reply is written by the AI from the business&apos;s own details.</PreviewCaption>
      </PreviewFrame>
    </PreviewStage>
  );
}
