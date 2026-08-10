import type { ReactNode } from "react";

type Tone = "terracotta" | "cream";

const toneClasses: Record<Tone, string> = {
  terracotta: "bg-terracotta text-cream",
  cream: "bg-cream text-ink ring-1 ring-light-brown/40",
};

export function Sticker({
  children,
  tone = "terracotta",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full text-center font-sans text-xs font-semibold uppercase tracking-wide shadow-sm ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
