import { Play } from "lucide-react";
import type { Metadata } from "next";
import { Button, PageHeader } from "@/components/ui";
import { evalRuns } from "@/lib/mock-data";
import { EvalsView } from "./_components";

export const metadata: Metadata = { title: "Evals" };

export default function EvalsPage() {
  return (
    <>
      <PageHeader
        title="Evals"
        description="A fixed set of test conversations runs against every prompt change, in CI and on demand."
        actions={
          <Button size="sm" variant="primary">
            <Play /> Run eval suite
          </Button>
        }
      />
      <EvalsView runs={evalRuns} />
    </>
  );
}
