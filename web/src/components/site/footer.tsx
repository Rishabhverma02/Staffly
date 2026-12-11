"use client";

import Image from "next/image";
import Link from "next/link";
import styled from "styled-components";
import { DASHBOARD_PATH, site } from "@/components/site/info";
import { Container } from "@/components/site/ui";

const Bar = styled.footer`
  position: relative;
  overflow: hidden;
  padding: 80px 0 0;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  background: ${({ theme }) => theme.color.white};
  font-size: 15px;
  color: ${({ theme }) => theme.color.muted};
`;

const Top = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) repeat(3, minmax(0, 1fr));
  gap: 48px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  ${({ theme }) => theme.mobile} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 36px 24px;
  }
`;

const About = styled.div`
  ${({ theme }) => theme.tablet} {
    grid-column: 1 / -1;
  }

  p { margin: 16px 0 0; max-width: 320px; }
`;

const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 600;
  color: ${({ theme }) => theme.color.ink};
  text-decoration: none;

  &:hover { color: ${({ theme }) => theme.color.ink}; }
  img { border-radius: 7px; }
`;

const Column = styled.nav`
  h2 {
    margin: 0 0 16px;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${({ theme }) => theme.color.faint};
  }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  a { color: ${({ theme }) => theme.color.text}; text-decoration: none; }
  a:hover { color: ${({ theme }) => theme.color.ink}; text-decoration: underline; }
`;

const Bottom = styled(Container)`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 24px;
  margin-top: 64px;
  padding-top: 24px;
  padding-bottom: 24px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  font-size: 14px;
`;

// The big wordmark at the very bottom of the page.
const Wordmark = styled.div`
  font-size: clamp(96px, 24vw, 340px);
  font-weight: 600;
  line-height: 0.78;
  letter-spacing: -0.06em;
  text-align: center;
  user-select: none;
  background: linear-gradient(180deg, ${({ theme }) => theme.color.surfaceStrong} 0%, ${({ theme }) => theme.color.white} 95%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  margin-bottom: -0.08em;
`;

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
