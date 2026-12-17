"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { deleteDocumentAction } from "@/lib/actions";
import { DeleteError, DeleteWrap } from "./DocumentsTable.styled";

/** Removes a document after asking. The AI stops using it at once. */
export function DeleteDocumentButton({ documentId, name }: { documentId: string; name: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function remove() {
    if (!window.confirm(`Remove “${name}”? The AI will stop using it right away.`)) return;
    startTransition(async () => {
      const outcome = await deleteDocumentAction(documentId);
      setError(outcome.ok ? null : outcome.error);
    });
  }

  return (
    <DeleteWrap>
      {error && <DeleteError role="alert">{error}</DeleteError>}
      <Button variant="ghost" size="sm" onClick={remove} disabled={pending} aria-label={`Remove ${name}`}>
        <Trash2 aria-hidden />
      </Button>
    </DeleteWrap>
  );
}
