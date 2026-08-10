import { PriceTable } from "@/components/services/PriceTable";
import type { Service } from "@/lib/data/services";

export function CuponerasGrid({ services }: { services: Service[] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {services.map((service) => (
        <PriceTable key={service.id} service={service} />
      ))}
    </div>
  );
}
