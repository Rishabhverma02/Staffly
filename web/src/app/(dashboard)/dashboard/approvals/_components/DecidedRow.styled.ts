"use client";

import Link from "next/link";
import styled from "styled-components";

export const Row = styled.div`
  padding: 12px 20px;
  font-size: 14px;
  line-height: ${20 / 14};
`;

export const RowMain = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;

  & > svg {
    width: 16px;
    height: 16px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const Summary = styled.span`
  flex: 1 1 0%;
`;

export const LeadLink = styled(Link)`
  color: ${({ theme }) => theme.app.color.muted};
  text-decoration: none;

  &:hover {
    color: ${({ theme }) => theme.app.color.accent};
    text-decoration: underline;
  }
`;

export const When = styled.span`
  font-size: 12px;
  line-height: ${16 / 12};
  color: ${({ theme }) => theme.app.color.muted};
`;

// What was asked and what was sent.
export const Exchange = styled.dl`
  margin: 8px 0 0;
  display: grid;
  gap: 4px;
  padding-left: 24px;
  font-size: 12px;
  line-height: ${16 / 12};

  dt {
    color: ${({ theme }) => theme.app.color.muted};
  }
  dd {
    margin: 0;
  }
`;

export const Replaced = styled.dd`
  text-decoration: line-through;
  text-decoration-color: ${({ theme }) => theme.app.color.muted};
`;

// The label of what was finally sent, set a little apart from what came before.
export const SentLabel = styled.dt`
  margin-top: 4px;
`;
