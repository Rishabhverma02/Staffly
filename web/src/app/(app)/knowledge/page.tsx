import { CircleAlert, FileSpreadsheet, FileText, HelpCircle, Link2, Loader2, CircleCheck, Upload } from "lucide-react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { knowledgeDocs } from "@/lib/mock-data";
import type { KnowledgeDoc } from "@/lib/types";

export const metadata: Metadata = { title: "Knowledge base" };

const kindIcon: Record<KnowledgeDoc["kind"], typeof FileText> = {
  pdf: FileText,
  sheet: FileSpreadsheet,
  faq: HelpCircle,
  url: Link2,
};

function StatusBadge({ status }: { status: KnowledgeDoc["status"] }) {
  if (status === "indexed")
    return (
      <Badge tone="good">
        <CircleCheck className="size-3" aria-hidden /> Indexed
      </Badge>
    );
  if (status === "processing")
    return (
      <Badge tone="accent">
        <Loader2 className="size-3 animate-spin" aria-hidden /> Processing
      </Badge>
    );
  return (
    <Badge tone="critical">
      <CircleAlert className="size-3" aria-hidden /> Failed
    </Badge>
  );
}

export default function KnowledgePage() {
  const totalChunks = knowledgeDocs.reduce((n, d) => n + d.chunks, 0);
  return (
    <>
      <PageHeader
        title="Knowledge base"
        description="Brochures, price sheets and FAQs the AI answers from. Every answer cites its source."
        actions={
          <Button size="sm" variant="primary">
            <Upload className="size-3.5" /> Upload
          </Button>
        }
      />

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-10 text-center hover:border-accent/50">
        <Upload className="size-6 text-muted" aria-hidden />
        <span className="mt-2 text-sm font-medium">Drop PDFs, spreadsheets or FAQ files here</span>
        <span className="mt-1 text-xs text-muted">or paste a website link. Files are split, embedded and searchable in about a minute.</span>
        <input type="file" multiple className="sr-only" />
      </label>

      <Card className="mt-4 overflow-x-auto">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 text-xs text-muted">
          <span>
            {knowledgeDocs.length} sources · <span className="tabular">{totalChunks}</span> chunks
          </span>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted">
              <th className="px-4 py-2.5 font-medium">Source</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 text-right font-medium">Size</th>
              <th className="px-4 py-2.5 text-right font-medium">Chunks</th>
              <th className="px-4 py-2.5 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {knowledgeDocs.map((d) => {
              const Icon = kindIcon[d.kind];
              return (
                <tr key={d.id} className="border-b border-border last:border-0 hover:bg-subtle/60">
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2">
                      <Icon className="size-4 text-muted" aria-hidden />
                      {d.name}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="tabular px-4 py-2.5 text-right text-muted">{d.sizeKb ? `${d.sizeKb.toLocaleString("en-IN")} KB` : "—"}</td>
                  <td className="tabular px-4 py-2.5 text-right">{d.chunks || "—"}</td>
                  <td className="px-4 py-2.5 text-muted">{d.updated}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
