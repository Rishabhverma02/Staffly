// The test chat: you write as a customer and watch the AI answer, through the same pipeline a real
// WhatsApp message takes. Server-rendered; the open chat is in the URL (?c=…).

import { FlaskConical } from "lucide-react";
import {
  Banner,
  ChatFrame,
  ChatRowLink,
  ColumnPlaceholder,
  ConversationActions,
  ListColumn,
  ListToolbar,
  MessageItem,
  MessageList,
  MessagesScroller,
  ReplyForm,
  ScrollList,
  SidePanel,
  ThreadColumn,
  ThreadEmpty,
  ThreadHeader,
  ThreadHeaderEnd,
  ThreadTitle,
} from "@/components/conversation";
import { LanguageBadge } from "@/components/domain-badges";
import { RowHead, RowPreview, RowTime, RowTitle } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import type { AgentRun, Approval, Conversation, ConversationDetail, Lead } from "@/lib/types";
import { pausedNote } from "./content";
import { LastRun } from "./LastRun";
import { Learned } from "./Learned";
import { TeamQuestion } from "./TeamQuestion";
import { DeleteTestChatButton, StartTestChatButton } from "./TestChatButtons";
import { TestChatComposer } from "./TestChatComposer";
import { EmptyCard, EmptyText, EmptyTitle, TeamReply, TeamReplyLabel } from "./TestChatView.styled";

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
  if (chats.length === 0 && !selected) {
    return (
      <EmptyCard>
        <FlaskConical aria-hidden />
        <div>
          <EmptyTitle>Try the AI before your customers do</EmptyTitle>
          <EmptyText>
            Write as a customer and see how the AI replies, step by step. Test chats never show up in your leads,
            inbox or numbers.
          </EmptyText>
        </div>
        <StartTestChatButton variant="primary" />
      </EmptyCard>
    );
  }

  const at = new Date(now);
  return (
    <ChatFrame $list={240} $side={300}>
      <ListColumn>
        <ListToolbar>
          <StartTestChatButton />
        </ListToolbar>
        <ScrollList aria-label="Test chats">
          {chats.map((c, i) => (
            <li key={c.id}>
              <ChatRowLink
                href={`/dashboard/test-chat?c=${c.id}`}
                aria-current={c.id === selected?.id ? "true" : undefined}
              >
                <RowHead>
                  <RowTitle>Test chat {chats.length - i}</RowTitle>
                  <RowTime>{timeAgo(c.updatedAt, at)}</RowTime>
                </RowHead>
                <RowPreview>{c.lastMessage?.text ?? "No messages yet"}</RowPreview>
              </ChatRowLink>
            </li>
          ))}
        </ScrollList>
      </ListColumn>

      {selected ? (
        <Thread chat={selected} question={question} />
      ) : (
        <ColumnPlaceholder>Select a test chat</ColumnPlaceholder>
      )}

      <SidePanel aria-label="Last run">
        {lead && <Learned lead={lead} />}
        <LastRun run={lastRun} />
      </SidePanel>
    </ChatFrame>
  );
}

/** The open test chat, from the customer's side: your messages are on the right. */
function Thread({ chat, question }: { chat: ConversationDetail; question: Approval | null }) {
  const note = pausedNote[chat.status];
  return (
    <ThreadColumn>
      <ThreadHeader>
        <ThreadTitle>You are the customer</ThreadTitle>
        {chat.language && <LanguageBadge language={chat.language} />}
        <ThreadHeaderEnd>
          <ConversationActions conversationId={chat.id} status={chat.status} />
          <DeleteTestChatButton conversationId={chat.id} />
        </ThreadHeaderEnd>
      </ThreadHeader>
      {note && <Banner $tone="warning">{note}</Banner>}
      <MessagesScroller>
        <MessageList aria-label="Messages">
          {chat.messages.map((m) => (
            <MessageItem key={m.id} message={m} customerSide="right" />
          ))}
          {question && <TeamQuestion approval={question} />}
          {chat.messages.length === 0 && <ThreadEmpty>Send a message, or pick one of the examples below.</ThreadEmpty>}
        </MessageList>
      </MessagesScroller>
      {chat.status !== "ai_handling" && chat.status !== "closed" && (
        <TeamReply>
          <TeamReplyLabel>Reply as the team</TeamReplyLabel>
          <ReplyForm key={chat.id} conversationId={chat.id} label="Reply as the team" />
        </TeamReply>
      )}
      <TestChatComposer key={chat.id} conversationId={chat.id} aiPaused={chat.status !== "ai_handling"} />
    </ThreadColumn>
  );
}
