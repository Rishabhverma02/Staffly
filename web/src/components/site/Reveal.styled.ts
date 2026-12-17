"use client";

import styled from "styled-components";

// Fades content in as it scrolls into view, in browsers that support scroll-driven animations.
// Elsewhere the content is simply shown. $delay staggers items in a row (0, 1, 2…).
export const Reveal = styled.div<{ $delay?: number }>`
  @supports (animation-timeline: view()) {
    @keyframes site-reveal {
      from { opacity: 0; transform: translateY(24px); }
      to { opacity: 1; transform: none; }
    }
    animation: site-reveal linear both;
    animation-timeline: view();
    animation-range: entry ${({ $delay }) => 5 + ($delay ?? 0) * 5}% cover 28%;
  }
`;
