"use client";

import styled from "styled-components";
import { Container } from "@/components/site";

export const FaqGrid = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: 80px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 40px;
  }
`;

// Question-and-answer rows; the + icon turns into × when a row is open.
export const FaqList = styled.div`
  border-top: 1px solid ${({ theme }) => theme.color.lineStrong};

  details { border-bottom: 1px solid ${({ theme }) => theme.color.lineStrong}; }
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 24px 0;
    font-size: 19px;
    font-weight: 500;
    color: ${({ theme }) => theme.color.ink};
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker { display: none; }
  summary svg {
    flex: none;
    width: 20px;
    height: 20px;
    color: ${({ theme }) => theme.color.muted};
    transition: transform 0.25s ease;
  }
  details[open] summary svg { transform: rotate(45deg); }
  details p {
    margin: -8px 0 24px;
    max-width: 640px;
    color: ${({ theme }) => theme.color.muted};
  }
`;
