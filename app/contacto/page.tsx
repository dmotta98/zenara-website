import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { Card } from "@/components/ui/Card";
import { PageIntro } from "@/components/layout/PageIntro";
import { bankInfo } from "@/lib/data/bank-info";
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

            <Card>
              <h2 className="text-lg font-semibold text-ink">Transferencia bancaria</h2>
              <dl className="mt-3 space-y-1 text-sm text-ink/80">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Banco</dt>
                  <dd>{bankInfo.bankName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Tipo de cuenta</dt>
                  <dd>{bankInfo.accountType}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Número de cuenta</dt>
                  <dd>{bankInfo.accountNumber}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Alias</dt>
                  <dd>{bankInfo.alias}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink/50">Titular</dt>
                  <dd>{bankInfo.accountHolder}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-ink/50">Pago con Mercado Pago disponible próximamente.</p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
