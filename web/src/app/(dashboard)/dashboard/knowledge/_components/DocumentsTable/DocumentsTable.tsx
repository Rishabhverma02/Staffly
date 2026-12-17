// The documents in the knowledge base, with how each one was indexed.

import { FileText, FileType, NotebookText } from "lucide-react";
import { DataTable, Td, Th, VisuallyHidden } from "@/components/ui";
import { formatBytes, timeAgo } from "@/lib/format";
import type { DocumentKind, KnowledgeDocument } from "@/lib/types";
import { searchablePassages } from "../knowledge.utils";
import { DeleteDocumentButton } from "./DeleteDocumentButton";
import { ActionCell, DocumentError, DocumentName, DocumentRow, Empty, Summary } from "./DocumentsTable.styled";
import { StatusBadge } from "./StatusBadge";

const kindIcon: Record<DocumentKind, typeof FileText> = {
  pdf: FileText,
  docx: FileType,
  text: NotebookText,
};

export function DocumentsTable({ documents, now }: { documents: KnowledgeDocument[]; now: string }) {
  const at = new Date(now);
  if (documents.length === 0) {
    return (
      <Empty>
        Nothing here yet. Add a brochure, price list or FAQ: until then the AI tells customers a team member will
        confirm details.
      </Empty>
    );
  }
  const passages = searchablePassages(documents);
  return (
    <>
      <Summary>
        {documents.length} {documents.length === 1 ? "document" : "documents"} ·{" "}
        <span className="tabular">{passages}</span> {passages === 1 ? "passage" : "passages"} the AI can search
      </Summary>
      <DataTable>
        <thead>
          <tr>
            <th>Document</th>
            <th>Status</th>
            <Th $align="right">Size</Th>
            <Th $align="right">Passages</Th>
            <th>Added</th>
            <th>
              <VisuallyHidden>Actions</VisuallyHidden>
            </th>
          </tr>
        </thead>
        <tbody>
          {documents.map((d) => {
            const Icon = kindIcon[d.kind];
            return (
              <DocumentRow key={d.id}>
                <td>
                  <DocumentName>
                    <Icon aria-hidden />
                    {d.name}
                  </DocumentName>
                  {d.error && <DocumentError>{d.error}</DocumentError>}
                </td>
                <td>
                  <StatusBadge status={d.status} />
                </td>
                <Td $align="right" $muted className="tabular">
                  {formatBytes(d.sizeBytes)}
                </Td>
                <Td $align="right" className="tabular">
                  {d.status === "indexed" ? d.chunkCount : "—"}
                </Td>
                <Td $muted>{timeAgo(d.createdAt, at)}</Td>
                <ActionCell>
                  <DeleteDocumentButton documentId={d.id} name={d.name} />
                </ActionCell>
              </DocumentRow>
            );
          })}
        </tbody>
      </DataTable>
    </>
  );
}
