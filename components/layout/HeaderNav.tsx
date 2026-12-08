"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/Button";
import { AccountMenu } from "@/components/auth/AccountMenu";

const leftLinks = [
  { href: "/servicios", label: "Servicios" },
  { href: "/turnos", label: "Turnos" },
];

// FAQ/Contacto were deliberately dropped from the header (not an accident of
// the merge) to save space on mobile — they're still reachable from the
// Footer. Don't re-add them here without checking with Diego first.

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function navLinkClass(active: boolean) {
  return active
    ? "text-xs font-semibold uppercase tracking-wide text-terracotta underline underline-offset-4"
    : "text-xs font-semibold uppercase tracking-wide text-ink/80 hover:text-terracotta";
}

// Client component: needs usePathname() for the active-link highlight, and
// renders AccountMenu (also client, for the sign-out dropdown). Whether a
// session exists is decided server-side in Header.tsx (cookies() only works
// there) and passed down as a plain boolean — the only thing this component
// needs to know from the server.
export function HeaderNav({ isLoggedIn, logo }: { isLoggedIn: boolean; logo: ReactNode }) {
  const pathname = usePathname();

  const accountSlotDesktop = isLoggedIn ? (
    <AccountMenu />
  ) : (
    <LinkButton href="/ingresar" variant="secondary" className="shrink-0 whitespace-nowrap px-4 py-2 text-xs">
      Ingresar
    </LinkButton>
  );

  const accountSlotMobile = isLoggedIn ? (
    <AccountMenu className="ml-auto" />
  ) : (
    <LinkButton href="/ingresar" variant="secondary" className="ml-auto shrink-0 whitespace-nowrap px-3 py-1.5 text-xs">
      Ingresar
    </LinkButton>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-light-brown/30 bg-cream/95 backdrop-blur">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center px-6 py-4 sm:grid-cols-3">
        <nav className="hidden items-center gap-4 border-r border-light-brown/30 pr-4 sm:flex">
          {leftLinks.map((link) => (
            <Link key={link.href} href={link.href} className={navLinkClass(isActive(pathname, link.href))}>
              {link.label}
            </Link>
          ))}
        </nav>

        <Link href="/" className="flex items-center justify-center gap-3 sm:justify-self-center">
          {/* Badge is the server-rendered <Logo /> (components/ui/Logo.tsx): it fills
              the circle edge-to-edge instead of sitting inset on a separate
              bg-terracotta circle, because logo.png has its own solid terracotta
              fill (#a95f3a, not --color-terracotta #b5643c) and an inset image
              would show square edges. */}
          {logo}
          <span className="font-serif text-xl font-semibold text-ink">Zenara</span>
        </Link>

        <div className="hidden items-center justify-end sm:flex">{accountSlotDesktop}</div>
      </div>

      <nav className="flex items-center gap-4 overflow-x-auto px-6 pb-3 sm:hidden">
        {leftLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`whitespace-nowrap ${navLinkClass(isActive(pathname, link.href))}`}
          >
            {link.label}
          </Link>
        ))}
        {accountSlotMobile}
      </nav>
    </header>
  );
}
