"use client";

import styled from "styled-components";

// The dashboard frame: sidebar on the left, then the top bar and page.
export const Frame = styled.div`
  display: flex;
  min-height: 100vh;
`;

export const Column = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
`;

export const Main = styled.main`
  flex: 1;
  width: 100%;
  max-width: ${({ theme }) => theme.app.content};
  margin: 0 auto;
  padding: 24px 16px;

  ${({ theme }) => theme.app.desktop} {
    padding: 32px;
  }
`;
