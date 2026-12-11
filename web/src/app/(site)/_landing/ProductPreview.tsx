"use client";

import { CalendarCheck } from "lucide-react";
import { chat, leads } from "./content";
import {
  Avatar,
  Bubble,
  ChatBody,
  ChatHead,
  ChatPane,
  Facts,
  LeadRow,
  Pane,
  PaneTitle,
  Pill,
  PreviewCaption,
  PreviewFrame,
  PreviewStage,
  VisitCard,
  Window,
  WindowBar,
  WindowBody,
} from "./landing.styled";

// An illustration of the Staffly dashboard: the team's inbox, a WhatsApp chat the AI handled, and
// what it learned about the buyer.

const avatarColors = ["#2563eb", "#7c3aed", "#0ea5a4", "#f59e0b"];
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
            <i style={{ backgroundColor: "#F25D58", border: "1px solid #ee2f29ff" }} />
            <i style={{ backgroundColor: "#F8BC3C", border: "1px solid #f8b420ff" }} />
            <i style={{ backgroundColor: "#44CB4E", border: "1px solid #23ca2eff" }} />
            <span>Staffly · Inbox</span>
          </WindowBar>
          <WindowBody>
            <Pane $hideBelow="mobile" aria-hidden>
              <PaneTitle>Leads</PaneTitle>
              {leads.map((l, i) => (
                <LeadRow key={l.name} $active={l.active}>
                  <Avatar $color={avatarColors[i]}>{initials(l.name)}</Avatar>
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
                <Avatar $color="#ffffff33">AJ</Avatar>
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
                <div>
                  <dt>City</dt>
                  <dd>Indore</dd>
                </div>
                <div>
                  <dt>Looking for</dt>
                  <dd>2BHK</dd>
                </div>
                <div>
                  <dt>Budget</dt>
                  <dd>₹60 lakh</dd>
                </div>
                <div>
                  <dt>Purpose</dt>
                  <dd>To live in</dd>
                </div>
                <div>
                  <dt>Suggested</dt>
                  <dd>Green Valley</dd>
                </div>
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
