import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { formatUyu, type Service } from "@/lib/data/services";

export function ServiceCard({ service }: { service: Service }) {
  const singleTier = service.tiers.find((tier) => tier.sessions === 1);

  return (
    <Card className="flex h-full flex-col">
      <h3 className="font-serif text-xl font-semibold text-ink">
        {service.name} — {service.durationMinutes} min
      </h3>
      <p className="mt-2 text-sm text-ink/70">{service.description}</p>
      {singleTier ? (
        <p className="mt-4 text-2xl font-semibold text-terracotta">{formatUyu(singleTier.total)}</p>
      ) : null}
      <div className="mt-auto pt-4">
        <LinkButton
          href="/turnos"
          variant="secondary"
          className="w-full"
          aria-label={`Reservar turno de ${service.name}, ${service.durationMinutes} min`}
        >
          Reservar turno
        </LinkButton>
      </div>
    </Card>
  );
}
