"use client";

import styled, { css } from "styled-components";

// Hidden on screen, still read by screen readers and still focusable (a file input behind its label).
export const visuallyHidden = css`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

/** Text for screen readers only, such as a label for a search box that shows just an icon. */
export const VisuallyHidden = styled.span`
  ${visuallyHidden}
`;
