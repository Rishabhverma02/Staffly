"use client";

import styled from "styled-components";
import { buttonStyles, type ButtonProps } from "@/components/site";

export const FormCard = styled.form`
  padding: 40px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.white};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line}, ${({ theme }) => theme.shadow.card};

  h2 { margin: 0 0 8px; font-size: 26px; }
  > p { margin: 0 0 32px; color: ${({ theme }) => theme.color.muted}; }

  ${({ theme }) => theme.mobile} {
    padding: 24px;
    border-radius: ${({ theme }) => theme.radius.md};
  }
`;

export const Fields = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;

  ${({ theme }) => theme.mobile} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// A label wrapping its input; $wide spans both columns.
export const Field = styled.label<{ $wide?: boolean }>`
  display: grid;
  gap: 8px;
  grid-column: ${({ $wide }) => ($wide ? "1 / -1" : "auto")};
  font-size: 14px;
  font-weight: 500;
  color: ${({ theme }) => theme.color.ink};

  span small { font-weight: 400; color: ${({ theme }) => theme.color.faint}; }

  input,
  textarea {
    width: 100%;
    padding: 12px 16px;
    border: 0;
    border-radius: 14px;
    background: ${({ theme }) => theme.color.surface};
    box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};
    font: inherit;
    font-weight: 400;
    font-size: 16px;
    color: ${({ theme }) => theme.color.ink};
    transition: box-shadow 0.2s ease, background 0.2s ease;
  }
  textarea { min-height: 140px; resize: vertical; }
  input::placeholder,
  textarea::placeholder { color: ${({ theme }) => theme.color.faint}; }
  input:hover,
  textarea:hover { box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.lineStrong}; }
  input:focus,
  textarea:focus {
    outline: none;
    background: ${({ theme }) => theme.color.white};
    box-shadow: inset 0 0 0 2px ${({ theme }) => theme.color.brand};
  }
`;

export const Submit = styled.button<ButtonProps>`
  ${buttonStyles}
`;

export const FormFoot = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 24px;
  margin-top: 28px;

  p { margin: 0; font-size: 14px; color: ${({ theme }) => theme.color.faint}; }
`;
