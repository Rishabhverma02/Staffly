import { Hand, UserRound } from "lucide-react";
import { ChatRowLink, ListColumn, ScrollList } from "@/components/conversation";
import { ChannelBadge } from "@/components/domain-badges";
import { RowHead, RowPreview, RowTime, RowTitle } from "@/components/ui";
import { leadLabel, timeAgo } from "@/lib/format";
import type { Conversation } from "@/lib/types";
import { EmptyList, FilterLink, FilterNav, StatusBadge } from "./ConversationList.styled";
import { inboxFilters, inboxHref, preview, type InboxFilter } from "./inbox.utils";

/** The filters and the list of conversations. Links keep the filter, so the URL holds the whole view. */
export function ConversationList({
  conversations,
  filter,
  selectedId,
  now,
}: {
  conversations: Conversation[];
  filter: InboxFilter;
  selectedId: string | undefined;
  now: Date;
}) {
  return (
    <ListColumn>
      <FilterNav aria-label="Filter conversations">
        {inboxFilters.map((f) => (
          <FilterLink key={f.id} href={inboxHref(f.id)} aria-current={filter === f.id ? "page" : undefined}>
            {f.label}
          </FilterLink>
        ))}
      </FilterNav>
      <ScrollList>
        {conversations.map((c) => (
          <li key={c.id}>
            <ChatRowLink href={inboxHref(filter, c.id)} aria-current={c.id === selectedId ? "true" : undefined}>
              <RowHead>
                <ChannelBadge channel={c.channel} iconOnly />
                <RowTitle>{leadLabel(c.lead)}</RowTitle>
                <RowTime>{timeAgo(c.updatedAt, now)}</RowTime>
              </RowHead>
              <RowPreview>{preview(c.lastMessage)}</RowPreview>
              {c.status === "needs_human" && (
                <StatusBadge tone="warning">
                  <Hand aria-hidden /> Needs a person
                </StatusBadge>
              )}
              {c.status === "human_handling" && (
                <StatusBadge tone="accent">
                  <UserRound aria-hidden /> You&apos;re handling
                </StatusBadge>
              )}
            </ChatRowLink>
          </li>
        ))}
        {conversations.length === 0 && <EmptyList>No conversations here.</EmptyList>}
      </ScrollList>
    </ListColumn>
  );
}
