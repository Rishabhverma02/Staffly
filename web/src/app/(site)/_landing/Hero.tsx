"use client";

import { ArrowRight, CalendarCheck, Languages, MessageCircle } from "lucide-react";
import { DASHBOARD_PATH } from "@/components/site/info";
import { ButtonLink, GradientText } from "@/components/site/ui";
import {
  Badge,
  HeroActions,
  HeroInner,
  HeroNote,
  HeroText,
  HeroTitle,
  HeroWrap,
  Trust,
} from "./landing.styled";
import { ParticleField } from "./ParticleField";
import { ProductPreview } from "./ProductPreview";

export function Hero() {
  return (
    <HeroWrap>
      <ParticleField />
      <HeroInner>
        <Badge href="/contact">
          <b>Early access</b>
          Now open for real estate businesses
          <ArrowRight aria-hidden />
        </Badge>
        <HeroTitle>
          Every new lead gets a reply <GradientText>in seconds</GradientText>
        </HeroTitle>
        <HeroText>
          Staffly answers your leads on WhatsApp in English, Hindi or Hinglish, suggests the right project, and
          books site visits for your team, day and night.
        </HeroText>
        <HeroActions>
          <ButtonLink href={DASHBOARD_PATH} $size="lg">
            Open dashboard <ArrowRight aria-hidden />
          </ButtonLink>
          <ButtonLink href="/#how-it-works" $variant="secondary" $size="lg">
            See how it works
          </ButtonLink>
        </HeroActions>
        <HeroNote>Built for real estate. Your team stays in control of every chat.</HeroNote>
      </HeroInner>

      <ProductPreview />

      <HeroInner>
        <Trust aria-label="Highlights">
          <li>
            <MessageCircle aria-hidden /> Official WhatsApp Business Platform
          </li>
          <li>
            <Languages aria-hidden /> English, हिंदी and Hinglish
          </li>
          <li>
            <CalendarCheck aria-hidden /> Syncs visits to Google Calendar
          </li>
        </Trust>
      </HeroInner>
    </HeroWrap>
  );
}
