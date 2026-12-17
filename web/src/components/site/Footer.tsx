"use client";

import Image from "next/image";
import Link from "next/link";
import { About, Bar, Bottom, Brand, Column, Top, Wordmark } from "./Footer.styled";
import { DASHBOARD_PATH, site } from "./siteInfo";

export function Footer() {
  return (
    <Bar>
      <Top>
        <About>
          <Brand href="/">
            <Image src="/logo.png" alt="" width={28} height={28} />
            {site.name}
          </Brand>
          <p>The AI sales assistant that replies to every lead on WhatsApp, in seconds.</p>
        </About>
        <Column aria-label="Product">
          <h2>Product</h2>
          <ul>
            <li><Link href="/#features">Features</Link></li>
            <li><Link href="/#how-it-works">How it works</Link></li>
            <li><Link href="/#faq">FAQ</Link></li>
            <li><Link href={DASHBOARD_PATH}>Dashboard</Link></li>
          </ul>
        </Column>
        <Column aria-label="Legal">
          <h2>Legal</h2>
          <ul>
            <li><Link href="/privacy">Privacy Policy</Link></li>
            <li><Link href="/terms">Terms of Service</Link></li>
            <li><Link href="/data-deletion">Data deletion</Link></li>
          </ul>
        </Column>
        <Column aria-label="Company">
          <h2>Company</h2>
          <ul>
            <li><Link href="/contact">Contact</Link></li>
            <li><a href={`mailto:${site.email}`}>Email us</a></li>
          </ul>
        </Column>
      </Top>
      <Bottom>
        <span>
          © 2026 {site.name}. Operated by {site.operator}, {site.location}.
        </span>
        <span>Made in India</span>
      </Bottom>
      <Wordmark aria-hidden>{site.name}</Wordmark>
    </Bar>
  );
}
