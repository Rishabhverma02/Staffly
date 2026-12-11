"use client";

import {
  AlertTriangle,
  CircleCheck,
  CircleHelp,
  FlaskConical,
  IndianRupee,
  MessageSquareWarning,
  ScrollText,
  Send,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { answerAction, dismissAction, takeOverAction, type ActionResult } from "@/lib/actions";
import { timeAgo } from "@/lib/format";
import type { Approval, ApprovalDecision, ApprovalKind } from "@/lib/types";

export const kindMeta: Record<ApprovalKind, { label: string; Icon: typeof ShieldCheck; example: string }> = {
  discount: { label: "Discount", Icon: IndianRupee, example: "We're giving 10% off to the first 10 buyers" },
  payment: { label: "Price or payment", Icon: IndianRupee, example: "Yes, a 20:80 payment plan is available" },
  commitment: { label: "Promise", Icon: ScrollText, example: "Possession is planned for March 2027" },
  complaint: { label: "Complaint", Icon: MessageSquareWarning, example: "Sorry about that, we'll fix it today" },
  question: { label: "Question", Icon: CircleHelp, example: "Yes, pets are allowed in the society" },
  every_reply: { label: "Reply check", Icon: ShieldCheck, example: "" }, // older history only
};

export const riskTone: Record<Approval["risk"], Tone> = { low: "neutral", medium: "warning", high: "critical" };

const decisionMeta: Record<ApprovalDecision, { label: string; tone: Tone }> = {
  answered: { label: "Answered", tone: "good" },
  taken_over: { label: "Taken over", tone: "warning" },
  dismissed: { label: "No answer needed", tone: "neutral" },
  // From the first version, when Approvals held AI replies before sending them
  sent: { label: "Sent", tone: "good" },
  edited: { label: "Edited & sent", tone: "good" },
  rewrite: { label: "Sent back to the AI", tone: "accent" },
  superseded: { label: "Replaced", tone: "neutral" },
};

/** Questions only the team can answer, and the ones dealt with recently. */
export function ApprovalQueue({ pending, decided, now }: { pending: Approval[]; decided: Approval[]; now: string }) {
  const at = new Date(now);
  return (
    <div className="space-y-8">
      <section aria-labelledby="pending-h">
        <h2 id="pending-h" className="mb-3 text-sm font-semibold">
          Waiting for you <span className="tabular font-normal text-muted">· {pending.length}</span>
        </h2>
        {pending.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted">All caught up. No customer is waiting on you.</Card>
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

/** The chat a question belongs to: test chats live in Test chat, real ones in the inbox. */
function chatHref(a: Approval): string {
  return a.isTest ? `/dashboard/test-chat?c=${a.conversationId}` : `/dashboard/inbox?c=${a.conversationId}`;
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
      {a.isTest && (
        <Badge>
          <FlaskConical className="size-3" aria-hidden /> Test chat
        </Badge>
      )}
      <span className="ml-auto text-xs text-muted">
        <Link href={chatHref(a)} className="hover:underline">
          {a.leadName}
        </Link>{" "}
        · {timeAgo(a.createdAt, at)}
      </span>
    </div>
  );
}

const speaker = { customer: "Customer", agent: "AI", human: "Team" } as const;

function PendingCard({ approval: a, at }: { approval: Approval; at: Date }) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const example = kindMeta[a.kind].example;

  function act(action: () => Promise<ActionResult>) {
    startTransition(async () => setResult(await action()));
  }
  function send() {
    if (!answer.trim() || pending) return;
    const form = new FormData();
    form.set("answer", answer);
    act(() => answerAction(a.id, null, form));
  }

  return (
    <Card className="p-5">
      <Header approval={a} at={at} />
      <p className="mt-3 font-medium">{a.summary}</p>
      <p className="mt-1 text-sm text-muted">
        The AI told them the team will get back to them, and is carrying on with the chat.
      </p>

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
                <span className="sr-only">{speaker[m.role]}: </span>
                {m.role === "human" && (
                  <span aria-hidden className="mr-1.5 text-xs font-medium text-accent">
                    Team
                  </span>
                )}
                {m.text}
              </span>
            </li>
          ))}
        </ol>
      )}

      <label htmlFor={`answer-${a.id}`} className="mt-4 block text-xs font-medium text-muted">
        Your answer
      </label>
      <textarea
        id={`answer-${a.id}`}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        onKeyDown={(e) => {
          // Enter sends, Shift+Enter starts a new line
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
        rows={2}
        maxLength={4096}
        placeholder={example ? `e.g. ${example}` : undefined}
        className="mt-1 block w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent"
      />
      <p className="mt-1 text-xs text-muted">
        Sent to {a.leadName} as a message from your team. The AI remembers it and carries on from there.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" size="sm" onClick={send} disabled={pending || !answer.trim()}>
          <Send className="size-3.5" /> Send answer
        </Button>
        <Button size="sm" onClick={() => act(() => takeOverAction(a.id))} disabled={pending}>
          <UserRound className="size-3.5" /> Take over
        </Button>
        <Button variant="ghost" size="sm" onClick={() => act(() => dismissAction(a.id))} disabled={pending}>
          <X className="size-3.5" /> No answer needed
        </Button>
      </div>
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
  const decision = decisionMeta[a.decision ?? "answered"];
  return (
    <div className="px-5 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <CircleCheck className="size-4 text-muted" aria-hidden />
        <span className="flex-1">
          {a.summary} ·{" "}
          <Link href={chatHref(a)} className="text-muted hover:text-accent hover:underline">
            {a.leadName}
          </Link>
        </span>
        <Badge tone={decision.tone}>{decision.label}</Badge>
        <span className="text-xs text-muted">{a.decidedAt ? timeAgo(a.decidedAt, at) : ""}</span>
      </div>
      {a.decision === "answered" && (
        <dl className="mt-2 grid gap-1 pl-6 text-xs">
          {a.question && (
            <>
              <dt className="text-muted">They asked</dt>
              <dd>{a.question}</dd>
            </>
          )}
          <dt className="mt-1 text-muted">Your team answered</dt>
          <dd>{a.finalText}</dd>
        </dl>
      )}
      {a.decision === "edited" && (
        <dl className="mt-2 grid gap-1 pl-6 text-xs">
          <dt className="text-muted">The AI wrote</dt>
          <dd className="line-through decoration-muted">{a.draft}</dd>
          <dt className="mt-1 text-muted">Sent instead</dt>
          <dd>{a.finalText}</dd>
        </dl>
      )}
    </div>
  );
}
