import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Footer, Header } from "@/components/site";
import { SiteGlobalStyle, StyleProvider } from "@/styles";

// The public website (home, privacy, terms, data deletion, contact). It has its own root layout.
// Home page sections are in _landing, the policy page layout in _legal, other pages' parts in <page>/_components.
// See docs/FRONTEND_STRUCTURE.md.

const sans = Geist({ variable: "--font-body", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });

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
        <StyleProvider>
          <SiteGlobalStyle />
          <Header />
          <main>{children}</main>
          <Footer />
        </StyleProvider>
      </body>
    </html>
  );
}
