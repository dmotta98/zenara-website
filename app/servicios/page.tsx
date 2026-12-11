import type { Metadata } from "next";
import { Accordion } from "@/components/ui/Accordion";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PageIntro } from "@/components/layout/PageIntro";
import { ServiceCard } from "@/components/services/ServiceCard";
import { CuponerasGrid } from "@/components/services/CuponerasGrid";
import { services } from "@/lib/data/services";

export const metadata: Metadata = {
  title: "Servicios y precios — Zenara",
};

const policyItems = [
  {
    id: "vigencia",
    question: "Vigencia de las cuponeras",
    answer:
      "La vigencia de cada cuponera busca ofrecer flexibilidad, manteniendo la continuidad recomendada para obtener mejores resultados durante el tratamiento.",
  },
  {
    id: "organizacion",
    question: "Organización de las sesiones",
    answer:
      "La organización de las sesiones es responsabilidad del paciente. Una vez vencidas, las sesiones no utilizadas se consideran realizadas, salvo situaciones excepcionales previamente conversadas. Si necesitás reprogramar, avisá con 24 horas de anticipación.",
  },
  {
    id: "puntualidad",
    question: "Puntualidad",
    answer:
      "Sesiones de 30 minutos: se ruega llegar puntual. Sesiones de 50 y 80 minutos: se toleran hasta 10 minutos de demora; pasado ese tiempo la sesión finaliza en el horario originalmente agendado.",
  },
  {
    id: "uso",
    question: "Uso de la cuponera",
    answer:
      "La cuponera puede ser utilizada por vos o por la persona que elijas. Quien asista firmará la sesión correspondiente y esta será descontada de la cuponera.",
  },
  {
    id: "compromiso",
    question: "Compromiso de Zenara",
    answer:
      "Si por algún motivo debo reprogramar una sesión con menos de 24 horas de aviso, compensaré ese inconveniente agregando tiempo o un tratamiento complementario, según corresponda.",
  },
];

export default function ServiciosPage() {
  return (
    <div>
      <PageIntro
        eyebrow="Servicios y precios"
        title="Elegí el servicio que mejor te quede"
        description="Todos los precios en pesos uruguayos."
        tone="dark"
      />

      <div className="mx-auto max-w-5xl px-6 pt-10 pb-14">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      </div>

      <Section tone="beige">
        <SectionHeading tone="light" size="lg">
          Cuponeras: ahorrá comprando por sesiones
        </SectionHeading>
        <p className="mt-3 max-w-2xl text-ink/70">
          Una cuponera es un paquete de sesiones a precio reducido, para usar cuando quieras dentro de su vigencia —
          no es lo mismo que reservar una sesión suelta.
        </p>
        <div className="mt-8">
          <CuponerasGrid services={services} />
        </div>
      </Section>

      <Section tone="ink">
        <SectionHeading tone="dark" size="lg">
          Información <em className="text-terracotta italic">importante</em> para tu tratamiento
        </SectionHeading>
        <p className="mt-3 max-w-2xl text-cream/70">
          En Zenara creemos que el bienestar también se construye a través del compromiso, el respeto por el tiempo
          de cada persona y una buena comunicación.
        </p>
      </Section>

      <div className="mx-auto max-w-5xl px-6 py-10">
        <Accordion items={policyItems} />
      </div>
    </div>
  );
}
