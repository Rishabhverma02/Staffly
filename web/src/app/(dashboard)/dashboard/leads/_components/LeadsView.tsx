"use client";

import { useState } from "react";
import type { Lead } from "@/lib/types";
import { LeadsBoard } from "./LeadsBoard";
import { LeadsTable } from "./LeadsTable";
import { type LeadsLayout, LeadsToolbar } from "./LeadsToolbar";
import { EmptyCard } from "./LeadsView.styled";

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
  const [layout, setLayout] = useState<LeadsLayout>("board");
  const at = new Date(now);

  return (
    <>
      <LeadsToolbar layout={layout} onLayout={setLayout} query={query} shown={leads.length} total={total} />
      {leads.length === 0 ? (
        <EmptyCard>
          {query ? `No leads match “${query}”.` : "No leads yet. New leads from your channels will appear here."}
        </EmptyCard>
      ) : layout === "board" ? (
        <LeadsBoard leads={leads} at={at} />
      ) : (
        <LeadsTable leads={leads} at={at} />
      )}
    </>
  );
}
