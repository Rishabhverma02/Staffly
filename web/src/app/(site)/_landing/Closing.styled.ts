"use client";

import styled from "styled-components";
import { alpha } from "@/styles";

export const ClosingSection = styled.section`
  padding: 0 0 128px;

  ${({ theme }) => theme.mobile} {
    padding-bottom: 72px;
  }
`;

// The dark call-to-action panel with coloured glows.
export const ClosingPanel = styled.div`
  position: relative;
  overflow: hidden;
  padding: 112px 32px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background:
    radial-gradient(60% 90% at 15% 110%, ${({ theme }) => alpha(theme.color.brand, 0.55)}, transparent 60%),
    radial-gradient(50% 80% at 85% -10%, ${({ theme }) => alpha(theme.color.violet, 0.45)}, transparent 60%),
    radial-gradient(40% 60% at 70% 120%, ${({ theme }) => alpha(theme.color.teal, 0.35)}, transparent 60%),
    ${({ theme }) => theme.color.night};
  text-align: center;
  color: ${({ theme }) => alpha(theme.color.white, 0.72)};

  h2 {
    margin: 0 auto 16px;
    max-width: 760px;
    font-size: clamp(36px, 5.4vw, 64px);
    letter-spacing: -0.04em;
    color: ${({ theme }) => theme.color.white};
  }
  p { margin: 0 auto 40px; max-width: 520px; font-size: 18px; }

  ${({ theme }) => theme.mobile} {
    padding: 72px 20px;
    border-radius: ${({ theme }) => theme.radius.md};
  }
`;
