"use client";

import styled from "styled-components";
import { Button } from "@/components/ui";
import { Note } from "../shared.styled";

export const State = styled.div<{ $connected: boolean }>`
  display: flex;
  align-items: flex-start;
  gap: 12px;

  & > svg {
    margin-top: 2px;
    width: 20px;
    height: 20px;
    color: ${({ $connected, theme }) => ($connected ? theme.app.color.goodText : theme.app.color.muted)};
  }
`;

export const StateText = styled.div`
  min-width: 0;
  flex: 1 1 0%;
  font-size: 14px;
  line-height: ${20 / 14};

  p {
    margin: 0;
  }
`;

export const StateDetail = styled.span`
  color: ${({ theme }) => theme.app.color.muted};
`;

// A note with its icon on the left.
export const IconNote = styled(Note)`
  display: flex;
  align-items: flex-start;
  gap: 8px;

  & > svg {
    margin-top: 2px;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
`;

export const NumberForm = styled.form`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 8px;
`;

export const NumberField = styled.div`
  min-width: 224px;
  flex: 1 1 0%;

  label {
    display: block;
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    color: ${({ theme }) => theme.app.color.muted};
  }
  p {
    margin: 4px 0 0;
    font-size: 12px;
    line-height: 16px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

// Level with the input, above the help line under it.
export const FormButton = styled(Button)`
  margin-bottom: 20px;
`;

export const WebhookDetails = styled.dl`
  margin: 0;
  display: grid;
  gap: 4px;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.bg};
  padding: 8px 12px;
  font-size: 12px;
  line-height: ${16 / 12};

  ${({ theme }) => theme.app.sm} {
    grid-template-columns: auto 1fr;
    column-gap: 16px;
  }
  dt {
    color: ${({ theme }) => theme.app.color.muted};
  }
  dd {
    margin: 0;
  }
`;

export const Outcome = styled.p<{ $failed?: boolean }>`
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: ${({ $failed, theme }) => ($failed ? theme.app.color.criticalText : theme.app.color.goodText)};
`;
