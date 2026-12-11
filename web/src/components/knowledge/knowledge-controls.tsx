"use client";

// Adding to the knowledge base (upload a file or paste text), removing a document, and checking what
// the AI would read for a question.

import { FileUp, Search, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  addTextDocumentAction,
  deleteDocumentAction,
  searchKnowledgeAction,
  uploadDocumentAction,
  type ActionResult,
  type SearchResult,
  type UploadResult,
} from "@/lib/actions";
import { formatBytes } from "@/lib/format";
import { MAX_UPLOAD_BYTES, UPLOAD_EXTENSIONS } from "@/lib/knowledge";
import { cn } from "@/lib/utils";

const field =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-accent";
const labelClass = "block text-xs text-muted";

function Feedback({ result, done }: { result: ActionResult | UploadResult | null; done: React.ReactNode }) {
  if (!result) return null;
  return result.ok ? (
    <p role="status" className="text-xs text-muted">
      {done}
    </p>
  ) : (
    <p role="alert" className="text-xs text-critical-text">
      {result.error}
    </p>
  );
}

export function UploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const tooBig = file !== null && file.size > MAX_UPLOAD_BYTES;

  function choose(files: FileList | null) {
    setResult(null);
    setFile(files?.[0] ?? null);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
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

  return (
    <form onSubmit={onSubmit} aria-label="Upload a file" className="space-y-3">
      <label
        htmlFor={`${id}-file`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-surface px-6 py-8 text-center hover:border-accent/50",
          dragging ? "border-accent" : "border-border",
        )}
      >
        <Upload className="size-6 text-muted" aria-hidden />
        <span className="mt-2 text-sm font-medium">
          {file ? file.name : "Drop a brochure, price list or FAQ here, or click to choose"}
        </span>
        <span className="mt-1 text-xs text-muted">
          {file
            ? formatBytes(file.size)
            : "PDF (with selectable text), Word (.docx) or text files, up to 10 MB"}
        </span>
        <input
          ref={input}
          id={`${id}-file`}
          name="file"
          type="file"
          accept={UPLOAD_EXTENSIONS.join(",")}
          className="sr-only"
          onChange={(e) => choose(e.target.files)}
        />
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="sm" disabled={!file || tooBig || pending}>
          <FileUp className="size-3.5" aria-hidden /> {pending ? "Reading and indexing…" : "Upload"}
        </Button>
        {tooBig ? (
          <p role="alert" className="text-xs text-critical-text">
            The file is larger than 10 MB.
          </p>
        ) : (
          <Feedback result={result} done={<UploadDone found={result?.ok ? result.projectsFound : []} />} />
        )}
      </div>
    </form>
  );
}

function UploadDone({ found }: { found: string[] }) {
  if (!found.length) return <>Added. The AI can use it from the next message.</>;
  return (
    <>
      Added. Found {found.length === 1 ? "a project" : `${found.length} projects`} in it: {found.join(", ")}.{" "}
      <Link href="/dashboard/projects" className="font-medium text-accent hover:underline">
        Check the details
      </Link>{" "}
      before the AI suggests {found.length === 1 ? "it" : "them"}.
    </>
  );
}

export function AddTextForm() {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const outcome = await addTextDocumentAction(null, data);
      setResult(outcome);
      if (outcome.ok) form.reset(); // keep what was typed if it failed
    });
  }

  return (
    <form onSubmit={onSubmit} aria-label="Add text" className="space-y-3">
      <label className={labelClass} htmlFor={`${id}-name`}>
        Title
        <input
          id={`${id}-name`}
          name="name"
          required
          maxLength={300}
          placeholder="FAQ, Payment plan, Office timings…"
          className={cn(field, "h-9")}
        />
      </label>
      <label className={labelClass} htmlFor={`${id}-text`}>
        Text
        <textarea
          id={`${id}-text`}
          name="text"
          required
          rows={6}
          placeholder={"Q: Is a home loan available?\nA: Yes, approved by SBI, HDFC and ICICI."}
          className={cn(field, "py-2")}
        />
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Adding…" : "Add text"}
        </Button>
        <Feedback result={result} done="Added. The AI can use it from the next message." />
      </div>
    </form>
  );
}

export function DeleteDocumentButton({ documentId, name }: { documentId: string; name: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onClick() {
    if (!window.confirm(`Remove “${name}”? The AI will stop using it right away.`)) return;
    startTransition(async () => {
      const outcome = await deleteDocumentAction(documentId);
      setError(outcome.ok ? null : outcome.error);
    });
  }

  return (
    <span className="inline-flex items-center gap-2">
      {error && (
        <span role="alert" className="text-xs text-critical-text">
          {error}
        </span>
      )}
      <Button variant="ghost" size="sm" onClick={onClick} disabled={pending} aria-label={`Remove ${name}`}>
        <Trash2 className="size-3.5" aria-hidden />
      </Button>
    </span>
  );
}

export function TryQuestion() {
  const [outcome, setOutcome] = useState<SearchResult | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => setOutcome(await searchKnowledgeAction(null, data)));
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} aria-label="Try a question" className="flex items-end gap-2">
        <label className={cn(labelClass, "flex-1")} htmlFor={`${id}-query`}>
          A customer&apos;s question
          <input
            id={`${id}-query`}
            name="query"
            required
            maxLength={500}
            placeholder="Possession kab tak milega?"
            className={cn(field, "h-9")}
          />
        </label>
        <Button type="submit" size="md" disabled={pending}>
          <Search className="size-3.5" aria-hidden /> {pending ? "Searching…" : "Search"}
        </Button>
      </form>

      {outcome && !outcome.ok && (
        <p role="alert" className="text-xs text-critical-text">
          {outcome.error}
        </p>
      )}
      {outcome?.ok && (
        <div aria-label="What the AI would read" role="region" className="space-y-2">
          <p className="text-xs text-muted">{outcome.result.detail}</p>
          {outcome.result.passages.map((p, i) => (
            <figure key={`${p.documentId}-${i}`} className="rounded-lg border border-border bg-surface p-3">
              <figcaption className="text-xs font-medium">
                [{i + 1}] {p.documentName}
              </figcaption>
              <p className="mt-1 line-clamp-4 whitespace-pre-line text-sm text-muted">{p.text}</p>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
