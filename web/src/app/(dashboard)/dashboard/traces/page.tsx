import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApiErrorNotice, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { ApiError, nullIfNotFound } from "@/lib/api-client";
import { loadOrError } from "@/lib/apiErrors";
import { TraceViewer, TracesSkeleton } from "./_components";

export const metadata: Metadata = { title: "Agent traces" };

export default function TracesPage({ searchParams }: PageProps<"/dashboard/traces">) {
  return (
    <>
      <PageHeader
        title="Agent traces"
        description="Every step the AI took for a message: guardrails, routing and the agent that replied, with time and cost."
      />
      <Suspense fallback={<TracesSkeleton />}>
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
