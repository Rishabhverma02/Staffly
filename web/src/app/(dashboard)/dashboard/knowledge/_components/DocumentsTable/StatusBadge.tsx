"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { Badge } from "@/components/ui";
import type { DocumentStatus } from "@/lib/types";
import { Spinner } from "./DocumentsTable.styled";

/** Whether the AI can use a document yet. */
export function StatusBadge({ status }: { status: DocumentStatus }) {
  if (status === "indexed")
    return (
      <Badge tone="good">
        <CircleCheck aria-hidden /> Ready
      </Badge>
    );
  if (status === "processing")
    return (
      <Badge tone="accent">
        <Spinner aria-hidden /> Processing
      </Badge>
    );
  return (
    <Badge tone="critical">
      <CircleAlert aria-hidden /> Failed
    </Badge>
  );
}
