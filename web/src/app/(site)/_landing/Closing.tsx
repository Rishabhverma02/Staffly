"use client";

import { ArrowRight } from "lucide-react";
import { DASHBOARD_PATH } from "@/components/site/info";
import { Actions, ButtonLink, Container, Reveal } from "@/components/site/ui";
import { ClosingPanel, ClosingSection } from "./landing.styled";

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
