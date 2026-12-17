"use client";

import styled from "styled-components";
import { Card, Td } from "@/components/ui";

export const TableCard = styled(Card)`
  overflow-x: auto;
`;

export const LeadName = styled.p`
  margin: 0;
  font-weight: 500;
`;

export const LeadContact = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: ${16 / 12};
  color: ${({ theme }) => theme.app.color.muted};
`;

export const SummaryCell = styled(Td)`
  max-width: 224px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
