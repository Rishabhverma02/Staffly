"use client";

import Link from "next/link";
import styled from "styled-components";

export const FunnelNote = styled.p`
  margin: 16px 0 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Rate = styled.span`
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.fg};
`;

/** "3 chats are waiting for a person →" */
export const NeedsPersonLink = styled(Link)`
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: ${({ theme }) => theme.app.radius.lg};
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.warningSoft};
  padding: 12px 20px;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.warningText};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
  svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
  svg:last-child {
    margin-left: auto;
  }
`;
