"use client";

import styled from "styled-components";

export const DaysFieldset = styled.fieldset`
  margin: 0;
  min-width: 0;
  border: 0;
  padding: 0;

  legend {
    padding: 0;
    font-size: 12px;
    line-height: 16px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const Days = styled.div`
  margin-top: 4px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

export const DayButton = styled.button`
  height: 32px;
  width: 48px;
  border-radius: ${({ theme }) => theme.app.radius.md};
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: transparent;
  padding: 0;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.muted};
  cursor: pointer;

  &[aria-pressed="true"] {
    border-color: ${({ theme }) => theme.app.color.accent};
    background: ${({ theme }) => theme.app.color.accentSoft};
    color: ${({ theme }) => theme.app.color.accent};
  }
`;

export const Fields = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  ${({ theme }) => theme.app.sm} {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
`;
