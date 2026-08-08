import type { Metadata } from "next";
import { Accordion } from "@/components/ui/Accordion";
import { faqItems } from "@/lib/data/faq";

export const metadata: Metadata = {
  title: "Preguntas frecuentes — Zenara",
};

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl font-semibold text-ink">Preguntas frecuentes</h1>
      <p className="mt-2 text-ink/70">Las dudas más comunes sobre cuponeras, turnos y pagos.</p>
      <div className="mt-8">
        <Accordion items={faqItems} />
      </div>
    </div>
  );
}
