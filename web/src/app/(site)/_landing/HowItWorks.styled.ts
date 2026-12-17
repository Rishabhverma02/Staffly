"use client";

import styled from "styled-components";

export const StepList = styled.ol`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 32px;
  list-style: none;
  margin: 0;
  padding: 0;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 40px 32px;
  }
  ${({ theme }) => theme.mobile} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Step = styled.li`
  position: relative;
  padding-top: 28px;
  border-top: 1px solid ${({ theme }) => theme.color.lineStrong};

  /* A short gradient stroke on the line above each step. */
  &::before {
    content: "";
    position: absolute;
    top: -1px;
    left: 0;
    width: 48px;
    height: 2px;
    background: ${({ theme }) => theme.gradient};
  }
  span {
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 13px;
    color: ${({ theme }) => theme.color.faint};
  }
  h3 { margin: 20px 0 8px; font-size: 22px; }
  p { margin: 0; color: ${({ theme }) => theme.color.muted}; }
`;
