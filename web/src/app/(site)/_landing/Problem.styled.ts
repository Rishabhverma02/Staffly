"use client";

import styled from "styled-components";

// The large statement: a dark first sentence, then lighter text.
export const Statement = styled.p`
  max-width: 1000px;
  margin: 0 0 80px;
  font-size: clamp(30px, 4.4vw, 56px);
  font-weight: 500;
  line-height: 1.12;
  letter-spacing: -0.035em;
  color: ${({ theme }) => theme.color.faint};
  text-wrap: balance;

  strong { font-weight: 500; color: ${({ theme }) => theme.color.ink}; }

  ${({ theme }) => theme.mobile} {
    margin-bottom: 48px;
  }
`;

export const CardGrid = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ProblemCard = styled.article`
  padding: 32px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.white};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};

  h3 { margin: 24px 0 8px; font-size: 20px; }
  p { margin: 0; color: ${({ theme }) => theme.color.muted}; }
`;
