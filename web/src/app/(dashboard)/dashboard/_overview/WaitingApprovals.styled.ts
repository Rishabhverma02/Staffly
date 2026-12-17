"use client";

import styled from "styled-components";

export const EmptyText = styled.p`
  margin: 0;
  padding: 24px 20px;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const ApprovalMeta = styled.p`
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const ErrorBox = styled.div`
  padding: 20px;
`;
