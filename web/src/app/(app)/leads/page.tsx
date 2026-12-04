import { Download, Plus } from "lucide-react";
import type { Metadata } from "next";
import { LeadsView } from "@/components/leads/leads-view";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { leads } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Leads" };

export default function LeadsPage() {
  return (
    <>
      <PageHeader
        title="Leads"
        description="Every lead from every source, qualified and moved through the pipeline by the AI."
        actions={
          <>
            <Button size="sm">
              <Download className="size-3.5" /> Export
            </Button>
            <Button size="sm" variant="primary">
              <Plus className="size-3.5" /> Add lead
            </Button>
          </>
        }
      />
      <LeadsView leads={leads} />
    </>
  );
}
