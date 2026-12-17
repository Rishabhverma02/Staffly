import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChatSkeleton } from "@/components/conversation";
import { ApiErrorNotice, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { ApiError, nullIfNotFound } from "@/lib/api-client";
import { loadOrError } from "@/lib/apiErrors";
import { InboxView, parseFilter } from "./_components";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage({ searchParams }: PageProps<"/dashboard/inbox">) {
  return (
    <>
      <PageHeader
        title="Inbox"
        description="Every WhatsApp, email and web chat conversation. The AI replies first; you can take over at any time."
      />
      <Suspense fallback={<ChatSkeleton />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Inbox({ searchParams }: Pick<PageProps<"/dashboard/inbox">, "searchParams">) {
  const { status, c } = await searchParams;
  const filter = parseFilter(status);
  await connection();

  const loaded = await loadOrError(async () => {
    const list = await api.listConversations({ status: filter === "all" ? undefined : filter, limit: 100 });
    const selectedId = typeof c === "string" ? c : list.items[0]?.id;
    const selected = selectedId ? await api.getConversation(selectedId).catch(nullIfNotFound) : null;
    const lead = selected ? await api.getLead(selected.leadId).catch(nullIfNotFound) : null;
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
