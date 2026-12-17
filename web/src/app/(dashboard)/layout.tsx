import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { AppGlobalStyle, StyleProvider } from "@/styles";
import "../globals.css"; // Tailwind, until every dashboard area has moved to styled-components

const sans = Geist({ variable: "--font-body", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Staffly", template: "%s · Staffly" },
  description: "Your AI employee for leads, customer questions and bookings on WhatsApp and email.",
};

// Runs before paint so the saved or OS theme applies without a light-mode flash.
const themeScript = `(function(){try{var t=localStorage.getItem("staffly-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function DashboardRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <StyleProvider>
          <AppGlobalStyle />
          {children}
        </StyleProvider>
      </body>
    </html>
  );
}
