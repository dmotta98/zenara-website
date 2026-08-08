import type { Metadata } from "next";
import { PriceTable } from "@/components/services/PriceTable";
import { Accordion } from "@/components/ui/Accordion";
import { LinkButton } from "@/components/ui/Button";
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
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-serif text-3xl font-semibold text-ink">Servicios y precios</h1>
      <p className="mt-2 max-w-2xl text-ink/70">
        Todos los precios en pesos uruguayos. Elegí la duración y la cuponera que mejor se adapte a tu tratamiento.
      </p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {services.map((service) => (
          <PriceTable key={service.id} service={service} />
        ))}
      </div>

      <div className="mt-10">
        <LinkButton href="/turnos">Reservar turno</LinkButton>
      </div>

      <h2 className="mt-16 font-serif text-2xl font-semibold text-ink">
        Información importante para tu tratamiento
      </h2>
      <p className="mt-2 max-w-2xl text-ink/70">
        En Zenara creemos que el bienestar también se construye a través del compromiso, el respeto por el tiempo de
        cada persona y una buena comunicación.
      </p>
      <div className="mt-6">
        <Accordion items={policyItems} />
      </div>
    </div>
  );
}
