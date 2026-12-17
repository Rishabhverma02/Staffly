"use client";

import styled, { css } from "styled-components";
import { alpha } from "@/styles";
import { Lead, SectionTitle } from "./Text.styled";

// Page layout shared by the website sections.

export const Container = styled.div<{ $narrow?: boolean }>`
  width: 100%;
  max-width: ${({ $narrow, theme }) => ($narrow ? "880px" : theme.maxWidth)};
  margin: 0 auto;
  padding: 0 32px;

  ${({ theme }) => theme.mobile} {
    padding: 0 20px;
  }
`;

export const Section = styled.section<{ $tone?: "white" | "surface" | "night" }>`
  position: relative;
  padding: 128px 0;
  background: ${({ $tone, theme }) =>
    $tone === "night" ? theme.color.night : $tone === "surface" ? theme.color.surface : theme.color.white};
  color: ${({ $tone, theme }) => ($tone === "night" ? alpha(theme.color.white, 0.72) : "inherit")};

  ${({ $tone, theme }) =>
    $tone === "night" &&
    css`
      h2, h3, h4 { color: ${theme.color.white}; }
    `}

  ${({ theme }) => theme.tablet} {
    padding: 96px 0;
  }
  ${({ theme }) => theme.mobile} {
    padding: 72px 0;
  }
`;

// Eyebrow, title and lead at the top of a section.
export const SectionHead = styled.header<{ $center?: boolean }>`
  margin-bottom: 64px;
  ${({ $center }) =>
    $center &&
    css`
      text-align: center;
      ${SectionTitle}, ${Lead} { margin-left: auto; margin-right: auto; }
    `}

  ${({ theme }) => theme.mobile} {
    margin-bottom: 40px;
  }
`;

// A row of buttons.
export const Actions = styled.div<{ $center?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: ${({ $center }) => ($center ? "center" : "flex-start")};
`;
