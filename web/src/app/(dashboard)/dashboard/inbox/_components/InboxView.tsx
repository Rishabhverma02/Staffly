// Server-rendered inbox: the URL holds the filter and the open conversation (?status=…&c=…), so links,
// the back button and refreshes all work. Only the reply box and status buttons run in the browser.

import {
  Banner,
  ChatFrame,
  ColumnPlaceholder,
  ConversationActions,
  MessageItem,
  MessageList,
  MessagesScroller,
  ReplyForm,
  ThreadColumn,
  ThreadEmpty,
  ThreadHeader,
  ThreadHeaderEnd,
  ThreadTitle,
} from "@/components/conversation";
import { ChannelBadge, LanguageBadge } from "@/components/domain-badges";
import { leadLabel } from "@/lib/format";
import type { Conversation, ConversationDetail, Lead } from "@/lib/types";
import { ConversationList } from "./ConversationList";
import { statusBanner, type InboxFilter } from "./inbox.utils";
import { LeadPanel } from "./LeadPanel";

export function InboxView({
  conversations,
  filter,
  selected,
  lead,
  now,
}: {
  conversations: Conversation[];
  filter: InboxFilter;
  selected: ConversationDetail | null;
  lead: Lead | null;
  now: string;
}) {
  const at = new Date(now);
  return (
    <ChatFrame $list={300} $side={280}>
      <ConversationList conversations={conversations} filter={filter} selectedId={selected?.id} now={at} />
      {selected ? <Thread conversation={selected} /> : <ColumnPlaceholder>Select a conversation</ColumnPlaceholder>}
      {lead && <LeadPanel lead={lead} now={at} />}
    </ChatFrame>
  );
}

function Thread({ conversation: c }: { conversation: ConversationDetail }) {
  const banner = statusBanner[c.status];
  return (
    <ThreadColumn>
      <ThreadHeader>
        <ThreadTitle>{leadLabel(c.lead)}</ThreadTitle>
        <ChannelBadge channel={c.channel} />
        {c.language && <LanguageBadge language={c.language} />}
        <ThreadHeaderEnd>
          <ConversationActions conversationId={c.id} status={c.status} />
        </ThreadHeaderEnd>
      </ThreadHeader>
      {banner && <Banner $tone={banner.tone}>{banner.text}</Banner>}

      <MessagesScroller>
        <MessageList aria-label="Messages">
          {c.messages.map((m) => (
            <MessageItem key={m.id} message={m} />
          ))}
          {c.messages.length === 0 && <ThreadEmpty>No messages yet. Write the first one below.</ThreadEmpty>}
        </MessageList>
      </MessagesScroller>

      <ReplyForm key={c.id} conversationId={c.id} />
    </ThreadColumn>
  );
}
