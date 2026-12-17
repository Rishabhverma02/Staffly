"use client";

import styled from "styled-components";
import { Card } from "@/components/ui";

export const Anchor = styled.div`
  position: relative;
`;

export const Panel = styled(Card)`
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 20;
  margin-top: 8px;
  width: min(28rem, calc(100vw - 2rem));
  padding: 16px;
  box-shadow: ${({ theme }) => theme.app.shadow.lg};
`;

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  h2 {
    margin: 0;
    font-size: 14px;
    line-height: 20px;
    font-weight: 600;
  }
`;

export const Fields = styled.div`
  display: grid;
  gap: 12px;

  ${({ theme }) => theme.app.sm} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const WideField = styled.div`
  ${({ theme }) => theme.app.sm} {
    grid-column: span 2 / span 2;
  }
`;

export const Hint = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Buttons = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
`;
