import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddLead } from "@/components/leads/add-lead";
import { LeadsView } from "@/components/leads/leads-view";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";

export const metadata: Metadata = { title: "Leads" };

const PAGE_SIZE = 100;

export default function LeadsPage({ searchParams }: PageProps<"/dashboard/leads">) {
  return (
    <>
      <PageHeader
        title="Leads"
        description="Every lead from every source, qualified and moved through the pipeline by the AI."
        actions={<AddLead />}
      />
      <Suspense fallback={<LeadsSkeleton />}>
        <Leads searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Leads({ searchParams }: Pick<PageProps<"/dashboard/leads">, "searchParams">) {
  const { q } = await searchParams;
  const query = typeof q === "string" && q.trim() ? q.trim().slice(0, 100) : undefined;
  await connection(); // fresh data and a fresh "now" on every request
  const page = await loadOrError(() => api.listLeads({ q: query, limit: PAGE_SIZE }));
  if (page instanceof ApiError) return <ApiErrorNotice error={page} what="leads" />;
  return <LeadsView leads={page.items} total={page.total} query={query} now={new Date().toISOString()} />;
}

function LeadsSkeleton() {
  return (
    <div role="status" aria-label="Loading leads">
      <Skeleton className="mb-4 h-8 w-80" />
      <div className="grid gap-3 md:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-64" />
        ))}
      </div>
    </div>
  );
}
