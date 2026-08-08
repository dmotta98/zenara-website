import { Card } from "@/components/ui/Card";
import { formatUyu, type Service } from "@/lib/data/services";

export function PriceTable({ service }: { service: Service }) {
  return (
    <Card>
      <h3 className="font-serif text-xl font-semibold text-ink">
        {service.name} — {service.durationMinutes} min
      </h3>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-left text-ink/60">
            <th className="pb-2 font-medium">Cuponera</th>
            <th className="pb-2 font-medium">Precio/sesión</th>
            <th className="pb-2 font-medium text-right">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-brown/20">
          {service.tiers.map((tier) => (
            <tr key={tier.sessions}>
              <td className="py-2">
                {tier.sessions} sesion{tier.sessions > 1 ? "es" : ""}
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
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
