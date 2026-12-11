import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TestChatView } from "@/components/test-chat/test-chat-view";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError, nullIfNotFound } from "@/lib/api-client";

export const metadata: Metadata = { title: "Test chat" };

export default function TestChatPage({ searchParams }: PageProps<"/dashboard/test-chat">) {
  return (
    <>
      <PageHeader
        title="Test chat"
        description="Chat with your AI as a customer would. It goes through the same steps as a real WhatsApp message."
      />
      <Suspense fallback={<Skeleton className="h-[calc(100vh-11rem)] min-h-[560px]" />}>
        <TestChat searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function TestChat({ searchParams }: Pick<PageProps<"/dashboard/test-chat">, "searchParams">) {
  const { c } = await searchParams;
  await connection();
  const loaded = await loadOrError(async () => {
    const chats = await api.listTestChats();
    const selectedId = typeof c === "string" ? c : chats.items[0]?.id;
    const [selected, runs, pending] = selectedId
      ? await Promise.all([
          api.getConversation(selectedId).catch(nullIfNotFound),
          api.listTraces({ conversationId: selectedId, limit: 1 }),
          api.listApprovals("pending"),
        ])
      : [null, null, []];
    const lead = selected ? await api.getLead(selected.leadId).catch(nullIfNotFound) : null;
    const question = pending.find((a) => a.conversationId === selectedId) ?? null;
    return { chats: chats.items, selected, lead, lastRun: runs?.items[0] ?? null, question };
  });
  if (loaded instanceof ApiError) return <ApiErrorNotice error={loaded} what="the test chat" />;
  return (
    <TestChatView
      chats={loaded.chats}
      selected={loaded.selected}
      lead={loaded.lead}
      lastRun={loaded.selected ? loaded.lastRun : null}
      question={loaded.question}
      now={new Date().toISOString()}
    />
  );
}
