"use client";

import { Columns3, Rows3, Search } from "lucide-react";
import Form from "next/form";
import { useState } from "react";
import { ScoreBadge } from "@/components/domain-badges";
import { Card } from "@/components/ui/card";
import { formatDuration, formatPhone, leadLabel, timeAgo } from "@/lib/format";
import { activeTemplate } from "@/lib/template";
import type { Lead, LeadStage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StageSelect } from "./stage-select";

const boardStages: LeadStage[] = ["new", "qualified", "visit_booked", "negotiation", "won"];

/** One line summing up what the lead wants, from the template's first qualification answers. */
export function qualificationSummary(lead: Lead): string {
  return (
    activeTemplate.qualificationFields
      .map((f) => lead.qualification[f.key])
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ") || "Not qualified yet"
  );
}

export function LeadsView({
  leads,
  total,
  query,
  now,
}: {
  leads: Lead[];
  total: number;
  query?: string;
  now: string; // ISO time the page was rendered, so server and browser agree on "4m ago"
}) {
  const [view, setView] = useState<"board" | "table">("board");
  const at = new Date(now);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="View">
          {(
            [
              { id: "board", label: "Pipeline", Icon: Columns3 },
              { id: "table", label: "Table", Icon: Rows3 },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs",
                view === id ? "bg-subtle font-medium" : "text-muted hover:text-fg",
              )}
            >
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>
        <Form action="/dashboard/leads" role="search" className="relative">
          <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted" aria-hidden />
          <input
            name="q"
            type="search"
            defaultValue={query}
            maxLength={100}
            aria-label="Search leads by name, phone or email"
            placeholder="Search name, phone, email"
            className="h-8 w-64 rounded-lg border border-border bg-surface pr-3 pl-8 text-xs outline-none placeholder:text-muted focus:border-accent"
          />
        </Form>
        <p className="ml-auto text-xs text-muted">
          {leads.length < total ? `Showing ${leads.length} of ${total} leads` : `${total} ${total === 1 ? "lead" : "leads"}`}
        </p>
      </div>

      {leads.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted">
          {query ? `No leads match “${query}”.` : "No leads yet. New leads from your channels will appear here."}
        </Card>
      ) : view === "board" ? (
        <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-5">
          {boardStages.map((stage) => {
            const inStage = leads.filter((l) => l.stage === stage);
            return (
              <section
                key={stage}
                aria-label={activeTemplate.stageLabels[stage]}
                className="min-w-52 rounded-xl bg-subtle/60 p-2"
              >
                <h2 className="flex items-center justify-between px-1.5 pb-2 text-xs font-medium">
                  {activeTemplate.stageLabels[stage]}
                  <span className="tabular text-muted">{inStage.length}</span>
                </h2>
                <ul className="space-y-2">
                  {inStage.map((l) => (
                    <li key={l.id}>
                      <Card className="p-3 hover:border-accent/40">
                        <p className="truncate text-sm font-medium">{leadLabel(l)}</p>
                        <p className="mt-1 truncate text-xs text-muted">{qualificationSummary(l)}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <ScoreBadge score={l.score} />
                          <span className="truncate text-[11px] text-muted">{timeAgo(l.updatedAt, at)}</span>
                        </div>
                      </Card>
                    </li>
                  ))}
                  {inStage.length === 0 && <li className="px-1.5 py-4 text-center text-xs text-muted">Empty</li>}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted">
                <th className="px-4 py-2.5 font-medium">Lead</th>
                <th className="px-4 py-2.5 font-medium">Stage</th>
                <th className="px-4 py-2.5 font-medium">Score</th>
                <th className="px-4 py-2.5 font-medium">Source</th>
                <th className="px-4 py-2.5 font-medium">Looking for</th>
                <th className="px-4 py-2.5 text-right font-medium">First reply</th>
                <th className="px-4 py-2.5 font-medium">Last activity</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0 hover:bg-subtle/60">
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{leadLabel(l)}</p>
                    <p className="text-xs text-muted">{l.name ? formatPhone(l.phone) || l.email : l.email}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <StageSelect leadId={l.id} stage={l.stage} leadName={leadLabel(l)} />
                  </td>
                  <td className="px-4 py-2.5">
                    <ScoreBadge score={l.score} />
                  </td>
                  <td className="px-4 py-2.5 text-muted">{l.source}</td>
                  <td className="max-w-56 truncate px-4 py-2.5">{qualificationSummary(l)}</td>
                  <td className="tabular px-4 py-2.5 text-right">{formatDuration(l.firstReplySeconds)}</td>
                  <td className="px-4 py-2.5 text-muted">{timeAgo(l.updatedAt, at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
