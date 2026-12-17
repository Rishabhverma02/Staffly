"use client";

import Link from "next/link";
import styled from "styled-components";

// A scrolling row of links under the top bar; hidden once the sidebar shows.
export const Bar = styled.nav`
  display: flex;
  gap: 4px;
  overflow-x: auto;
  padding: 8px 12px;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};

  ${({ theme }) => theme.app.desktop} {
    display: none;
  }
`;

export const BarLink = styled(Link)`
  padding: 4px 10px;
  border-radius: ${({ theme }) => theme.app.radius.sm};
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;
  color: ${({ theme }) => theme.app.color.muted};
  text-decoration: none;

  &[aria-current="page"] {
    background: ${({ theme }) => theme.app.color.subtle};
    color: ${({ theme }) => theme.app.color.fg};
    font-weight: 500;
  }
`;
