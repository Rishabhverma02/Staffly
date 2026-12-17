"use client";

import styled from "styled-components";

export const ParticleCanvas = styled.canvas`
  position: absolute;
  inset: 0 0 auto 0;
  width: 100%;
  height: 860px;
  pointer-events: none;
  /* Fades the particles out towards the product preview. */
  mask-image: linear-gradient(180deg, black 55%, transparent 100%);
  -webkit-mask-image: linear-gradient(180deg, black 55%, transparent 100%);
`;
