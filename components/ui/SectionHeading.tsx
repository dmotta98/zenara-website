import type { ReactNode } from "react";

type Tone = "light" | "dark";
type Size = "lg" | "xl";
type Align = "left" | "center";

const toneClasses: Record<Tone, string> = {
  light: "text-ink",
  dark: "text-cream",
};

const sizeClasses: Record<Size, string> = {
  lg: "text-3xl sm:text-4xl",
  xl: "text-4xl sm:text-5xl",
};

export function SectionHeading({
  children,
  tone = "light",
  size = "lg",
  align = "left",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  size?: Size;
  align?: Align;
  className?: string;
}) {
  return (
    <h2
      className={`font-semibold leading-tight ${toneClasses[tone]} ${sizeClasses[size]} ${
        align === "center" ? "text-center" : "text-left"
      } ${className}`}
    >
      {children}
    </h2>
  );
}
