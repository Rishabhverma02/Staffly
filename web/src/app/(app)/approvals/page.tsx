import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApprovalQueue } from "@/components/approvals/approval-queue";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";

export const metadata: Metadata = { title: "Approvals" };

export default function ApprovalsPage() {
  return (
    <>
      <PageHeader
        title="Approvals"
        description="Questions only your team can answer: discounts and offers, prices or promises that aren't in your documents, complaints, anything your documents don't cover. The AI has already told the customer you'll get back to them."
      />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Queue />
      </Suspense>
    </>
  );
}

async function Queue() {
  await connection();
  const loaded = await loadOrError(() => Promise.all([api.listApprovals("pending"), api.listApprovals("decided")]));
  if (loaded instanceof ApiError) return <ApiErrorNotice error={loaded} what="the approvals" />;
  const [pending, decided] = loaded;
  return <ApprovalQueue pending={pending} decided={decided.slice(0, 20)} now={new Date().toISOString()} />;
}
