"use client";

import styled from "styled-components";
import { alpha } from "@/styles";

export const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 12px;
  height: ${({ theme }) => theme.app.topbar};
  padding: 0 16px;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => alpha(theme.app.color.surface, 0.85)};
  backdrop-filter: blur(8px);

  ${({ theme }) => theme.app.desktop} {
    padding: 0 24px;
  }
`;

export const WorkspaceButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border: 0;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  line-height: 20px;
  cursor: pointer;

  &:hover { background: ${({ theme }) => theme.app.color.subtle}; }
  strong { font-weight: 500; }
  small {
    display: none;
    font-size: 12px;
    color: ${({ theme }) => theme.app.color.muted};
  }
  svg { width: 14px; height: 14px; color: ${({ theme }) => theme.app.color.muted}; }

  ${({ theme }) => theme.app.small} {
    small { display: inline; }
  }
`;

export const End = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
`;

export const SearchField = styled.label`
  position: relative;
  display: none;

  > svg {
    position: absolute;
    top: 50%;
    left: 10px;
    width: 14px;
    height: 14px;
    transform: translateY(-50%);
    color: ${({ theme }) => theme.app.color.muted};
    pointer-events: none;
  }
  input {
    width: 256px;
    height: 36px;
    padding: 0 12px 0 32px;
    border: 1px solid ${({ theme }) => theme.app.color.border};
    border-radius: ${({ theme }) => theme.app.radius.md};
    background: ${({ theme }) => theme.app.color.bg};
    color: inherit;
    font: inherit;
    font-size: 14px;
    outline: none;
  }
  input::placeholder { color: ${({ theme }) => theme.app.color.muted}; }
  input:focus { border-color: ${({ theme }) => theme.app.color.accent}; }

  ${({ theme }) => theme.app.small} {
    display: block;
  }
`;

export const Avatar = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-left: 4px;
  border-radius: 50%;
  background: ${({ theme }) => theme.app.color.accentSoft};
  color: ${({ theme }) => theme.app.color.accent};
  font-size: 12px;
  font-weight: 600;
`;
