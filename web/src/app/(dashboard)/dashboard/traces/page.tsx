import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TraceViewer } from "@/components/traces/trace-viewer";
import { ApiErrorNotice, PageHeader, Skeleton } from "@/components/ui";
import { loadOrError } from "@/lib/apiErrors";
import { api } from "@/lib/api";
import { ApiError, nullIfNotFound } from "@/lib/api-client";

export const metadata: Metadata = { title: "Agent traces" };

export default function TracesPage({ searchParams }: PageProps<"/dashboard/traces">) {
  return (
    <>
      <PageHeader
        title="Agent traces"
        description="Every step the AI took for a message: guardrails, routing and the agent that replied, with time and cost."
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Traces searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Traces({ searchParams }: Pick<PageProps<"/dashboard/traces">, "searchParams">) {
  const { t } = await searchParams;
  await connection();
  const loaded = await loadOrError(async () => {
    const page = await api.listTraces({ limit: 50 });
    const wanted = typeof t === "string" ? t : undefined;
    // A linked run may be older than the list shows: fetch it directly.
    const selected =
      page.items.find((r) => r.id === wanted) ??
      (wanted ? await api.getTrace(wanted).catch(nullIfNotFound) : null) ??
      page.items[0] ??
      null;
    return { runs: page.items, selected };
  });
  if (loaded instanceof ApiError) return <ApiErrorNotice error={loaded} what="agent traces" />;
  return <TraceViewer runs={loaded.runs} selected={loaded.selected} now={new Date().toISOString()} />;
}
