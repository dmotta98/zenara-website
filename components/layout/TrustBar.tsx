import type { ReactNode } from "react";

type TrustItem = { icon: ReactNode; label: string };

export function TrustBar({ items }: { items: TrustItem[] }) {
  return (
    <div className="border-y border-light-brown/30 bg-ink">
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 px-6 py-8 sm:grid-cols-4">
        {items.map((item, index) => (
          <div key={index} className="flex flex-col items-center gap-2 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-terracotta text-cream">
              {item.icon}
            </span>
            <p className="text-xs font-semibold uppercase tracking-wide text-cream/80">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
