"use client";

import { ArrowRight } from "lucide-react";
import { Actions, ButtonLink, Container, DASHBOARD_PATH, Reveal } from "@/components/site";
import { ClosingPanel, ClosingSection } from "./Closing.styled";

export function Closing() {
  return (
    <ClosingSection>
      <Container>
        <Reveal>
          <ClosingPanel>
            <h2>Answer every lead, starting today</h2>
            <p>Staffly is in early access for real estate businesses.</p>
            <Actions $center>
              <ButtonLink href="/contact" $variant="light" $size="lg">
                Contact us <ArrowRight aria-hidden />
              </ButtonLink>
              <ButtonLink href={DASHBOARD_PATH} $variant="ghost" $size="lg">
                Open dashboard
              </ButtonLink>
            </Actions>
          </ClosingPanel>
        </Reveal>
      </Container>
    </ClosingSection>
  );
}
