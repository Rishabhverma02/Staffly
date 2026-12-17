"use client";

import styled from "styled-components";

export const Identity = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const Avatar = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: ${({ theme }) => theme.app.radius.pill};
  background: ${({ theme }) => theme.app.color.accentSoft};
  color: ${({ theme }) => theme.app.color.accent};

  svg {
    width: 20px;
    height: 20px;
  }
`;

export const IdentityText = styled.div`
  min-width: 0;

  p {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const Name = styled.p`
  font-weight: 500;
`;

export const Contact = styled.p`
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Badges = styled.div`
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;
