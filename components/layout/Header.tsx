import Image from "next/image";
import Link from "next/link";
import { LinkButton } from "@/components/ui/Button";

const leftLinks = [
  { href: "/servicios", label: "Servicios" },
  { href: "/turnos", label: "Turnos" },
];

const rightLinks = [
  { href: "/preguntas-frecuentes", label: "FAQ" },
  { href: "/contacto", label: "Contacto" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-light-brown/30 bg-cream/95 backdrop-blur">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center px-6 py-4 sm:grid-cols-3">
        <nav className="hidden items-center gap-4 border-r border-light-brown/30 pr-4 sm:flex">
          {leftLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs font-semibold uppercase tracking-wide text-ink/80 hover:text-terracotta"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Link href="/" className="flex items-center justify-center gap-3 sm:justify-self-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-terracotta">
            <Image src="/logo.png" alt="Zenara" width={24} height={24} className="opacity-95" />
          </span>
          <span className="font-serif text-xl font-semibold text-ink">Zenara</span>
        </Link>

        <div className="hidden items-center justify-end gap-4 border-l border-light-brown/30 pl-4 sm:flex">
          {rightLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-xs font-semibold uppercase tracking-wide text-ink/80 hover:text-terracotta"
            >
              {link.label}
            </Link>
          ))}
          <LinkButton href="/turnos" variant="primary" className="px-4 py-2 text-xs">
            Reservar turno
          </LinkButton>
        </div>
      </div>

      <nav className="flex items-center gap-4 overflow-x-auto px-6 pb-3 sm:hidden">
        {[...leftLinks, ...rightLinks].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-ink/80"
          >
            {link.label}
          </Link>
        ))}
        <LinkButton href="/turnos" variant="primary" className="ml-auto whitespace-nowrap px-4 py-2 text-xs">
          Reservar turno
        </LinkButton>
      </nav>
    </header>
  );
}
