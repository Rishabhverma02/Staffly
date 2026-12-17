"use client";

import styled from "styled-components";
import { ErrorText, TextArea } from "@/components/ui";

export const Form = styled.form`
  border-top: 1px solid ${({ theme }) => theme.app.color.border};
  padding: 12px;
`;

export const Row = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 8px;
`;

export const ReplyBox = styled(TextArea)`
  flex: 1;
`;

export const SendError = styled(ErrorText)`
  margin-top: 8px;
`;
