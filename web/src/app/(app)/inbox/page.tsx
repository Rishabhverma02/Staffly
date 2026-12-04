import type { Metadata } from "next";
import { InboxView } from "@/components/inbox/inbox-view";
import { PageHeader } from "@/components/ui/page-header";
import { conversations, leads } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <>
      <PageHeader
        title="Inbox"
        description="Every WhatsApp, email and web chat conversation. The AI replies first; you can take over at any time."
      />
      <InboxView conversations={conversations} leads={leads} />
    </>
  );
}
