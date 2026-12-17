"use client";

import styled from "styled-components";
import { Card } from "@/components/ui";
import { alpha } from "@/styles";

export const EmptyCard = styled(Card)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px;
  text-align: center;

  & > svg {
    width: 32px;
    height: 32px;
    color: ${({ theme }) => theme.app.color.muted};
  }
  p {
    margin: 0;
  }
`;

export const EmptyTitle = styled.p`
  font-weight: 500;
`;

export const EmptyText = styled.p`
  && {
    margin-top: 4px;
  }
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const TeamReply = styled.div`
  background: ${({ theme }) => alpha(theme.app.color.subtle, 0.4)};
`;

export const TeamReplyLabel = styled.p`
  margin: 0;
  padding: 8px 12px 0;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.muted};
`;
