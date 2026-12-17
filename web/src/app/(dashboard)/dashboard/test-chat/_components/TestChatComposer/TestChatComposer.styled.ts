"use client";

import styled from "styled-components";
import { ErrorText, TextInput } from "@/components/ui";

export const Composer = styled.div`
  border-top: 1px solid ${({ theme }) => theme.app.color.border};
`;

export const Sending = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 20px 0;
`;

// The message just sent, shown faded until the page reloads with it stored.
export const SentBubble = styled.p`
  margin: 0 0 0 auto;
  width: fit-content;
  max-width: 85%;
  white-space: pre-wrap;
  border-radius: 16px;
  border-top-right-radius: 4px;
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};
  padding: 8px 14px;
  font-size: 14px;
  line-height: 20px;
  opacity: 0.7;
`;

export const Typing = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Suggestions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 12px 12px 0;
`;

export const Suggestion = styled.button`
  border-radius: ${({ theme }) => theme.app.radius.pill};
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};
  padding: 4px 10px;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.app.color.subtle};
    color: ${({ theme }) => theme.app.color.fg};
  }
  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

export const Form = styled.form`
  display: flex;
  gap: 8px;
  padding: 12px;
`;

export const MessageInput = styled(TextInput)`
  flex: 1;
`;

export const SendError = styled(ErrorText)`
  padding: 0 12px 12px;
`;
