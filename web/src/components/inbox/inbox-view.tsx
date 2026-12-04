"use client";

import { Activity, FileText, Hand, Send, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AgentBadge, ChannelBadge, LanguageBadge, ScoreBadge, StageBadge } from "@/components/domain-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { activeTemplate } from "@/lib/template";
import type { Conversation, Lead } from "@/lib/types";
import { cn } from "@/lib/utils";

const filters = [
  { id: "all", label: "All" },
  { id: "needs_human", label: "Needs a person" },
  { id: "ai_handling", label: "AI handling" },
] as const;

export function InboxView({ conversations, leads }: { conversations: Conversation[]; leads: Lead[] }) {
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [selectedId, setSelectedId] = useState(conversations[0]?.id);
  const leadOf = (c: Conversation) => leads.find((l) => l.id === c.leadId);

  const visible = conversations.filter((c) => filter === "all" || c.status === filter);
  const selected = conversations.find((c) => c.id === selectedId) ?? visible[0];
  const lead = selected ? leadOf(selected) : undefined;

  return (
    <Card className="grid h-[calc(100vh-11rem)] min-h-[560px] grid-cols-1 overflow-hidden md:grid-cols-[300px_1fr] xl:grid-cols-[300px_1fr_280px]">
      {/* Conversation list */}
      <div className="flex min-h-0 flex-col border-b border-border md:border-r md:border-b-0">
        <div className="flex gap-1 border-b border-border p-2" role="tablist" aria-label="Filter conversations">
          {filters.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs",
                filter === f.id ? "bg-subtle font-medium" : "text-muted hover:text-fg",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {visible.map((c) => {
            const l = leadOf(c);
            const isSelected = c.id === selected?.id;
            return (
              <li key={c.id}>
                <button
                  onClick={() => setSelectedId(c.id)}
                  aria-current={isSelected}
                  className={cn(
                    "w-full border-b border-border px-4 py-3 text-left transition-colors",
                    isSelected ? "bg-subtle" : "hover:bg-subtle/60",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <ChannelBadge channel={c.channel} iconOnly />
                    <span className="flex-1 truncate text-sm font-medium">{l?.name}</span>
                    <span className="text-[11px] text-muted">{c.time}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <p className="flex-1 truncate text-xs text-muted">{c.preview}</p>
                    {c.unread > 0 && (
                      <span className="tabular rounded-full bg-accent px-1.5 text-[10px] font-medium text-accent-fg">
                        {c.unread}
                      </span>
                    )}
                  </div>
                  {c.status === "needs_human" && (
                    <Badge tone="warning" className="mt-1.5">
                      <Hand className="size-3" aria-hidden /> Needs a person
                    </Badge>
                  )}
                </button>
              </li>
            );
          })}
          {visible.length === 0 && <li className="p-6 text-center text-xs text-muted">No conversations here.</li>}
        </ul>
      </div>

      {/* Thread */}
      {selected && lead ? (
        <div className="flex min-h-0 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
            <p className="font-medium">{lead.name}</p>
            <ChannelBadge channel={selected.channel} />
            <LanguageBadge language={selected.language} />
            <div className="ml-auto flex gap-2">
              {selected.traceId && (
                <Link href="/traces">
                  <Button size="sm" variant="ghost">
                    <Activity className="size-3.5" /> Trace
                  </Button>
                </Link>
              )}
              <Button size="sm">
                <Hand className="size-3.5" /> Take over
              </Button>
            </div>
          </div>

          <ol className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-bg px-5 py-5">
            {selected.messages.map((m) =>
              m.role === "system" ? (
                <li key={m.id} className="text-center text-xs text-muted">
                  <span className="rounded-full border border-border bg-surface px-3 py-1">{m.text}</span>
                </li>
              ) : (
                <li key={m.id} className={cn("flex flex-col", m.role === "customer" ? "items-start" : "items-end")}>
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
                      m.role === "customer"
                        ? "rounded-tl-sm border border-border bg-surface"
                        : "rounded-tr-sm bg-accent text-accent-fg",
                    )}
                  >
                    {m.text}
                  </div>
                  {m.citations && (
                    <div className="mt-1.5 flex max-w-[85%] flex-wrap justify-end gap-1.5">
                      {m.citations.map((cit) => (
                        <span
                          key={cit.docId}
                          title={cit.snippet}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-1.5 py-0.5 text-[11px] text-muted"
                        >
                          <FileText className="size-3" aria-hidden /> {cit.docName}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                    {m.agent && <AgentBadge agent={m.agent} />}
                    {m.role === "human" && <Badge>You</Badge>}
                    <span>{m.time}</span>
                  </div>
                </li>
              ),
            )}
          </ol>

          <form className="flex gap-2 border-t border-border p-3" onSubmit={(e) => e.preventDefault()}>
            <label className="sr-only" htmlFor="reply">
              Reply as a person
            </label>
            <input
              id="reply"
              placeholder="Type to reply yourself. The AI pauses on this chat while you do."
              className="h-9 flex-1 rounded-lg border border-border bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
            <Button variant="primary" type="submit" aria-label="Send">
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      ) : (
        <div className="flex items-center justify-center text-sm text-muted">Select a conversation</div>
      )}

      {/* Lead panel */}
      {lead && (
        <aside className="hidden min-h-0 overflow-y-auto border-l border-border p-5 xl:block">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-accent-soft text-accent">
              <UserRound className="size-5" />
            </span>
            <div>
              <p className="font-medium">{lead.name}</p>
              <p className="text-xs text-muted">{lead.phone}</p>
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
          </dl>

          <h3 className="mt-6 text-xs font-medium text-muted">Details</h3>
          <dl className="mt-2 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Source</dt>
              <dd>{lead.source}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">First reply</dt>
              <dd className="tabular">{lead.firstReplySeconds}s</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Owner</dt>
              <dd>{lead.owner}</dd>
            </div>
          </dl>
        </aside>
      )}
    </Card>
  );
}
