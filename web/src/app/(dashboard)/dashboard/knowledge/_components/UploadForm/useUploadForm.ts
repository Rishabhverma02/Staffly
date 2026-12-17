"use client";

import { useRef, useState, useTransition, type DragEvent, type FormEvent } from "react";
import { uploadDocumentAction, type UploadResult } from "@/lib/actions";
import { MAX_UPLOAD_BYTES } from "@/lib/knowledge";

/** The chosen file (picked or dropped), whether it is too big, and uploading it. */
export function useUploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const tooBig = file !== null && file.size > MAX_UPLOAD_BYTES;

  function choose(files: FileList | null) {
    setResult(null);
    setFile(files?.[0] ?? null);
  }

  const drop = {
    onDragOver(e: DragEvent) {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop(e: DragEvent) {
      e.preventDefault();
      setDragging(false);
      choose(e.dataTransfer.files);
    },
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    const data = new FormData();
    data.append("file", file);
    startTransition(async () => {
      const outcome = await uploadDocumentAction(null, data);
      setResult(outcome);
      if (outcome.ok) {
        setFile(null);
        if (input.current) input.current.value = "";
      }
    });
  }

  return { file, tooBig, dragging, drop, choose, input, result, pending, submit };
}
