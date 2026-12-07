import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { InboxView, inboxFilters } from "@/components/inbox/inbox-view";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import type { ConversationStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage({ searchParams }: PageProps<"/inbox">) {
  return (
    <>
      <PageHeader
        title="Inbox"
        description="Every WhatsApp, email and web chat conversation. The AI replies first; you can take over at any time."
      />
      <Suspense fallback={<Skeleton className="h-[calc(100vh-11rem)] min-h-[560px]" />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function parseFilter(value: unknown): ConversationStatus | "all" {
  return inboxFilters.find((f) => f.id === value)?.id ?? "all";
}

async function Inbox({ searchParams }: Pick<PageProps<"/inbox">, "searchParams">) {
  const { status, c } = await searchParams;
  const filter = parseFilter(status);
  await connection();

  const loaded = await loadOrError(async () => {
    const list = await api.listConversations({ status: filter === "all" ? undefined : filter, limit: 100 });
    const selectedId = typeof c === "string" ? c : list.items[0]?.id;
    const selected = selectedId ? await api.getConversation(selectedId).catch(notFoundAsNull) : null;
    const lead = selected ? await api.getLead(selected.leadId).catch(notFoundAsNull) : null;
    return { list, selected, lead };
  });
  if (loaded instanceof ApiError) return <ApiErrorNotice error={loaded} what="the inbox" />;

  return (
    <InboxView
      conversations={loaded.list.items}
      filter={filter}
      selected={loaded.selected}
      lead={loaded.lead}
      now={new Date().toISOString()}
    />
  );
}

/** A conversation or lead from an old link may be gone: show nothing selected instead of an error. */
function notFoundAsNull(error: unknown): null {
  if (error instanceof ApiError && error.status === 404) return null;
  throw error;
}
