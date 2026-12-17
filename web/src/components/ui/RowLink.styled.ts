"use client";

import Link from "next/link";
import styled from "styled-components";
import { alpha } from "@/styles";

// A row in a list of things to open (chats, runs). The open one has aria-current set.
export const RowLink = styled(Link)`
  display: block;
  padding: 12px 16px;
  color: inherit;
  text-decoration: none;
  transition: background-color 0.15s cubic-bezier(0.4, 0, 0.2, 1);

  &[aria-current] {
    background: ${({ theme }) => theme.app.color.subtle};
  }
  &:not([aria-current]):hover {
    background: ${({ theme }) => alpha(theme.app.color.subtle, 0.6)};
  }
`;

export const RowHead = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const RowTitle = styled.span`
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
`;

export const RowTime = styled.span`
  font-size: 11px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const RowPreview = styled.p`
  margin: 4px 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;
