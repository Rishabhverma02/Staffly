"use client";

import Link from "next/link";
import styled from "styled-components";
import { Card, ErrorText } from "@/components/ui";

export const CardFrame = styled(Card)`
  padding: 20px;
`;

export const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

export const Who = styled.span`
  margin-left: auto;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const ChatLink = styled(Link)`
  color: inherit;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

export const Summary = styled.p`
  margin: 12px 0 0;
  font-weight: 500;
`;

export const Muted = styled.p<{ $small?: boolean }>`
  margin: 4px 0 0;
  font-size: ${({ $small }) => ($small ? "12px" : "14px")};
  line-height: ${({ $small }) => ($small ? "16px" : "20px")};
  color: ${({ theme }) => theme.app.color.muted};
`;

// The last few messages, customer on the left and the AI or team on the right.
export const Excerpt = styled.ol`
  margin: 12px 0 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.bg};
  padding: 12px;
`;

export const ExcerptItem = styled.li<{ $customer: boolean }>`
  display: flex;
  justify-content: ${({ $customer }) => ($customer ? "flex-start" : "flex-end")};
`;

export const Bubble = styled.span<{ $customer: boolean }>`
  max-width: 80%;
  border-radius: ${({ theme }) => theme.app.radius.md};
  border: ${({ $customer, theme }) => ($customer ? `1px solid ${theme.app.color.border}` : "0")};
  background: ${({ $customer, theme }) => ($customer ? theme.app.color.surface : theme.app.color.accentSoft)};
  padding: 6px 10px;
  font-size: 14px;
  line-height: 20px;
`;

export const TeamTag = styled.span`
  margin-right: 6px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.accent};
`;

export const AnswerLabel = styled.label`
  margin-top: 16px;
  display: block;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Actions = styled.div`
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

export const Working = styled.p`
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const ActionError = styled(ErrorText)`
  margin-top: 8px;
`;
