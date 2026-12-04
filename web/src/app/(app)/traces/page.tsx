import type { Metadata } from "next";
import { TraceViewer } from "@/components/traces/trace-viewer";
import { PageHeader } from "@/components/ui/page-header";
import { traces } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Agent traces" };

export default function TracesPage() {
  return (
    <>
      <PageHeader
        title="Agent traces"
        description="Every step the AI took for a message: guardrails, routing, LLM calls, retrieval and tools, with time and cost."
      />
      <TraceViewer traces={traces} />
    </>
  );
}
