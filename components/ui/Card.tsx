import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl bg-white shadow-sm ring-1 ring-light-brown/20 p-6 ${className}`}>
      {children}
    </div>
  );
}
