"use client";

import styled from "styled-components";

export const Muted = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;

  & > svg {
    width: 20px;
    height: 20px;
    color: ${({ theme }) => theme.app.color.goodText};
  }
`;

export const Grow = styled.div`
  min-width: 0;
  flex: 1 1 0%;
`;

export const GrowText = styled(Muted)`
  min-width: 0;
  flex: 1 1 0%;
`;

export const Account = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: ${20 / 14};
`;

export const Detail = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const SyncError = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.criticalSoft};
  padding: 8px 12px;

  & > svg {
    width: 16px;
    height: 16px;
    color: ${({ theme }) => theme.app.color.criticalText};
  }
  p {
    margin: 0;
    min-width: 0;
    flex: 1 1 0%;
    font-size: 14px;
    line-height: 20px;
    color: ${({ theme }) => theme.app.color.criticalText};
  }
`;
