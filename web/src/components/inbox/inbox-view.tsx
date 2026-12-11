// Server-rendered inbox: the URL holds the filter and the open conversation (?status=…&c=…), so links,
// the back button and refreshes all work. Only the reply box and status buttons run in the browser.

import { Activity, Bot, CircleAlert, FileText, Hand, UserRound } from "lucide-react";
import Link from "next/link";
import { AgentBadge, ChannelBadge, LanguageBadge, ScoreBadge, StageBadge } from "@/components/domain-badges";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { clockTime, formatDuration, formatPhone, leadLabel, timeAgo } from "@/lib/format";
import { activeTemplate } from "@/lib/template";
import type { Conversation, ConversationDetail, ConversationStatus, DeliveryStatus, Lead, Message } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ConversationActions } from "./conversation-actions";
import { ReplyForm } from "./reply-form";

export const inboxFilters: { id: ConversationStatus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "needs_human", label: "Needs a person" },
  { id: "human_handling", label: "You're handling" },
  { id: "ai_handling", label: "AI handling" },
  { id: "closed", label: "Closed" },
];

export function inboxHref(filter: ConversationStatus | "all", conversationId?: string): string {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (conversationId) params.set("c", conversationId);
  const query = params.toString();
  return query ? `/dashboard/inbox?${query}` : "/dashboard/inbox";
}

/** What the list shows under the name: the last message, with who sent it if it wasn't the customer. */
export function preview(message: Message | null): string {
  if (!message) return "No messages yet";
  const who = message.role === "agent" ? "AI: " : message.role === "human" ? "You: " : "";
  return who + message.text;
}

const statusBanner: Partial<Record<ConversationStatus, { tone: "warning" | "accent" | "neutral"; text: string }>> = {
  needs_human: { tone: "warning", text: "The AI asked for a person on this chat. Take over or hand it back." },
  human_handling: { tone: "accent", text: "You're handling this chat. The AI stays quiet until you hand it back." },
  closed: { tone: "neutral", text: "This conversation is closed." },
};

export function InboxView({
  conversations,
  filter,
  selected,
  lead,
  now,
}: {
  conversations: Conversation[];
  filter: ConversationStatus | "all";
  selected: ConversationDetail | null;
  lead: Lead | null;
  now: string;
}) {
  const at = new Date(now);
  const banner = selected ? statusBanner[selected.status] : undefined;

  return (
    <Card className="grid h-[calc(100vh-11rem)] min-h-[560px] grid-cols-1 overflow-hidden md:grid-cols-[300px_1fr] xl:grid-cols-[300px_1fr_280px]">
      {/* Conversation list */}
      <div className="flex min-h-0 flex-col border-b border-border md:border-r md:border-b-0">
        <nav className="flex flex-wrap gap-1 border-b border-border p-2" aria-label="Filter conversations">
          {inboxFilters.map((f) => (
            <Link
              key={f.id}
              href={inboxHref(f.id)}
              aria-current={filter === f.id ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-md px-2.5 py-1 text-xs",
                filter === f.id ? "bg-subtle font-medium" : "text-muted hover:text-fg",
              )}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {conversations.map((c) => {
            const isSelected = c.id === selected?.id;
            return (
              <li key={c.id}>
                <Link
                  href={inboxHref(filter, c.id)}
                  aria-current={isSelected ? "true" : undefined}
                  className={cn(
                    "block border-b border-border px-4 py-3 transition-colors",
                    isSelected ? "bg-subtle" : "hover:bg-subtle/60",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <ChannelBadge channel={c.channel} iconOnly />
                    <span className="flex-1 truncate text-sm font-medium">{leadLabel(c.lead)}</span>
                    <span className="text-[11px] text-muted">{timeAgo(c.updatedAt, at)}</span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted">{preview(c.lastMessage)}</p>
                  {c.status === "needs_human" && (
                    <Badge tone="warning" className="mt-1.5">
                      <Hand className="size-3" aria-hidden /> Needs a person
                    </Badge>
                  )}
                  {c.status === "human_handling" && (
                    <Badge tone="accent" className="mt-1.5">
                      <UserRound className="size-3" aria-hidden /> You&apos;re handling
                    </Badge>
                  )}
                </Link>
              </li>
            );
          })}
          {conversations.length === 0 && (
            <li className="p-6 text-center text-xs text-muted">No conversations here.</li>
          )}
        </ul>
      </div>

      {/* Thread */}
      {selected ? (
        <div className="flex min-h-0 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
            <p className="font-medium">{leadLabel(selected.lead)}</p>
            <ChannelBadge channel={selected.channel} />
            {selected.language && <LanguageBadge language={selected.language} />}
            <div className="ml-auto">
              <ConversationActions conversationId={selected.id} status={selected.status} />
            </div>
          </div>
          {banner && (
            <p
              className={cn(
                "border-b border-border px-5 py-2 text-xs",
                banner.tone === "warning" && "bg-warning-soft text-warning-text",
                banner.tone === "accent" && "bg-accent-soft text-accent",
                banner.tone === "neutral" && "bg-subtle text-muted",
              )}
            >
              {banner.text}
            </p>
          )}

          {/* column-reverse keeps the newest message in view without any script */}
          <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto bg-bg">
            <ol className="space-y-4 px-5 py-5" aria-label="Messages">
              {selected.messages.map((m) => (
                <MessageItem key={m.id} message={m} />
              ))}
              {selected.messages.length === 0 && (
                <li className="text-center text-xs text-muted">No messages yet. Write the first one below.</li>
              )}
            </ol>
          </div>

          <ReplyForm key={selected.id} conversationId={selected.id} />
        </div>
      ) : (
        <div className="flex items-center justify-center text-sm text-muted">Select a conversation</div>
      )}

      {/* Lead panel */}
      {lead && <LeadPanel lead={lead} now={at} />}
    </Card>
  );
}

const deliveryLabel: Record<Exclude<DeliveryStatus, "failed">, string> = {
  pending: "Sending…",
  sent: "Sent ✓",
  delivered: "Delivered ✓✓",
  read: "Read ✓✓",
};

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
  const onRight = (m.role === "customer") === (customerSide === "right");
  if (m.role === "system") {
    return (
      <li className="text-center text-xs text-muted">
        <span className="rounded-full border border-border bg-surface px-3 py-1">{m.text}</span>
      </li>
    );
  }
  return (
    <li className={cn("flex flex-col", onRight ? "items-end" : "items-start")}>
      <div
        className={cn(
          "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
          onRight ? "rounded-tr-sm" : "rounded-tl-sm",
          m.role === "customer" && "border border-border bg-surface",
          m.role === "agent" && "bg-accent text-accent-fg",
          m.role === "human" && "bg-fg text-bg",
        )}
      >
        {m.text}
      </div>
      {m.citations && m.citations.length > 0 && (
        <div aria-label="Sources" className={cn("mt-1.5 flex max-w-[85%] flex-wrap gap-1.5", onRight ? "justify-end" : "justify-start")}>
          {m.citations.map((cit, i) => (
            <span
              key={`${cit.docName}-${i}`}
              title={cit.snippet}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-1.5 py-0.5 text-[11px] text-muted"
            >
              <FileText className="size-3" aria-hidden /> {cit.docName}
            </span>
          ))}
        </div>
      )}
      {m.deliveryStatus === "failed" && (
        <p role="note" className="mt-1 flex max-w-[85%] items-start gap-1 text-[11px] text-critical-text">
          <CircleAlert className="mt-px size-3 shrink-0" aria-hidden /> {m.deliveryError ?? "Not delivered on WhatsApp."}
        </p>
      )}
      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
        {m.agent ? (
          <AgentBadge agent={m.agent} />
        ) : m.role === "agent" ? (
          <Badge tone="accent">
            <Bot className="size-3" aria-hidden /> AI
          </Badge>
        ) : null}
        {m.role === "human" && <Badge>Team</Badge>}
        <time dateTime={m.createdAt}>{clockTime(m.createdAt)}</time>
        {m.deliveryStatus && m.deliveryStatus !== "failed" && (
          <span title="On WhatsApp">{deliveryLabel[m.deliveryStatus]}</span>
        )}
        {m.traceId && (
          <Link href={`/dashboard/traces?t=${m.traceId}`} className="inline-flex items-center gap-0.5 text-accent hover:underline">
            <Activity className="size-3" aria-hidden /> Trace
          </Link>
        )}
      </div>
    </li>
  );
}

function LeadPanel({ lead, now }: { lead: Lead; now: Date }) {
  const known = new Set(activeTemplate.qualificationFields.map((f) => f.key));
  const extra = Object.entries(lead.qualification).filter(([key]) => !known.has(key));
  return (
    <aside aria-label="Lead details" className="hidden min-h-0 overflow-y-auto border-l border-border p-5 xl:block">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent">
          <UserRound className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium">{leadLabel(lead)}</p>
          {lead.phone && <p className="text-xs text-muted">{formatPhone(lead.phone)}</p>}
          {lead.email && <p className="truncate text-xs text-muted">{lead.email}</p>}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        <StageBadge stage={lead.stage} />
        <ScoreBadge score={lead.score} />
      </div>

      <h3 className="mt-6 text-xs font-medium text-muted">Qualification</h3>
      <dl className="mt-2 space-y-2 text-sm">
        {activeTemplate.qualificationFields.map((f) => (
          <div key={f.key} className="flex justify-between gap-3">
            <dt className="text-muted">{f.label}</dt>
            <dd className={cn("text-right", !lead.qualification[f.key] && "text-muted italic")}>
              {lead.qualification[f.key] ?? "Not asked yet"}
            </dd>
          </div>
        ))}
        {extra.map(([key, value]) => (
          <div key={key} className="flex justify-between gap-3">
            <dt className="text-muted">{key}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Interested in</dt>
          <dd className={cn("text-right", !lead.interests.length && "text-muted italic")}>
            {lead.interests.length ? lead.interests.join(", ") : "No project yet"}
          </dd>
        </div>
      </dl>

      <h3 className="mt-6 text-xs font-medium text-muted">Details</h3>
      <dl className="mt-2 space-y-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Source</dt>
          <dd className="text-right">{lead.source}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">First reply</dt>
          <dd className="tabular">{formatDuration(lead.firstReplySeconds)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Lead since</dt>
          <dd>{timeAgo(lead.createdAt, now)}</dd>
        </div>
      </dl>
    </aside>
  );
}
