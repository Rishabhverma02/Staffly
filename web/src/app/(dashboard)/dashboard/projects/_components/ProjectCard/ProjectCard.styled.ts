"use client";

import styled, { css } from "styled-components";
import { Card, CardBody } from "@/components/ui";
import { alpha } from "@/styles";

export const CardFrame = styled(Card)<{ $dim?: boolean; $review?: boolean }>`
  height: 100%;
  ${({ $dim }) => $dim && "opacity: 0.7;"}
  ${({ $review, theme }) =>
    $review &&
    css`
      border-color: ${alpha(theme.app.color.warningText, 0.4)};
    `}
`;

export const Body = styled(CardBody)`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const Head = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
`;

export const Heading = styled.div`
  min-width: 0;

  h2 {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
    line-height: 20px;
    font-weight: 600;
  }
`;

export const Place = styled.p`
  margin: 2px 0 0;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};

  svg {
    width: 12px;
    height: 12px;
  }
`;

export const Badges = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
`;

export const Note = styled.p<{ $italic?: boolean }>`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
  ${({ $italic }) => $italic && "font-style: italic;"}
`;

export const Configurations = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: ${20 / 14};

  tr + tr {
    border-top: 1px solid ${({ theme }) => theme.app.color.border};
  }
  td {
    padding: 6px 0;
  }
  td:first-child {
    font-weight: 500;
  }
  td:nth-child(2) {
    color: ${({ theme }) => theme.app.color.muted};
  }
  td:last-child {
    text-align: right;
  }
`;

export const PointsHeading = styled.h3`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const PointList = styled.ul`
  margin: 4px 0 0;
  padding-left: 16px;
  list-style: disc;
  font-size: 14px;
  line-height: 20px;

  li + li {
    margin-top: 2px;
  }
`;

export const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  border-top: 1px solid ${({ theme }) => theme.app.color.border};
  padding-top: 12px;
`;

export const Source = styled.span`
  margin-left: auto;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;
