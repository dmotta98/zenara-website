"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkButton } from "@/components/ui/Button";
import { AccountMenu } from "@/components/auth/AccountMenu";

const leftLinks = [
  { href: "/servicios", label: "Servicios" },
  { href: "/turnos", label: "Turnos" },
];

const rightLinks = [
  { href: "/preguntas-frecuentes", label: "FAQ" },
  { href: "/contacto", label: "Contacto" },
];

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
export function HeaderNav({ isLoggedIn }: { isLoggedIn: boolean }) {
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
          {/* Image fills the badge edge-to-edge instead of sitting inset on a
              separate bg-terracotta circle: logo.png has its own solid
              terracotta fill baked in, and it's a slightly different shade
              (#a95f3a) than --color-terracotta (#b5643c) — inset on a
              differently-colored circle, the square edges show through. */}
          <span className="relative h-10 w-10 overflow-hidden rounded-full">
            <Image src="/logo.png" alt="Zenara" fill className="object-cover" />
          </span>
          <span className="font-serif text-xl font-semibold text-ink">Zenara</span>
        </Link>

        <div className="hidden items-center justify-end gap-3 border-l border-light-brown/30 pl-4 sm:flex">
          {rightLinks.map((link) => (
            <Link key={link.href} href={link.href} className={navLinkClass(isActive(pathname, link.href))}>
              {link.label}
            </Link>
          ))}
          {accountSlotDesktop}
        </div>
      </div>

      <nav className="flex items-center gap-4 overflow-x-auto px-6 pb-3 sm:hidden">
        {[...leftLinks, ...rightLinks].map((link) => (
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
