import { Activity, Bot, CircleAlert, FileText } from "lucide-react";
import { AgentBadge } from "@/components/domain-badges";
import { Badge } from "@/components/ui";
import { clockTime } from "@/lib/format";
import type { Message } from "@/lib/types";
import { deliveryLabel } from "./conversation.utils";
import {
  Bubble,
  BubbleText,
  Meta,
  NotDelivered,
  Source,
  Sources,
  SystemNote,
  TraceLink,
} from "./MessageItem.styled";

/**
 * One chat bubble. The inbox shows the business's side on the right; the test chat flips it, because
 * there you are the customer.
 */
export function MessageItem({
  message: m,
  customerSide = "left",
}: {
  message: Message;
  customerSide?: "left" | "right";
}) {
  if (m.role === "system") {
    return (
      <SystemNote>
        <span>{m.text}</span>
      </SystemNote>
    );
  }
  const onRight = (m.role === "customer") === (customerSide === "right");
  return (
    <Bubble data-side={onRight ? "right" : "left"}>
      <BubbleText $role={m.role} $onRight={onRight}>
        {m.text}
      </BubbleText>
      {m.citations && m.citations.length > 0 && (
        <Sources aria-label="Sources" $onRight={onRight}>
          {m.citations.map((cit, i) => (
            <Source key={`${cit.docName}-${i}`} title={cit.snippet}>
              <FileText aria-hidden /> {cit.docName}
            </Source>
          ))}
        </Sources>
      )}
      {m.deliveryStatus === "failed" && (
        <NotDelivered role="note">
          <CircleAlert aria-hidden /> {m.deliveryError ?? "Not delivered on WhatsApp."}
        </NotDelivered>
      )}
      <Meta>
        {m.agent ? (
          <AgentBadge agent={m.agent} />
        ) : m.role === "agent" ? (
          <Badge tone="accent">
            <Bot aria-hidden /> AI
          </Badge>
        ) : null}
        {m.role === "human" && <Badge>Team</Badge>}
        <time dateTime={m.createdAt}>{clockTime(m.createdAt)}</time>
        {m.deliveryStatus && m.deliveryStatus !== "failed" && (
          <span title="On WhatsApp">{deliveryLabel[m.deliveryStatus]}</span>
        )}
        {m.traceId && (
          <TraceLink href={`/dashboard/traces?t=${m.traceId}`}>
            <Activity aria-hidden /> Trace
          </TraceLink>
        )}
      </Meta>
    </Bubble>
  );
}
