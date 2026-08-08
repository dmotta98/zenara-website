import Image from "next/image";
import Link from "next/link";

const navLinks = [
  { href: "/servicios", label: "Servicios" },
  { href: "/turnos", label: "Turnos" },
  { href: "/preguntas-frecuentes", label: "F&Q" },
  { href: "/contacto", label: "Contacto" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-light-brown/30 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-terracotta">
            <Image src="/logo.png" alt="Zenara" width={24} height={24} className="opacity-95" />
          </span>
          <span className="font-serif text-xl font-semibold text-ink">Zenara</span>
        </Link>
        <nav className="hidden gap-6 sm:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-ink/80 hover:text-terracotta"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/turnos"
          className="rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-cream hover:bg-terracotta-dark"
        >
          Reservar turno
        </Link>
      </div>
      <nav className="flex gap-4 overflow-x-auto px-6 pb-3 sm:hidden">
        {navLinks.map((link) => (
          <Link key={link.href} href={link.href} className="whitespace-nowrap text-sm font-medium text-ink/80">
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
