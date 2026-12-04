"use client";

import { Columns3, Rows3 } from "lucide-react";
import { useState } from "react";
import { ChannelBadge, ScoreBadge, StageBadge } from "@/components/domain-badges";
import { Card } from "@/components/ui/card";
import { activeTemplate } from "@/lib/template";
import type { Lead, LeadStage } from "@/lib/types";
import { cn } from "@/lib/utils";

const boardStages: LeadStage[] = ["new", "qualified", "visit_booked", "negotiation", "won"];

export function LeadsView({ leads }: { leads: Lead[] }) {
  const [view, setView] = useState<"board" | "table">("board");

  return (
    <>
      <div className="mb-4 inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="View">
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

      {view === "board" ? (
        <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-5">
          {boardStages.map((stage) => {
            const inStage = leads.filter((l) => l.stage === stage);
            return (
              <section key={stage} aria-label={activeTemplate.stageLabels[stage]} className="min-w-52 rounded-xl bg-subtle/60 p-2">
                <h2 className="flex items-center justify-between px-1.5 pb-2 text-xs font-medium">
                  {activeTemplate.stageLabels[stage]}
                  <span className="tabular text-muted">{inStage.length}</span>
                </h2>
                <ul className="space-y-2">
                  {inStage.map((l) => (
                    <li key={l.id}>
                      <Card className="p-3 hover:border-accent/40">
                        <div className="flex items-center gap-2">
                          <ChannelBadge channel={l.channel} iconOnly />
                          <p className="flex-1 truncate text-sm font-medium">{l.name}</p>
                        </div>
                        <p className="mt-1 truncate text-xs text-muted">
                          {[l.qualification.config, l.qualification.location, l.qualification.budget]
                            .filter(Boolean)
                            .join(" · ") || "Not qualified yet"}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <ScoreBadge score={l.score} />
                          <span className="text-[11px] text-muted">{l.lastActivity}</span>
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
                <th className="px-4 py-2.5 font-medium">Budget</th>
                <th className="px-4 py-2.5 text-right font-medium">First reply</th>
                <th className="px-4 py-2.5 font-medium">Owner</th>
                <th className="px-4 py-2.5 font-medium">Last activity</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0 hover:bg-subtle/60">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <ChannelBadge channel={l.channel} iconOnly />
                      <span className="font-medium">{l.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5"><StageBadge stage={l.stage} /></td>
                  <td className="px-4 py-2.5"><ScoreBadge score={l.score} /></td>
                  <td className="px-4 py-2.5 text-muted">{l.source}</td>
                  <td className="px-4 py-2.5">{l.qualification.budget ?? "—"}</td>
                  <td className="tabular px-4 py-2.5 text-right">{l.firstReplySeconds}s</td>
                  <td className="px-4 py-2.5 text-muted">{l.owner}</td>
                  <td className="px-4 py-2.5 text-muted">{l.lastActivity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
