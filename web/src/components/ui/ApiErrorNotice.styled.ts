"use client";

import styled from "styled-components";
import { CardBox } from "./Card.styled";

export const NoticeCard = styled(CardBox)`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 20px;
  font-size: 14px;
  line-height: 20px;

  > svg {
    flex: none;
    width: 16px;
    height: 16px;
    margin-top: 2px;
    color: ${({ theme }) => theme.app.color.critical};
  }
  p { margin: 0; }
`;

export const NoticeTitle = styled.p`
  font-weight: 500;
`;

export const NoticeMessage = styled.p`
  && { margin-top: 4px; }
  color: ${({ theme }) => theme.app.color.muted};
`;

export const NoticeHint = styled.p`
  && { margin-top: 8px; }
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;
