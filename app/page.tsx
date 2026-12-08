import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Sticker } from "@/components/ui/Sticker";
import { TrustBar } from "@/components/layout/TrustBar";
import { CalendarIcon, CardIcon, HeartHandIcon, TicketIcon } from "@/components/ui/icons";
import { formatUyu, services } from "@/lib/data/services";

const featuredServices = services.filter((service) => service.featured);

const minPricePerSession = Math.min(
  ...services.flatMap((service) => service.tiers.map((tier) => tier.pricePerSession ?? tier.total)),
);

const trustItems = [
  { icon: <CalendarIcon className="h-5 w-5" />, label: "Turnos online" },
  { icon: <TicketIcon className="h-5 w-5" />, label: "Cuponeras flexibles" },
  {
    icon: <HeartHandIcon className="h-5 w-5" />,
    label: "Atención personalizada",
  },
  { icon: <CardIcon className="h-5 w-5" />, label: "Medios de pago" },
];

const valueProps = [
  {
    title: "Compromiso y constancia",
    description: "Cada tratamiento es un trabajo en equipo, pensado para sostenerse en el tiempo.",
  },
  {
    title: "Respeto por tu tiempo",
    description: "Turnos puntuales y una comunicación clara antes, durante y después de cada sesión.",
  },
  {
    title: "Buena comunicación",
    description: "Cualquier duda o situación particular la conversamos para encontrar la mejor solución.",
  },
];

export default function HomePage() {
  return (
    <div>
      <section className="relative">
        <Photo slot="hero" alt="" sizes="100vw" priority shape="rect" className="h-[420px] w-full sm:h-[520px]" />
        <div className="px-6 py-6 sm:absolute sm:right-8 sm:bottom-8 sm:max-w-md sm:px-0 sm:py-0">
          <div className="rounded-3xl bg-cream/95 p-6 shadow-lg ring-1 ring-light-brown/30 backdrop-blur sm:p-8">
            <span className="font-sans text-xs font-semibold uppercase tracking-wide text-terracotta italic">
              Bienestar a tu ritmo
            </span>
            <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">Bienestar con compromiso, a tu ritmo.</h1>
            <p className="mt-3 text-ink/70">
              Masajes y presoterapia pensados para vos. Reservá tu turno online y armá tu propia cuponera.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-beige px-4 py-2 text-sm font-semibold text-ink ring-1 ring-light-brown/40">
                Desde {formatUyu(minPricePerSession)}
              </span>
              <LinkButton href="/turnos">Reservar turno</LinkButton>
            </div>
          </div>
        </div>
      </section>

      <TrustBar items={trustItems} />

      <section className="mx-auto max-w-5xl px-6 py-14">
        <h2 className="text-2xl font-semibold text-ink sm:text-3xl">Los más elegidos</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {featuredServices.map((service) => {
            const startingTier = service.tiers[0];
            return (
              <Card key={service.id}>
                <Photo
                  slot={`service:${service.id}`}
                  alt={service.name}
                  sizes="(min-width: 640px) 50vw, 100vw"
                  shape="rect"
                  className="mb-4 h-32"
                />
                <h3 className="text-xl font-semibold text-ink">
                  {service.name} — {service.durationMinutes} min
                </h3>
                <p className="mt-2 text-sm text-ink/60">Desde</p>
                <p className="text-2xl font-semibold text-terracotta">{formatUyu(startingTier.total)}</p>
                <div className="mt-4">
                  <LinkButton href="/servicios" variant="ghost">
                    Ver todas las cuponeras →
                  </LinkButton>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <Section tone="ink">
        <div className="flex flex-wrap items-center gap-4">
          <SectionHeading tone="dark" size="xl">
            Bienestar <em className="text-terracotta italic">pensado</em> para vos
          </SectionHeading>
          <Sticker className="hidden sm:flex">Zenara</Sticker>
        </div>

        <div className="mt-10 grid gap-8 sm:grid-cols-2 sm:items-center">
          <Photo slot="about" alt="Sobre Zenara" sizes="(min-width: 640px) 50vw, 100vw" shape="rect" className="h-64" />
          <div>
            <h3 className="text-xl font-semibold text-cream">Sobre Zenara</h3>
            <p className="mt-4 leading-relaxed text-cream/70">
              Cada tratamiento es un trabajo en equipo, construido con compromiso y constancia. Si surge cualquier duda
              o situación particular, siempre podemos conversarla para encontrar la mejor solución.
            </p>
          </div>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-[1fr_1.2fr] sm:items-center">
          <Photo slot="arch" alt="" sizes="224px" shape="arch" className="mx-auto h-72 w-56" />
          <div className="grid gap-6">
            {valueProps.map((prop) => (
              <div key={prop.title}>
                <h4 className="text-lg font-semibold text-cream">{prop.title}</h4>
                <p className="mt-1 text-sm leading-relaxed text-cream/70">{prop.description}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
