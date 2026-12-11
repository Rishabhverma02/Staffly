import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Providers } from "@/components/site/providers";

// The public website (home, privacy, terms, data deletion, contact). Styled with styled-components;
// it has its own root layout, so the dashboard's Tailwind styles don't apply here.
// Page sections live next to their routes: _landing for the home page, _legal for the policy pages,
// and <page>/_components for the rest. Header, footer, theme and shared UI are in components/site.

const sans = Geist({ variable: "--font-site-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-site-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Staffly: an AI sales assistant that replies to every lead on WhatsApp",
    template: "%s · Staffly",
  },
  description:
    "Staffly replies to every new lead on WhatsApp in seconds, in English, Hindi or Hinglish. " +
    "It answers from your business's own details, qualifies the lead and books visits.",
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <Providers>
          <Header />
          <main>{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
