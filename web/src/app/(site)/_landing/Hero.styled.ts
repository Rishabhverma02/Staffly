"use client";

import styled from "styled-components";
import { Container } from "@/components/site";
import { alpha } from "@/styles";
import { entrance } from "./shared.styled";

export const HeroWrap = styled.section`
  position: relative;
  overflow: hidden;
  /* Starts under the see-through header, so the particles run to the top of the page. */
  margin-top: calc(-1 * ${({ theme }) => theme.header});
  padding-top: calc(${({ theme }) => theme.header} + 96px);

  ${({ theme }) => theme.mobile} {
    padding-top: calc(${({ theme }) => theme.header} + 56px);
  }
`;

export const HeroInner = styled(Container)`
  position: relative;
  z-index: 1;
  text-align: center;
`;

export const Badge = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 32px;
  padding: 6px 14px 6px 6px;
  border-radius: ${({ theme }) => theme.radius.pill};
  background: ${({ theme }) => alpha(theme.color.white, 0.85)};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};
  font-size: 14px;
  color: ${({ theme }) => theme.color.text};
  text-decoration: none;
  backdrop-filter: blur(6px);
  ${entrance(0)}

  &:hover { color: ${({ theme }) => theme.color.ink}; box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.lineStrong}; }
  b {
    padding: 2px 10px;
    border-radius: ${({ theme }) => theme.radius.pill};
    background: ${({ theme }) => theme.color.ink};
    color: ${({ theme }) => theme.color.white};
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
  }
  svg { flex: none; width: 14px; height: 14px; }

  ${({ theme }) => theme.mobile} {
    font-size: 13px;
    text-align: left;
  }
`;

export const HeroTitle = styled.h1`
  max-width: 1000px;
  margin: 0 auto 28px;
  font-size: clamp(44px, 8vw, 96px);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.045em;
  ${entrance(80)}
`;

export const HeroText = styled.p`
  max-width: 620px;
  margin: 0 auto 40px;
  font-size: clamp(17px, 1.8vw, 21px);
  line-height: 1.5;
  color: ${({ theme }) => theme.color.muted};
  ${entrance(160)}
`;

export const HeroActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  ${entrance(240)}
`;

export const HeroNote = styled.p`
  margin: 24px 0 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.faint};
  ${entrance(300)}
`;

// The row of highlights under the product preview.
export const Trust = styled.ul`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px 40px;
  list-style: none;
  margin: 56px 0 0;
  padding: 0 0 8px;

  li {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    color: ${({ theme }) => theme.color.muted};
  }
  svg { width: 18px; height: 18px; color: ${({ theme }) => theme.color.ink}; }
`;
