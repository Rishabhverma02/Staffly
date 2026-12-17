"use client";

import styled from "styled-components";
import { alpha } from "@/styles";

export const HeroWrap = styled.header`
  /* Starts under the see-through header, so the tint runs to the top of the page. */
  margin-top: calc(-1 * ${({ theme }) => theme.header});
  padding: calc(${({ theme }) => theme.header} + 96px) 0 72px;
  background:
    radial-gradient(45% 120% at 0% 0%, ${({ theme }) => alpha(theme.color.brand, 0.1)}, transparent 70%),
    radial-gradient(45% 120% at 100% 0%, ${({ theme }) => alpha(theme.color.teal, 0.08)}, transparent 70%);

  h1 {
    margin: 0 0 20px;
    font-size: clamp(44px, 7vw, 84px);
    letter-spacing: -0.045em;
    line-height: 1;
  }
  p {
    max-width: 620px;
    margin: 0;
    font-size: clamp(17px, 1.8vw, 20px);
    color: ${({ theme }) => theme.color.muted};
  }

  ${({ theme }) => theme.mobile} {
    padding: calc(${({ theme }) => theme.header} + 56px) 0 48px;
  }
`;
