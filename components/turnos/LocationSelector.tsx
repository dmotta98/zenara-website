"use client";

import { useId } from "react";
import type { Location, LocationId } from "@/lib/data/locations";

/**
 * Step 1 on /turnos: which location the client books at. Real radio inputs
 * (visually hidden) give native arrow-key navigation and screen-reader
 * semantics; the card is the label. Selected state reuses terracotta as the
 * accent (ring + dot) while text stays ink on light backgrounds, so small
 * text keeps AA contrast (cream on terracotta is only ~3.7:1).
 */
export function LocationSelector({
  locations,
  value,
  onChange,
  className = "",
}: {
  locations: Location[];
  value: LocationId;
  onChange: (value: LocationId) => void;
  className?: string;
}) {
  const id = useId();
  const headingId = `${id}-heading`;

  return (
    <div className={className}>
      <h2 id={headingId} className="mb-3 text-lg text-ink">
        ¿Dónde te atendés?
      </h2>
      <div role="radiogroup" aria-labelledby={headingId} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {locations.map((location) => {
          const checked = location.id === value;
          return (
            <label
              key={location.id}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl px-5 py-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-terracotta ${
                checked ? "bg-beige ring-2 ring-terracotta" : "bg-cream ring-1 ring-light-brown/50 hover:bg-beige/60"
              }`}
            >
              <input
                type="radio"
                name={`${id}-location`}
                value={location.id}
                checked={checked}
                onChange={() => onChange(location.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  checked ? "border-terracotta" : "border-ink/40"
                }`}
              >
                {checked ? <span className="size-2.5 rounded-full bg-terracotta" /> : null}
              </span>
              <span className="flex flex-col">
                <span className="text-lg font-semibold text-ink">{location.name}</span>
                <span className="text-sm text-ink/80">{location.daysLabel}</span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
