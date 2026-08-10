import Link from "next/link";
import { contactInfo } from "@/lib/data/contact-info";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-light-brown/30 bg-beige">
      <div className="mx-auto max-w-5xl px-6 py-10 grid gap-8 sm:grid-cols-3">
        <div>
          <p className="font-serif text-lg font-semibold text-ink">Zenara</p>
          <p className="mt-2 text-sm text-ink/70">
            Bienestar construido con compromiso, respeto por tu tiempo y buena comunicación.
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">Navegación</p>
          <ul className="mt-2 space-y-1 text-sm text-ink/70">
            <li><Link href="/servicios" className="hover:text-terracotta">Servicios</Link></li>
            <li><Link href="/turnos" className="hover:text-terracotta">Turnos</Link></li>
            <li><Link href="/preguntas-frecuentes" className="hover:text-terracotta">Preguntas frecuentes</Link></li>
            <li><Link href="/contacto" className="hover:text-terracotta">Contacto</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">Contacto</p>
          <ul className="mt-2 space-y-1 text-sm text-ink/70">
            <li>{contactInfo.phoneDisplay}</li>
            <li>{contactInfo.addressDisplay}</li>
            <li>
              <a href={contactInfo.whatsappUrl} className="hover:text-terracotta" target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
              {" · "}
              <a href={contactInfo.instagramUrl} className="hover:text-terracotta" target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-light-brown/30 px-6 py-4 text-center text-xs text-ink/50">
        © {new Date().getFullYear()} Zenara. Todos los derechos reservados.
      </div>
    </footer>
  );
}
