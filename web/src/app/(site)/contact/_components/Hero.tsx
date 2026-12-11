"use client";

import { Container, Eyebrow } from "@/components/site/ui";
import { HeroWrap } from "./contact.styled";

export function Hero() {
  return (
    <HeroWrap>
      <Container>
        <Eyebrow>Contact</Eyebrow>
        <h1>Contact us</h1>
        <p>
          Staffly is in early access for real estate businesses. Write to us to try it for your business, or with any
          question about Staffly, your data or these pages.
        </p>
      </Container>
    </HeroWrap>
  );
}
