"use client";

import styled from "styled-components";

export const HeaderRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;

  h1 {
    margin: 0;
    font-size: 20px;
    line-height: 28px;
    font-weight: 600;
    letter-spacing: -0.025em;
  }
  p {
    margin: 4px 0 0;
    font-size: 14px;
    line-height: 20px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;
