"use client";

import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ButtonLink } from "./Button.styled";
import { Bar, Brand, Drawer, End, MenuButton, NavLinks, Row } from "./Header.styled";
import { DASHBOARD_PATH, navLinks } from "./siteInfo";

// The website's top bar. It turns frosted once the page scrolls, and has a menu on small screens.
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
          {navLinks.map((l) => (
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
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </Drawer>
      )}
    </Bar>
  );
}
