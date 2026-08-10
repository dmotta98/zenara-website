import type { Metadata } from "next";
import { Accordion } from "@/components/ui/Accordion";
import { PageIntro } from "@/components/layout/PageIntro";
import { faqItems } from "@/lib/data/faq";

export const metadata: Metadata = {
  title: "Preguntas frecuentes — Zenara",
};

export default function FaqPage() {
  return (
    <div>
      <PageIntro
        eyebrow="Ayuda"
        title="Preguntas frecuentes"
        description="Las dudas más comunes sobre cuponeras, turnos y pagos."
      />
      <div className="mx-auto max-w-3xl px-6 pb-14">
        <Accordion items={faqItems} />
      </div>
    </div>
  );
}
