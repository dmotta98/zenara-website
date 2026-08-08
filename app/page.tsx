import Image from "next/image";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { formatUyu, services } from "@/lib/data/services";

const featuredServices = services.filter((service) => service.featured);

export default function HomePage() {
  return (
    <div>
      <section className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-terracotta">
          <Image src="/logo.png" alt="Zenara" width={36} height={36} />
        </span>
        <h1 className="font-serif text-4xl font-semibold text-ink sm:text-5xl">
          Bienestar con compromiso, a tu ritmo.
        </h1>
        <p className="max-w-xl text-ink/70">
          Masajes y presoterapia pensados para vos. Reservá tu turno online y armá tu propia cuponera.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <LinkButton href="/turnos">Reservar turno</LinkButton>
          <LinkButton href="/servicios" variant="secondary">
            Ver servicios
          </LinkButton>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Los más elegidos</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {featuredServices.map((service) => {
            const startingTier = service.tiers[0];
            return (
              <Card key={service.id}>
                <h3 className="font-serif text-xl font-semibold text-ink">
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

      <section className="bg-beige">
        <div className="mx-auto max-w-3xl px-6 py-14 text-center">
          <h2 className="font-serif text-2xl font-semibold text-ink">Sobre Zenara</h2>
          <p className="mt-4 text-ink/70 leading-relaxed">
            Cada tratamiento es un trabajo en equipo, construido con compromiso y constancia. Si surge cualquier
            duda o situación particular, siempre podemos conversarla para encontrar la mejor solución.
          </p>
        </div>
      </section>
    </div>
  );
}
