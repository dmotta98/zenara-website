import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "sm";

const variantClasses: Record<Variant, string> = {
  primary: "bg-terracotta text-cream hover:bg-terracotta-dark",
  secondary: "bg-beige text-ink hover:bg-light-brown/40 border border-light-brown",
  ghost: "text-terracotta hover:text-terracotta-dark underline underline-offset-4",
};

const sizeClasses: Record<Size, string> = {
  md: "px-6 py-3 text-sm",
  sm: "px-3 py-1.5 text-xs whitespace-nowrap",
};

const base = "inline-flex items-center justify-center rounded-full font-semibold transition-colors";

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: { variant?: Variant; size?: Size; children: ReactNode } & ComponentPropsWithoutRef<"button">) {
  return (
    <button className={`${base} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "className" | "children">) {
  return (
    <Link href={href} className={`${base} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </Link>
  );
}
