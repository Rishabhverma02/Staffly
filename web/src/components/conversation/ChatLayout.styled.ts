"use client";

import styled from "styled-components";
import { Card, RowLink, Skeleton } from "@/components/ui";

// The three-column chat screen shared by the inbox and the test chat:
// a list of chats, the open thread, and a side panel on wide screens.

const frameHeight = "calc(100vh - 11rem)";

export const ChatFrame = styled(Card)<{ $list: number; $side: number }>`
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  height: ${frameHeight};
  min-height: 560px;
  overflow: hidden;

  ${({ theme }) => theme.app.md} {
    grid-template-columns: ${({ $list }) => $list}px 1fr;
  }
  ${({ theme }) => theme.app.xl} {
    grid-template-columns: ${({ $list, $side }) => `${$list}px 1fr ${$side}px`};
  }
`;

export const ChatSkeleton = styled(Skeleton)`
  height: ${frameHeight};
  min-height: 560px;
`;

/* The list of chats */

export const ListColumn = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};

  ${({ theme }) => theme.app.md} {
    border-bottom: 0;
    border-right: 1px solid ${({ theme }) => theme.app.color.border};
  }
`;

export const ListToolbar = styled.div`
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  padding: 8px;
`;

export const ScrollList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
  min-height: 0;
  flex: 1;
  overflow-y: auto;
`;

export const ChatRowLink = styled(RowLink)`
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
`;

/* The open thread */

export const ThreadColumn = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;
`;

export const ThreadHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  padding: 12px 20px;
`;

export const ThreadTitle = styled.p`
  margin: 0;
  font-weight: 500;
`;

export const ThreadHeaderEnd = styled.div`
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
`;

export type BannerTone = "warning" | "accent" | "neutral";

const bannerColors = {
  warning: { bg: "warningSoft", fg: "warningText" },
  accent: { bg: "accentSoft", fg: "accent" },
  neutral: { bg: "subtle", fg: "muted" },
} as const;

/** A strip under the thread header saying who has the chat. */
export const Banner = styled.p<{ $tone: BannerTone }>`
  margin: 0;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  padding: 8px 20px;
  font-size: 12px;
  line-height: 16px;
  background: ${({ $tone, theme }) => theme.app.color[bannerColors[$tone].bg]};
  color: ${({ $tone, theme }) => theme.app.color[bannerColors[$tone].fg]};
`;

// column-reverse keeps the newest message in view without any script.
export const MessagesScroller = styled.div`
  display: flex;
  flex-direction: column-reverse;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: ${({ theme }) => theme.app.color.bg};
`;

export const MessageList = styled.ol`
  margin: 0;
  padding: 20px;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const ThreadEmpty = styled.li`
  text-align: center;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const ColumnPlaceholder = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

/* The side panel */

export const SidePanel = styled.aside`
  display: none;
  min-height: 0;
  overflow-y: auto;
  border-left: 1px solid ${({ theme }) => theme.app.color.border};
  padding: 20px;

  ${({ theme }) => theme.app.xl} {
    display: block;
  }
`;
