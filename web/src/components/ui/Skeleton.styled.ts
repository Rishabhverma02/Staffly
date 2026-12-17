"use client";

import styled, { keyframes } from "styled-components";

const pulse = keyframes`
  50% { opacity: 0.5; }
`;

/** Placeholder block shown while data streams in. Give it a size: <Skeleton className="h-40" /> or styled(Skeleton). */
export const Skeleton = styled.div.attrs({ "aria-hidden": true })`
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.subtle};
  animation: ${pulse} 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
`;
