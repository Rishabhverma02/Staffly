"use client";

import Form from "next/form";
import styled from "styled-components";
import { TextInput } from "@/components/ui";

export const Toolbar = styled.div`
  margin-bottom: 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
`;

export const ViewSwitch = styled.div`
  display: inline-flex;
  border-radius: ${({ theme }) => theme.app.radius.md};
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};
  padding: 2px;
`;

export const ViewButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  border-radius: ${({ theme }) => theme.app.radius.sm};
  background: transparent;
  padding: 4px 12px;
  font: inherit;
  font-size: 12px;
  line-height: ${16 / 12};
  color: ${({ theme }) => theme.app.color.muted};
  cursor: pointer;

  &:hover {
    color: ${({ theme }) => theme.app.color.fg};
  }
  &[aria-pressed="true"] {
    background: ${({ theme }) => theme.app.color.subtle};
    font-weight: 500;
    color: inherit;
  }
  svg {
    width: 14px;
    height: 14px;
  }
`;

export const SearchForm = styled(Form)`
  position: relative;

  & > svg {
    position: absolute;
    top: 8px;
    left: 10px;
    width: 14px;
    height: 14px;
    pointer-events: none;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const SearchInput = styled(TextInput)`
  height: 32px;
  width: 256px;
  padding: 0 12px 0 32px;
  font-size: 12px;
  line-height: ${16 / 12};
`;

export const Count = styled.p`
  margin: 0 0 0 auto;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;
