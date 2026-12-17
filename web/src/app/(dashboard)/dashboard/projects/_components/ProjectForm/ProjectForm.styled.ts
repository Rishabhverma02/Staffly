"use client";

import styled from "styled-components";
import { Button } from "@/components/ui";

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const Pair = styled.div`
  display: grid;
  gap: 12px;

  ${({ theme }) => theme.app.sm} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Halves = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
`;

export const Fieldset = styled.fieldset`
  margin: 0;
  min-width: 0;
  border: 0;
  padding: 0;

  legend {
    padding: 0;
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
  }
`;

export const Hint = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Rows = styled.div`
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const ConfigRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr auto;
  align-items: end;
  gap: 8px;
`;

export const AddRowButton = styled(Button)`
  margin-top: 8px;
`;

export const Footer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;
