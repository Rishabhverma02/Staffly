import { connection } from "next/server";
import { Suspense } from "react";
import { ApiErrorNotice, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import { loadOrError } from "@/lib/apiErrors";
import {
  AgentActivity,
  ItemsSkeleton,
  NumbersSkeleton,
  OverviewNumbers,
  TwoColumns,
  WaitingApprovalsCard,
  WaitingApprovalsError,
  WaitingApprovalsList,
} from "./_overview";

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" description="How Staffly is handling your leads." />
      <Suspense fallback={<NumbersSkeleton />}>
        <Numbers />
      </Suspense>
      <TwoColumns>
        <WaitingApprovalsCard>
          <Suspense fallback={<ItemsSkeleton />}>
            <WaitingApprovals />
          </Suspense>
        </WaitingApprovalsCard>
        <AgentActivity />
      </TwoColumns>
    </>
  );
}

async function Numbers() {
  await connection();
  const stats = await loadOrError(() => api.overviewStats());
  if (stats instanceof ApiError) return <ApiErrorNotice error={stats} what="the overview" />;
  return <OverviewNumbers stats={stats} />;
}

async function WaitingApprovals() {
  await connection();
  const pending = await loadOrError(() => api.listApprovals("pending"));
  if (pending instanceof ApiError) return <WaitingApprovalsError error={pending} />;
  return <WaitingApprovalsList approvals={pending} now={new Date()} />;
}
