"use client";

import styled from "styled-components";
import { ErrorText, Select } from "@/components/ui";

export const CompactSelect = styled(Select)`
  height: 28px;
  border-radius: ${({ theme }) => theme.app.radius.sm};
  padding: 0 6px;
  font-size: 12px;
  line-height: ${16 / 12};

  &:disabled {
    opacity: 0.6;
  }
`;

export const StageError = styled(ErrorText)`
  margin-top: 4px;
  font-size: 11px;
  line-height: inherit;
`;
