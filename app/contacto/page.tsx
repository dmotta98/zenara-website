import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { Card } from "@/components/ui/Card";
import { PageIntro } from "@/components/layout/PageIntro";
import { contactInfo } from "@/lib/data/contact-info";

export const metadata: Metadata = {
  title: "Contacto — Zenara",
};

export default function ContactoPage() {
  return (
    <div>
      <PageIntro
        eyebrow="Contacto"
        title="¿Tenés dudas antes de reservar?"
        description="Escribinos y te respondemos a la brevedad."
      />

      <div className="mx-auto max-w-4xl px-6 pb-14">
        <div className="grid gap-8 sm:grid-cols-2">
          <Card>
            <ContactForm />
          </Card>

          <div className="space-y-6">
            <Card>
              <h2 className="text-lg font-semibold text-ink">Canales directos</h2>
              <ul className="mt-3 space-y-2 text-ink/80">
                <li>
                  <a href={contactInfo.whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta">
                    WhatsApp
                  </a>
                </li>
                <li>{contactInfo.phoneDisplay}</li>
                <li>{contactInfo.addressDisplay}</li>
                <li>
                  <a href={contactInfo.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-terracotta">
                    Instagram
                  </a>
                </li>
              </ul>
            </Card>

            {/* No bank details here on purpose: a transfer only makes sense
                tied to a booking (amount + reference), which the post-booking
                panel on /turnos shows. See docs/05-booking-integration.md. */}
            <Card>
              <h2 className="text-lg font-semibold text-ink">Pagos</h2>
              <p className="mt-3 text-sm text-ink/80">
                Trabajamos con transferencia bancaria. Al reservar tu turno te mostramos los datos para transferir y el
                monto de la seña.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
