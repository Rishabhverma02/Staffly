"use client";

import Link from "next/link";
import styled from "styled-components";
import { CheckboxLabel, ErrorText, Select } from "@/components/ui";

export const Row = styled.li`
  padding: 12px 20px;
`;

export const RowMain = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
`;

export const Time = styled.span`
  width: 80px;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
`;

export const Details = styled.div`
  min-width: 0;
  flex: 1 1 0%;
`;

export const Who = styled.p<{ $cancelled?: boolean }>`
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  line-height: 20px;
  ${({ $cancelled, theme }) => $cancelled && `color: ${theme.app.color.muted}; text-decoration: line-through;`}

  span {
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const Meta = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
`;

export const ChatLink = styled(Link)`
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  border-radius: ${({ theme }) => theme.app.radius.md};
  color: inherit;

  &:hover {
    background: ${({ theme }) => theme.app.color.subtle};
  }
  svg {
    width: 14px;
    height: 14px;
  }
`;

export const RowError = styled(ErrorText)`
  margin-top: 8px;
`;

// The reschedule form, under the row.
export const RescheduleForm = styled.form`
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.subtle};
  padding: 12px;
`;

// Inline, so the line keeps the page's line height above the select.
export const SlotLabel = styled.label`
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const SlotSelect = styled(Select)`
  display: block;
  margin-top: 4px;
`;

export const NotifyLabel = styled(CheckboxLabel)`
  height: 36px;
`;
