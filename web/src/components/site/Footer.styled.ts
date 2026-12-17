"use client";

import Link from "next/link";
import styled from "styled-components";
import { Container } from "./Layout.styled";

export const Bar = styled.footer`
  position: relative;
  overflow: hidden;
  padding: 80px 0 0;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  background: ${({ theme }) => theme.color.white};
  font-size: 15px;
  color: ${({ theme }) => theme.color.muted};
`;

export const Top = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) repeat(3, minmax(0, 1fr));
  gap: 48px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  ${({ theme }) => theme.mobile} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 36px 24px;
  }
`;

export const About = styled.div`
  ${({ theme }) => theme.tablet} {
    grid-column: 1 / -1;
  }

  p { margin: 16px 0 0; max-width: 320px; }
`;

export const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 600;
  color: ${({ theme }) => theme.color.ink};
  text-decoration: none;

  &:hover { color: ${({ theme }) => theme.color.ink}; }
  img { border-radius: 7px; }
`;

export const Column = styled.nav`
  h2 {
    margin: 0 0 16px;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${({ theme }) => theme.color.faint};
  }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  a { color: ${({ theme }) => theme.color.text}; text-decoration: none; }
  a:hover { color: ${({ theme }) => theme.color.ink}; text-decoration: underline; }
`;

export const Bottom = styled(Container)`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 24px;
  margin-top: 64px;
  padding-top: 24px;
  padding-bottom: 24px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  font-size: 14px;
`;

// The big wordmark at the very bottom of the page.
export const Wordmark = styled.div`
  font-size: clamp(96px, 24vw, 340px);
  font-weight: 600;
  line-height: 0.78;
  letter-spacing: -0.06em;
  text-align: center;
  user-select: none;
  background: linear-gradient(180deg, ${({ theme }) => theme.color.surfaceStrong} 0%, ${({ theme }) => theme.color.white} 95%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  margin-bottom: -0.08em;
`;
