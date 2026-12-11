import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { contactInfo } from "@/lib/data/contact-info";
import { formatUyu, type Service } from "@/lib/data/services";

export function PriceTable({ service }: { service: Service }) {
  const bundleTiers = service.tiers.filter((tier) => tier.sessions > 1);

  return (
    <Card>
      <h3 className="font-serif text-xl font-semibold text-ink">
        {service.name} — {service.durationMinutes} min
      </h3>
      {/* Below lg the "Comprar" column is dropped and each row is the tap
          target (stretched link, see below), so 3 columns fit at 320px and in
          the narrow 2-column card grid (sm..lg) with no inner scroll. From lg
          up the 4-column table keeps a 420px floor; overflow-x-auto contains
          any scroll to the table, not the page. */}
      <div className="mt-4 -mx-2 overflow-x-auto px-2">
        <table className="w-full text-sm lg:min-w-[420px]">
          <thead>
            <tr className="text-left text-ink/70">
              <th className="pb-2 font-medium">Cuponera</th>
              <th className="pb-2 font-medium">Precio/sesión</th>
              <th className="pb-2 font-medium text-right">Total</th>
              <th className="hidden pb-2 font-medium text-right lg:table-cell" />
            </tr>
          </thead>
          <tbody className="divide-y divide-light-brown/20">
            {bundleTiers.map((tier) => {
              const whatsappMessage = `Hola! Quiero comprar la cuponera de ${tier.sessions} sesiones de ${service.name} (${service.durationMinutes} min) — ${formatUyu(tier.total)}.`;
              const whatsappHref = `${contactInfo.whatsappUrl}?text=${encodeURIComponent(whatsappMessage)}`;
              const purchaseLabel = `Comprar cuponera de ${tier.sessions} sesiones de ${service.name} (${service.durationMinutes} min) por WhatsApp`;
              return (
                // `relative` makes the row the containing block for the mobile
                // link's after:absolute overlay, so the whole row is tappable
                // while the table keeps valid semantics (the link lives in a cell).
                <tr key={tier.sessions} className="relative max-lg:active:bg-beige/60">
                  <td className="py-2">
                    {tier.sessions} sesiones
                    {tier.validityMonths ? (
                      <span className="block text-xs text-ink/70">
                        vigencia {tier.validityMonths} mes{tier.validityMonths > 1 ? "es" : ""}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 text-ink/70">
                    {tier.pricePerSession ? formatUyu(tier.pricePerSession) : "—"}
                  </td>
                  <td className="whitespace-nowrap py-2 text-right font-semibold text-ink">
                    {formatUyu(tier.total)}
                    {/* Mobile-only (lg:hidden, so desktop screen readers don't
                        hear the purchase link twice). The chevron is the visible
                        affordance; the after: overlay stretches it over the row. */}
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={purchaseLabel}
                      className="ml-1 font-normal text-ink/40 outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-terracotta lg:hidden"
                    >
                      <span aria-hidden="true">›</span>
                    </a>
                  </td>
                  <td className="hidden py-2 pl-2 text-right lg:table-cell">
                    <LinkButton
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="secondary"
                      size="sm"
                      aria-label={purchaseLabel}
                    >
                      Comprar
                    </LinkButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
