"use client";

import Link from "next/link";
import styled, { css } from "styled-components";
import { alpha } from "@/styles";
import { Container } from "./Layout.styled";

export const Bar = styled.header<{ $raised: boolean }>`
  position: sticky;
  top: 0;
  z-index: 50;
  transition: background 0.25s ease, box-shadow 0.25s ease;
  background: transparent;

  ${({ $raised, theme }) =>
    $raised &&
    css`
      background: ${alpha(theme.color.white, 0.8)};
      backdrop-filter: saturate(180%) blur(16px);
      -webkit-backdrop-filter: saturate(180%) blur(16px);
      box-shadow: 0 1px 0 ${theme.color.line};
    `}
`;

export const Row = styled(Container)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  height: ${({ theme }) => theme.header};
`;

export const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: ${({ theme }) => theme.color.ink};
  text-decoration: none;

  &:hover { color: ${({ theme }) => theme.color.ink}; }
  img { border-radius: 8px; }
`;

export const NavLinks = styled.nav`
  display: flex;
  align-items: center;
  gap: 4px;

  a {
    padding: 8px 14px;
    border-radius: ${({ theme }) => theme.radius.pill};
    font-size: 15px;
    color: ${({ theme }) => theme.color.muted};
    text-decoration: none;
    transition: color 0.2s ease, background 0.2s ease;
  }
  a:hover { color: ${({ theme }) => theme.color.ink}; background: ${({ theme }) => theme.color.surfaceStrong}; }

  ${({ theme }) => theme.tablet} {
    display: none;
  }
`;

export const End = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

// Shown only on small screens.
export const MenuButton = styled.button`
  display: none;
  width: 44px;
  height: 44px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: ${({ theme }) => theme.color.ink};
  cursor: pointer;

  &:hover { background: ${({ theme }) => theme.color.surfaceStrong}; }

  ${({ theme }) => theme.tablet} {
    display: grid;
  }
`;

export const Drawer = styled.nav`
  display: none;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  background: ${({ theme }) => theme.color.white};
  padding: 12px 20px 24px;

  a {
    display: block;
    padding: 14px 4px;
    font-size: 20px;
    color: ${({ theme }) => theme.color.ink};
    text-decoration: none;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }

  ${({ theme }) => theme.tablet} {
    display: block;
  }
`;
