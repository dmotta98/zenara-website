"use client";

type Option = { value: string; label: string };

export function PillTabs({
  options,
  value,
  onChange,
  className = "",
}: {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              active ? "bg-terracotta text-cream" : "bg-beige text-ink/70 hover:bg-light-brown/40"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
