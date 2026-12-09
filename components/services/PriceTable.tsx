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
      {/* Below sm the "Comprar" column is dropped and each row is the tap
          target (stretched link, see below), so 3 columns fit at 320px with
          no inner scroll. From sm up the 4-column table keeps a 420px floor;
          overflow-x-auto contains any scroll to the table, not the page. */}
      <div className="mt-4 -mx-2 overflow-x-auto px-2">
        <table className="w-full text-sm sm:min-w-[420px]">
          <thead>
            <tr className="text-left text-ink/60">
              <th className="pb-2 font-medium">Cuponera</th>
              <th className="pb-2 font-medium">Precio/sesión</th>
              <th className="pb-2 font-medium text-right">Total</th>
              <th className="hidden pb-2 font-medium text-right sm:table-cell" />
            </tr>
          </thead>
          <tbody className="divide-y divide-light-brown/20">
            {bundleTiers.map((tier) => {
              const whatsappMessage = `Hola! Quiero comprar la cuponera de ${tier.sessions} sesiones de ${service.name} (${service.durationMinutes} min) — ${formatUyu(tier.total)}.`;
              const whatsappHref = `${contactInfo.whatsappUrl}?text=${encodeURIComponent(whatsappMessage)}`;
              return (
                // `relative` makes the row the containing block for the mobile
                // link's after:absolute overlay, so the whole row is tappable
                // while the table keeps valid semantics (the link lives in a cell).
                <tr key={tier.sessions} className="relative max-sm:active:bg-beige/60">
                  <td className="py-2">
                    {tier.sessions} sesiones
                    {tier.validityMonths ? (
                      <span className="block text-xs text-ink/50">
                        vigencia {tier.validityMonths} mes{tier.validityMonths > 1 ? "es" : ""}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 text-ink/70">
                    {tier.pricePerSession ? formatUyu(tier.pricePerSession) : "—"}
                  </td>
                  <td className="whitespace-nowrap py-2 text-right font-semibold text-terracotta">
                    {formatUyu(tier.total)}
                    {/* Mobile-only (sm:hidden, so desktop screen readers don't
                        hear the purchase link twice). The chevron is the visible
                        affordance; the after: overlay stretches it over the row. */}
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Comprar cuponera de ${tier.sessions} sesiones de ${service.name} (${service.durationMinutes} min) por WhatsApp`}
                      className="ml-1 font-normal text-ink/40 outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-terracotta sm:hidden"
                    >
                      <span aria-hidden="true">›</span>
                    </a>
                  </td>
                  <td className="hidden py-2 text-right sm:table-cell">
                    {/* py-2 (not py-0) keeps a reasonable tap target on
                        touch-capable sm+ screens, not just bare text. */}
                    <LinkButton
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="ghost"
                      className="px-0 py-2 text-xs"
                    >
                      Comprar →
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
