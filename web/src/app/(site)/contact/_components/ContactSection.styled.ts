"use client";

import styled from "styled-components";
import { Container } from "@/components/site";

// The form on the left, contact details on the right; stacked on small screens.
export const Grid = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 32px;
  padding-bottom: 128px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
    padding-bottom: 96px;
  }
`;
