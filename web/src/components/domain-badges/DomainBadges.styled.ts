"use client";

import styled from "styled-components";

// A channel shown as just its icon, e.g. in a tight inbox row.
export const ChannelIcon = styled.span`
  display: inline-flex;
  color: ${({ theme }) => theme.app.color.muted};

  svg {
    width: 14px;
    height: 14px;
  }
`;
