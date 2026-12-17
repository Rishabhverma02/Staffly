"use client";

import Link from "next/link";
import styled from "styled-components";
import { Facts } from "@/components/conversation";

// The test chat's side panel: what the AI learned, and what it did for the last message.

export const PanelHead = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export const PanelTitle = styled.p`
  flex: 1;
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
`;

export const LearnedSection = styled.section`
  margin-bottom: 24px;
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  padding-bottom: 20px;
`;

export const LearnedFacts = styled(Facts)`
  margin-top: 12px;
`;

export const Hint = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Run = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const RunNumbers = styled.dl`
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  font-size: 14px;
  line-height: 20px;

  dt {
    font-size: 12px;
    line-height: 16px;
    color: ${({ theme }) => theme.app.color.muted};
  }
  dd {
    margin: 0;
  }
`;

export const Steps = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
  line-height: 20px;

  p {
    margin: 0;
  }
`;

// A ratio, not 20px, so the 13px step name gets a matching smaller line (as Tailwind's text-sm did).
export const StepHead = styled.p`
  display: flex;
  align-items: center;
  gap: 8px;
  line-height: ${20 / 14};

  code {
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 13px;
  }
`;

export const StepTime = styled.span`
  margin-left: auto;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const StepDetail = styled.p`
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const TraceLink = styled(Link)`
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.accent};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
  svg {
    width: 14px;
    height: 14px;
  }
`;
