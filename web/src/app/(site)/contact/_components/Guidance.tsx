"use client";

import { Building2, Mail, MapPin } from "lucide-react";
import Link from "next/link";
import { site } from "@/components/site/info";
import { GuideCard, InfoCard, Side } from "./contact.styled";

export function Guidance() {
  return (
    <Side>
      <InfoCard>
        <span>
          <Mail aria-hidden />
        </span>
        <div>
          <h3>Email</h3>
          <p>
            <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
        </div>
      </InfoCard>
      <InfoCard>
        <span>
          <MapPin aria-hidden />
        </span>
        <div>
          <h3>Location</h3>
          <p>{site.location}</p>
        </div>
      </InfoCard>
      <InfoCard>
        <span>
          <Building2 aria-hidden />
        </span>
        <div>
          <h3>Operated by</h3>
          <p>{site.operator}</p>
        </div>
      </InfoCard>

      <GuideCard>
        <h3>Helpful to include</h3>
        <ol>
          <li>What you sell, and in which cities.</li>
          <li>Roughly how many WhatsApp enquiries you get in a month.</li>
          <li>Who replies to them today, and when.</li>
        </ol>
        <p>
          Want your data deleted? See <Link href="/data-deletion">Data deletion</Link>.
        </p>
      </GuideCard>
    </Side>
  );
}
