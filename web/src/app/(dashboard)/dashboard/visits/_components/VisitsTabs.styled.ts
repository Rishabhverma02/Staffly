"use client";

import Link from "next/link";
import styled from "styled-components";

export const TabBar = styled.nav`
  margin-bottom: 16px;
  display: inline-flex;
  gap: 4px;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.subtle};
  padding: 4px;
`;

export const Tab = styled(Link)`
  border-radius: ${({ theme }) => theme.app.radius.sm};
  padding: 6px 12px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.muted};
  text-decoration: none;

  &:hover {
    color: inherit;
  }
  &[aria-current="page"] {
    background: ${({ theme }) => theme.app.color.surface};
    box-shadow: ${({ theme }) => theme.app.shadow.sm};
    color: inherit;
  }
`;
