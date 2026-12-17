import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApiErrorNotice, PageHeader } from "@/components/ui";
import { loadOrError } from "@/lib/apiErrors";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import { AddLead, LeadsSkeleton, LeadsView, parseQuery } from "./_components";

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
  const query = parseQuery((await searchParams).q);
  await connection(); // fresh data and a fresh "now" on every request
  const page = await loadOrError(() => api.listLeads({ q: query, limit: PAGE_SIZE }));
  if (page instanceof ApiError) return <ApiErrorNotice error={page} what="leads" />;
  return <LeadsView leads={page.items} total={page.total} query={query} now={new Date().toISOString()} />;
}
