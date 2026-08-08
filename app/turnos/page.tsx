import type { Metadata } from "next";
import { contactInfo } from "@/lib/data/contact-info";

export const metadata: Metadata = {
  title: "Turnos — Zenara",
};

export default function TurnosPage() {
  // Set via NEXT_PUBLIC_CALCOM_LINK once the owner's Cal.com account/event types exist.
  // See docs/05-booking-integration.md and docs/09-open-questions.md.
  const calcomLink = process.env.NEXT_PUBLIC_CALCOM_LINK;

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl font-semibold text-ink">Coordiná tu turno</h1>
      <p className="mt-2 text-ink/70">
        Elegí el servicio y el horario que mejor te quede. Si preferís coordinar por mensaje, escribinos por
        WhatsApp.
      </p>

      <div className="mt-8 overflow-hidden rounded-3xl ring-1 ring-light-brown/20">
        {calcomLink ? (
          <iframe
            src={calcomLink}
            title="Calendario de turnos Zenara"
            className="h-[720px] w-full"
            loading="lazy"
          />
        ) : (
          <div className="flex h-64 flex-col items-center justify-center gap-3 bg-beige px-6 text-center">
            <p className="font-medium text-ink">El calendario todavía no está conectado.</p>
            <p className="text-sm text-ink/60">
              Escribinos por WhatsApp mientras tanto y coordinamos tu turno directamente.
            </p>
          </div>
        )}
      </div>

      <a
        href={contactInfo.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex items-center gap-2 text-terracotta hover:text-terracotta-dark font-semibold"
      >
        Coordinar por WhatsApp →
      </a>

      <p className="mt-8 text-xs text-ink/50">
        Al reservar, tu nombre y contacto se guardan para gestionar el turno. No se comparten con terceros.
      </p>
    </div>
  );
}
