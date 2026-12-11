"use client";

import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import styled, { css } from "styled-components";
import { DASHBOARD_PATH } from "@/components/site/info";
import { ButtonLink, Container } from "@/components/site/ui";

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

const Bar = styled.header<{ $raised: boolean }>`
  position: sticky;
  top: 0;
  z-index: 50;
  transition: background 0.25s ease, box-shadow 0.25s ease;
  background: rgba(255, 255, 255, 0);

  ${({ $raised, theme }) =>
    $raised &&
    css`
      background: rgba(255, 255, 255, 0.8);
      backdrop-filter: saturate(180%) blur(16px);
      -webkit-backdrop-filter: saturate(180%) blur(16px);
      box-shadow: 0 1px 0 ${theme.color.line};
    `}
`;

const Row = styled(Container)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  height: ${({ theme }) => theme.header};
`;

const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: ${({ theme }) => theme.color.ink};
  text-decoration: none;

  &:hover { color: ${({ theme }) => theme.color.ink}; }
  img { border-radius: 8px; }
`;

const NavLinks = styled.nav`
  display: flex;
  align-items: center;
  gap: 4px;

  a {
    padding: 8px 14px;
    border-radius: ${({ theme }) => theme.radius.pill};
    font-size: 15px;
    color: ${({ theme }) => theme.color.muted};
    text-decoration: none;
    transition: color 0.2s ease, background 0.2s ease;
  }
  a:hover { color: ${({ theme }) => theme.color.ink}; background: ${({ theme }) => theme.color.surfaceStrong}; }

  ${({ theme }) => theme.tablet} {
    display: none;
  }
`;

const End = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const MenuButton = styled.button`
  display: none;
  width: 44px;
  height: 44px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: ${({ theme }) => theme.color.ink};
  cursor: pointer;

  &:hover { background: ${({ theme }) => theme.color.surfaceStrong}; }

  ${({ theme }) => theme.tablet} {
    display: grid;
  }
`;

const Drawer = styled.nav`
  display: none;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  background: ${({ theme }) => theme.color.white};
  padding: 12px 20px 24px;

  a {
    display: block;
    padding: 14px 4px;
    font-size: 20px;
    color: ${({ theme }) => theme.color.ink};
    text-decoration: none;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }

  ${({ theme }) => theme.tablet} {
    display: block;
  }
`;

export function Header() {
  const [raised, setRaised] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setRaised(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Bar $raised={raised || open}>
      <Row>
        <Brand href="/">
          <Image src="/logo.png" alt="" width={30} height={30} preload />
          Staffly
        </Brand>
        <NavLinks aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </NavLinks>
        <End>
          <ButtonLink href={DASHBOARD_PATH}>Dashboard</ButtonLink>
          <MenuButton
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </MenuButton>
        </End>
      </Row>
      {open && (
        <Drawer id="site-menu" aria-label="Menu">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </Drawer>
      )}
    </Bar>
  );
}
