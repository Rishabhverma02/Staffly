// The documents in the knowledge base, with how each one was indexed.

import { CircleAlert, CircleCheck, FileText, FileType, Loader2, NotebookText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatBytes, timeAgo } from "@/lib/format";
import type { DocumentKind, DocumentStatus, KnowledgeDocument } from "@/lib/types";
import { DeleteDocumentButton } from "./knowledge-controls";

const kindIcon: Record<DocumentKind, typeof FileText> = {
  pdf: FileText,
  docx: FileType,
  text: NotebookText,
};

function StatusBadge({ status }: { status: DocumentStatus }) {
  if (status === "indexed")
    return (
      <Badge tone="good">
        <CircleCheck className="size-3" aria-hidden /> Ready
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

export function DocumentsTable({ documents, now }: { documents: KnowledgeDocument[]; now: string }) {
  const at = new Date(now);
  if (documents.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-sm text-muted">
        Nothing here yet. Add a brochure, price list or FAQ: until then the AI tells customers a team member will
        confirm details.
      </p>
    );
  }
  const passages = documents.reduce((n, d) => n + (d.status === "indexed" ? d.chunkCount : 0), 0);
  return (
    <>
      <div className="border-b border-border px-4 py-3 text-xs text-muted">
        {documents.length} {documents.length === 1 ? "document" : "documents"} ·{" "}
        <span className="tabular">{passages}</span> {passages === 1 ? "passage" : "passages"} the AI can search
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted">
            <th className="px-4 py-2.5 font-medium">Document</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
            <th className="px-4 py-2.5 text-right font-medium">Size</th>
            <th className="px-4 py-2.5 text-right font-medium">Passages</th>
            <th className="px-4 py-2.5 font-medium">Added</th>
            <th className="px-4 py-2.5">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {documents.map((d) => {
            const Icon = kindIcon[d.kind];
            return (
              <tr key={d.id} className="border-b border-border align-top last:border-0 hover:bg-subtle/60">
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-2">
                    <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                    {d.name}
                  </span>
                  {d.error && <p className="mt-1 pl-6 text-xs text-critical-text">{d.error}</p>}
                </td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={d.status} />
                </td>
                <td className="tabular px-4 py-2.5 text-right text-muted">{formatBytes(d.sizeBytes)}</td>
                <td className="tabular px-4 py-2.5 text-right">{d.status === "indexed" ? d.chunkCount : "—"}</td>
                <td className="px-4 py-2.5 text-muted">{timeAgo(d.createdAt, at)}</td>
                <td className="px-2 py-1.5 text-right">
                  <DeleteDocumentButton documentId={d.id} name={d.name} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
