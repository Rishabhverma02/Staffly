"use client";

import styled from "styled-components";

export const Fields = styled.div`
  display: grid;
  gap: 12px;

  ${({ theme }) => theme.app.sm} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const EmojiLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  align-self: end;
  padding-bottom: 8px;
  font-size: 14px;
  line-height: 20px;

  input {
    width: 16px;
    height: 16px;
    accent-color: ${({ theme }) => theme.app.color.accent};
  }
`;

export const Sample = styled.p`
  margin: 0;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.subtle};
  padding: 8px 12px;
  font-size: 14px;
  line-height: 20px;

  span {
    font-size: 12px;
    line-height: 16px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;
