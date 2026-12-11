// The test chat: you write as a customer and watch the AI answer, through the same pipeline a real
// WhatsApp message takes. Server-rendered; the open chat is in the URL (?c=…).

import { Activity, FlaskConical, UsersRound } from "lucide-react";
import Link from "next/link";
import { LanguageBadge, ScoreBadge, StageBadge } from "@/components/domain-badges";
import { ConversationActions } from "@/components/inbox/conversation-actions";
import { MessageItem } from "@/components/inbox/inbox-view";
import { ReplyForm } from "@/components/inbox/reply-form";
import { runStatusMeta } from "@/components/traces/trace-viewer";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { timeAgo } from "@/lib/format";
import { activeTemplate } from "@/lib/template";
import type { AgentRun, Approval, Conversation, ConversationDetail, Lead } from "@/lib/types";
import { cn, formatMs } from "@/lib/utils";
import { DeleteTestChatButton, StartTestChatButton, TestChatComposer } from "./test-chat-controls";

const pausedNote: Record<Conversation["status"], string | null> = {
  ai_handling: null,
  needs_human:
    "The AI handed this chat to a person, so it won't reply. Start a new test chat, or take over and then hand it back to the AI.",
  human_handling: "You took over this chat, so the AI won't reply. Hand it back to the AI to keep testing.",
  closed: "This chat is closed, so the AI won't reply. Reopen it to keep testing.",
};

export function TestChatView({
  chats,
  selected,
  lead = null,
  lastRun,
  now,
  question = null,
}: {
  chats: Conversation[];
  selected: ConversationDetail | null;
  lead?: Lead | null;
  lastRun: AgentRun | null;
  now: string;
  /** This chat's question waiting for the team in Approvals, if any. */
  question?: Approval | null;
}) {
  const at = new Date(now);
  if (chats.length === 0 && !selected) {
    return (
      <Card className="flex flex-col items-center gap-3 p-10 text-center">
        <FlaskConical className="size-8 text-muted" aria-hidden />
        <div>
          <p className="font-medium">Try the AI before your customers do</p>
          <p className="mt-1 text-sm text-muted">
            Write as a customer and see how the AI replies, step by step. Test chats never show up in your
            leads, inbox or numbers.
          </p>
        </div>
        <StartTestChatButton variant="primary" />
      </Card>
    );
  }

  const note = selected ? pausedNote[selected.status] : null;
  return (
    <Card className="grid h-[calc(100vh-11rem)] min-h-[560px] grid-cols-1 overflow-hidden md:grid-cols-[240px_1fr] xl:grid-cols-[240px_1fr_300px]">
      {/* Test chats */}
      <div className="flex min-h-0 flex-col border-b border-border md:border-r md:border-b-0">
        <div className="border-b border-border p-2">
          <StartTestChatButton />
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto" aria-label="Test chats">
          {chats.map((c, i) => (
            <li key={c.id}>
              <Link
                href={`/dashboard/test-chat?c=${c.id}`}
                aria-current={c.id === selected?.id ? "true" : undefined}
                className={cn(
                  "block border-b border-border px-4 py-3",
                  c.id === selected?.id ? "bg-subtle" : "hover:bg-subtle/60",
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="flex-1 truncate text-sm font-medium">Test chat {chats.length - i}</span>
                  <span className="text-[11px] text-muted">{timeAgo(c.updatedAt, at)}</span>
                </div>
                <p className="mt-1 truncate text-xs text-muted">{c.lastMessage?.text ?? "No messages yet"}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Thread, from the customer's side */}
      {selected ? (
        <div className="flex min-h-0 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
            <p className="font-medium">You are the customer</p>
            {selected.language && <LanguageBadge language={selected.language} />}
            <div className="ml-auto flex items-center gap-2">
              <ConversationActions conversationId={selected.id} status={selected.status} />
              <DeleteTestChatButton conversationId={selected.id} />
            </div>
          </div>
          {note && <p className="border-b border-border bg-warning-soft px-5 py-2 text-xs text-warning-text">{note}</p>}
          <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto bg-bg">
            <ol className="space-y-4 px-5 py-5" aria-label="Messages">
              {selected.messages.map((m) => (
                <MessageItem key={m.id} message={m} customerSide="right" />
              ))}
              {question && <TeamQuestion approval={question} />}
              {selected.messages.length === 0 && (
                <li className="text-center text-xs text-muted">Send a message, or pick one of the examples below.</li>
              )}
            </ol>
          </div>
          {selected.status !== "ai_handling" && selected.status !== "closed" && (
            <div className="bg-subtle/40">
              <p className="px-3 pt-2 text-xs font-medium text-muted">Reply as the team</p>
              <ReplyForm key={selected.id} conversationId={selected.id} label="Reply as the team" />
            </div>
          )}
          <TestChatComposer key={selected.id} conversationId={selected.id} aiPaused={selected.status !== "ai_handling"} />
        </div>
      ) : (
        <div className="flex items-center justify-center text-sm text-muted">Select a test chat</div>
      )}

      {/* What the AI did for the last message */}
      <aside aria-label="Last run" className="hidden min-h-0 overflow-y-auto border-l border-border p-5 xl:block">
        {lead && <Learned lead={lead} />}
        <LastRun run={lastRun} />
      </aside>
    </Card>
  );
}

/** The customer asked something only the team can answer: it waits in Approvals. */
export function TeamQuestion({ approval }: { approval: Approval }) {
  return (
    <li className="flex justify-center">
      <p className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-dashed border-warning bg-warning-soft/40 px-3 py-1 text-xs text-warning-text">
        <UsersRound className="size-3.5" aria-hidden /> Asked the team: {approval.summary.toLowerCase()}.
        <Link href="/dashboard/approvals" className="text-accent hover:underline">
          Answer it in Approvals
        </Link>
      </p>
    </li>
  );
}

/** What the AI has learned about the test customer so far: saved to the lead as it would be for real. */
export function Learned({ lead }: { lead: Lead }) {
  return (
    <section aria-label="What the AI learned" className="mb-6 border-b border-border pb-5">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-sm font-medium">What the AI learned</p>
        <StageBadge stage={lead.stage} />
        <ScoreBadge score={lead.score} />
      </div>
      <dl className="mt-3 space-y-1.5 text-sm">
        {activeTemplate.qualificationFields.map((f) => (
          <div key={f.key} className="flex justify-between gap-3">
            <dt className="text-muted">{f.label}</dt>
            <dd className={cn("text-right", !lead.qualification[f.key] && "text-muted italic")}>
              {lead.qualification[f.key] ?? "Not yet"}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Interested in</dt>
          <dd className={cn("text-right", !lead.interests.length && "text-muted italic")}>
            {lead.interests.length ? lead.interests.join(", ") : "Not yet"}
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function LastRun({ run }: { run: AgentRun | null }) {
  if (!run) {
    return (
      <p className="text-sm text-muted">
        After you send a message, the steps the AI took show here: safety check, routing, the knowledge base search, project matching and the agent that replied.
      </p>
    );
  }
  const status = runStatusMeta[run.status];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-sm font-medium">Last message</p>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted">Intent</dt>
          <dd>{run.intent ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Agent</dt>
          <dd>{run.agent ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Latency</dt>
          <dd className="tabular">{formatMs(run.totalMs)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Steps</dt>
          <dd className="tabular">{run.steps.length}</dd>
        </div>
      </dl>
      <ol className="space-y-2" aria-label="Steps">
        {run.steps.map((s, i) => (
          <li key={`${s.name}-${i}`} className="text-sm">
            <p className="flex items-center gap-2">
              <span className="font-mono text-[13px]">{s.name}</span>
              {s.status === "blocked" && <Badge tone="warning">Blocked</Badge>}
              <span className="tabular ml-auto text-xs text-muted">{formatMs(s.durationMs)}</span>
            </p>
            <p className="text-xs text-muted">{s.detail}</p>
          </li>
        ))}
      </ol>
      {run.error && (
        <p role="alert" className="text-sm text-critical-text">
          {run.error}
        </p>
      )}
      <Link href={`/dashboard/traces?t=${run.id}`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
        <Activity className="size-3.5" aria-hidden /> Open the full trace
      </Link>
    </div>
  );
}
