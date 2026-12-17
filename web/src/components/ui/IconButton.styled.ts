"use client";

import styled from "styled-components";

/** A square button holding only an icon. Give it an aria-label. */
export const IconButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: transparent;
  color: ${({ theme }) => theme.app.color.muted};
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;

  &:hover {
    background: ${({ theme }) => theme.app.color.subtle};
    color: ${({ theme }) => theme.app.color.fg};
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.app.color.accent};
    outline-offset: 2px;
  }
  svg { width: 16px; height: 16px; }
`;
