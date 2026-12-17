"use client";

import Link from "next/link";
import styled from "styled-components";

// Hidden on small screens, where MobileNav takes its place.
export const Aside = styled.aside`
  position: sticky;
  top: 0;
  display: none;
  flex-direction: column;
  flex-shrink: 0;
  width: ${({ theme }) => theme.app.sidebar};
  height: 100vh;
  border-right: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};

  ${({ theme }) => theme.app.desktop} {
    display: flex;
  }
`;

export const Brand = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: ${({ theme }) => theme.app.topbar};
  padding: 0 20px;
  font-weight: 600;
  letter-spacing: -0.025em;
`;

export const Logo = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.accent};
  color: ${({ theme }) => theme.app.color.accentFg};
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0;
`;

export const Nav = styled.nav`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 12px;
`;

export const NavLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: ${({ theme }) => theme.app.radius.md};
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover,
  &[aria-current="page"] {
    background: ${({ theme }) => theme.app.color.subtle};
    color: ${({ theme }) => theme.app.color.fg};
  }
  &[aria-current="page"] { font-weight: 500; }
  svg { flex: none; width: 16px; height: 16px; }
  > span { flex: 1; }
`;

// The AI spend box at the bottom.
export const Spend = styled.div`
  margin: 12px;
  padding: 12px;
  border: 1px solid ${({ theme }) => theme.app.color.border};
  border-radius: ${({ theme }) => theme.app.radius.md};
  font-size: 12px;
  line-height: 16px;

  > div:first-child {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  > div:first-child span:first-child { color: ${({ theme }) => theme.app.color.muted}; }
  > div:first-child span:last-child { font-weight: 500; }
  p {
    margin: 8px 0 0;
    font-size: 11px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const Meter = styled.div`
  height: 6px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: ${({ theme }) => theme.app.color.accentSoft};
`;

export const MeterFill = styled.div<{ $percent: number }>`
  height: 100%;
  width: ${({ $percent }) => Math.min(100, Math.max(0, $percent))}%;
  border-radius: 999px;
  background: ${({ theme }) => theme.app.color.accent};
`;
