import type { Metadata } from "next";
import { ApprovalQueue } from "@/components/approvals/approval-queue";
import { PageHeader } from "@/components/ui/page-header";
import { approvals, leads } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Approvals" };

export default function ApprovalsPage() {
  return (
    <>
      <PageHeader
        title="Approvals"
        description="Risky actions the AI is not allowed to take alone: discounts, refunds, off-hours bookings and outbound campaigns."
      />
      <ApprovalQueue approvals={approvals} leads={leads} />
    </>
  );
}
