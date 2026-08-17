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
      {/* overflow-x-auto contains the horizontal scroll to just the table on
          narrow screens instead of the whole page — 4 columns is tight
          below ~360px wide. min-w keeps columns from collapsing unreadably. */}
      <div className="mt-4 -mx-2 overflow-x-auto px-2">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="text-left text-ink/60">
              <th className="pb-2 font-medium">Cuponera</th>
              <th className="pb-2 font-medium">Precio/sesión</th>
              <th className="pb-2 font-medium text-right">Total</th>
              <th className="pb-2 font-medium text-right" />
            </tr>
          </thead>
          <tbody className="divide-y divide-light-brown/20">
            {bundleTiers.map((tier) => {
              const whatsappMessage = `Hola! Quiero comprar la cuponera de ${tier.sessions} sesiones de ${service.name} (${service.durationMinutes} min) — ${formatUyu(tier.total)}.`;
              return (
                <tr key={tier.sessions}>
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
                  <td className="py-2 text-right font-semibold text-terracotta">
                    {formatUyu(tier.total)}
                  </td>
                  <td className="py-2 text-right">
                    {/* py-2 (not py-0) so this stays a reasonable tap target on
                        mobile, not just bare text — min ~44px targets matter
                        more on a touch screen than on desktop. */}
                    <LinkButton
                      href={`${contactInfo.whatsappUrl}?text=${encodeURIComponent(whatsappMessage)}`}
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
