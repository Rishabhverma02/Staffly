"use client";

import {
  AlertTriangle,
  CalendarClock,
  Check,
  CircleCheck,
  FlaskConical,
  IndianRupee,
  MessageSquareWarning,
  PenLine,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { AgentBadge } from "@/components/domain-badges";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { approveAction, rewriteAction, takeOverAction, type ActionResult } from "@/lib/actions";
import { timeAgo } from "@/lib/format";
import type { Approval, ApprovalDecision, ApprovalKind } from "@/lib/types";

export const kindMeta: Record<ApprovalKind, { label: string; Icon: typeof ShieldCheck }> = {
  discount: { label: "Discount", Icon: IndianRupee },
  payment: { label: "Price or payment", Icon: IndianRupee },
  commitment: { label: "Promise", Icon: ScrollText },
  complaint: { label: "Complaint", Icon: MessageSquareWarning },
  every_reply: { label: "Reply check", Icon: ShieldCheck },
};

export const riskTone: Record<Approval["risk"], Tone> = { low: "neutral", medium: "warning", high: "critical" };

const decisionMeta: Record<ApprovalDecision, { label: string; tone: Tone }> = {
  sent: { label: "Sent", tone: "good" },
  edited: { label: "Edited & sent", tone: "good" },
  rewrite: { label: "Sent back to the AI", tone: "accent" },
  taken_over: { label: "Taken over", tone: "warning" },
  superseded: { label: "Replaced", tone: "neutral" },
};

/** The replies waiting for the team, and the ones decided recently. */
export function ApprovalQueue({ pending, decided, now }: { pending: Approval[]; decided: Approval[]; now: string }) {
  const at = new Date(now);
  return (
    <div className="space-y-8">
      <section aria-labelledby="pending-h">
        <h2 id="pending-h" className="mb-3 text-sm font-semibold">
          Waiting for you <span className="tabular font-normal text-muted">· {pending.length}</span>
        </h2>
        {pending.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted">All caught up. No reply is waiting.</Card>
        ) : (
          <ul className="space-y-3">
            {pending.map((a) => (
              <li key={a.id}>
                <PendingCard approval={a} at={at} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {decided.length > 0 && (
        <section aria-labelledby="decided-h">
          <h2 id="decided-h" className="mb-3 text-sm font-semibold">
            Recently decided
          </h2>
          <Card>
            <ul className="divide-y divide-border">
              {decided.map((a) => (
                <li key={a.id}>
                  <DecidedRow approval={a} at={at} />
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </div>
  );
}

function Header({ approval: a, at }: { approval: Approval; at: Date }) {
  const { label, Icon } = kindMeta[a.kind];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge>
        <Icon className="size-3" aria-hidden /> {label}
      </Badge>
      {a.risk !== "low" && (
        <Badge tone={riskTone[a.risk]}>
          <AlertTriangle className="size-3" aria-hidden /> {a.risk} risk
        </Badge>
      )}
      <AgentBadge agent={a.requestedBy} />
      {a.isTest && (
        <Badge>
          <FlaskConical className="size-3" aria-hidden /> Test chat
        </Badge>
      )}
      <span className="ml-auto text-xs text-muted">
        <Link
          href={a.isTest ? `/test-chat?c=${a.conversationId}` : `/inbox?c=${a.conversationId}`}
          className="hover:underline"
        >
          {a.leadName}
        </Link>{" "}
        · {timeAgo(a.createdAt, at)}
      </span>
    </div>
  );
}

function PendingCard({ approval: a, at }: { approval: Approval; at: Date }) {
  const [text, setText] = useState(a.draft);
  const [note, setNote] = useState("");
  const [rewriting, setRewriting] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const edited = text.trim() !== a.draft.trim();

  function act(action: () => Promise<ActionResult>) {
    startTransition(async () => setResult(await action()));
  }
  function send() {
    const form = new FormData();
    form.set("text", text);
    act(() => approveAction(a.id, a.draft, null, form));
  }
  function rewrite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    act(() => rewriteAction(a.id, null, new FormData(event.currentTarget)));
  }

  return (
    <Card className="p-5">
      <Header approval={a} at={at} />
      <p className="mt-3 font-medium">{a.summary}</p>
      <p className="mt-1 text-sm text-muted">{a.reason}</p>

      {a.context.length > 0 && (
        <ol aria-label="The chat so far" className="mt-3 space-y-1.5 rounded-lg bg-bg p-3">
          {a.context.map((m, i) => (
            <li key={i} className={m.role === "customer" ? "flex justify-start" : "flex justify-end"}>
              <span
                className={
                  m.role === "customer"
                    ? "max-w-[80%] rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm"
                    : "max-w-[80%] rounded-lg bg-accent-soft px-2.5 py-1.5 text-sm"
                }
              >
                <span className="sr-only">{m.role === "customer" ? "Customer: " : "Sent: "}</span>
                {m.text}
              </span>
            </li>
          ))}
        </ol>
      )}

      <label htmlFor={`draft-${a.id}`} className="mt-4 block text-xs font-medium text-muted">
        The AI&apos;s reply. Edit it before sending if you like.
      </label>
      <textarea
        id={`draft-${a.id}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={Math.min(8, Math.max(3, Math.ceil(text.length / 80)))}
        maxLength={4096}
        className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
      />
      {a.visit && (
        <p className="mt-2 flex items-center gap-1.5 text-sm">
          <CalendarClock className="size-4 text-muted" aria-hidden />
          <span className="text-muted">Sending it also does this:</span> {a.visit}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" size="sm" onClick={send} disabled={pending || !text.trim()}>
          {edited ? <PenLine className="size-3.5" /> : <Check className="size-3.5" />}
          {edited ? "Send my version" : "Approve & send"}
        </Button>
        <Button size="sm" onClick={() => setRewriting((r) => !r)} disabled={pending} aria-expanded={rewriting}>
          <RotateCcw className="size-3.5" /> Ask the AI to rewrite
        </Button>
        <Button variant="danger" size="sm" onClick={() => act(() => takeOverAction(a.id))} disabled={pending}>
          <UserRound className="size-3.5" /> Take over
        </Button>
      </div>

      {rewriting && (
        <form onSubmit={rewrite} className="mt-3 flex gap-2">
          <label htmlFor={`note-${a.id}`} className="sr-only">
            What should the AI change?
          </label>
          <input
            id={`note-${a.id}`}
            name="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
            autoComplete="off"
            placeholder="What should the AI change? e.g. Offer 1% if they book this month"
            className="h-8 flex-1 rounded-lg border border-border bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
          <Button type="submit" size="sm" variant="primary" disabled={pending || !note.trim()}>
            Rewrite
          </Button>
        </form>
      )}
      {pending && <p className="mt-2 text-xs text-muted">Working…</p>}
      {result && !result.ok && (
        <p role="alert" className="mt-2 text-sm text-critical-text">
          {result.error}
        </p>
      )}
    </Card>
  );
}

function DecidedRow({ approval: a, at }: { approval: Approval; at: Date }) {
  const decision = decisionMeta[a.decision ?? "sent"];
  return (
    <div className="px-5 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <CircleCheck className="size-4 text-muted" aria-hidden />
        <span className="flex-1">
          {a.summary} <span className="text-muted">· {a.leadName}</span>
        </span>
        <Badge tone={decision.tone}>{decision.label}</Badge>
        <span className="text-xs text-muted">{a.decidedAt ? timeAgo(a.decidedAt, at) : ""}</span>
      </div>
      {a.decision === "edited" && (
        <dl className="mt-2 grid gap-1 pl-6 text-xs">
          <dt className="text-muted">The AI wrote</dt>
          <dd className="line-through decoration-muted">{a.draft}</dd>
          <dt className="mt-1 text-muted">Sent instead</dt>
          <dd>{a.finalText}</dd>
        </dl>
      )}
      {a.decision === "rewrite" && a.note && (
        <p className="mt-1 pl-6 text-xs text-muted">Note to the AI: {a.note}</p>
      )}
    </div>
  );
}
