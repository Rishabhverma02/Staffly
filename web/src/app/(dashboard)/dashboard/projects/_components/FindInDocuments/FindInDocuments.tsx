"use client";

import { FileSearch } from "lucide-react";
import { Button } from "@/components/ui";
import { Outcome } from "./FindInDocuments.styled";
import { useFindInDocuments } from "./useFindInDocuments";

/** Button that has the AI look for projects in the uploaded documents, then says what it found. */
export function FindInDocuments() {
  const { outcome, pending, find } = useFindInDocuments();
  return (
    <>
      <Button size="sm" disabled={pending} onClick={find}>
        <FileSearch aria-hidden /> {pending ? "Reading documents…" : "Find projects in documents"}
      </Button>
      {outcome && (
        <Outcome role={outcome.ok ? "status" : "alert"} $failed={!outcome.ok}>
          {outcome.ok ? outcome.result.detail : outcome.error}
        </Outcome>
      )}
    </>
  );
}
