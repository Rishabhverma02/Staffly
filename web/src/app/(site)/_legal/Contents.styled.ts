"use client";

import styled from "styled-components";

// Styles for the "On this page" list beside a policy.

export const Aside = styled.aside`
  position: sticky;
  top: calc(${({ theme }) => theme.header} + 32px);
  align-self: start;
  max-height: calc(100vh - ${({ theme }) => theme.header} - 64px);
  overflow-y: auto;

  ${({ theme }) => theme.tablet} {
    position: static;
    max-height: none;
    padding: 20px;
    border-radius: ${({ theme }) => theme.radius.md};
    background: ${({ theme }) => theme.color.surface};
  }
`;

export const TocTitle = styled.h2`
  margin: 0 0 12px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.faint};
`;

export const TocList = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  border-left: 1px solid ${({ theme }) => theme.color.line};

  a {
    display: block;
    margin-left: -1px;
    padding: 6px 0 6px 16px;
    border-left: 2px solid transparent;
    font-size: 14px;
    line-height: 1.4;
    color: ${({ theme }) => theme.color.muted};
    text-decoration: none;
    transition: color 0.2s ease, border-color 0.2s ease;
  }
  a:hover { color: ${({ theme }) => theme.color.ink}; }
  a[aria-current="true"] {
    color: ${({ theme }) => theme.color.ink};
    border-left-color: ${({ theme }) => theme.color.ink};
    font-weight: 500;
  }
`;

export const Related = styled.nav`
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid ${({ theme }) => theme.color.line};

  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  a { font-size: 14px; color: ${({ theme }) => theme.color.text}; text-decoration: none; }
  a:hover { color: ${({ theme }) => theme.color.ink}; text-decoration: underline; }
`;
