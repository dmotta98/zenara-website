export type SessionTier = {
  sessions: number;
  pricePerSession?: number;
  total: number;
  validityMonths?: number;
};

export type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  /**
   * DRAFT copy — generic placeholder, not sourced from the owner (assets/ only
   * has pricing/policies, no service descriptions). Needs her review before
   * launch; don't treat as verified therapeutic/technique claims.
   */
  description: string;
  /** Shown on Home as "más elegidos" until real booking data justifies ranking (see docs/08-roadmap.md Phase 3). */
  featured: boolean;
  tiers: SessionTier[];
};

// Source: assets/ZENARA_NUEVOS PRECIOS.pdf — see docs/02-services-pricing.md
export const services: Service[] = [
  {
    id: "masaje-botas-30",
    name: "Masaje / Botas",
    durationMinutes: 30,
    description:
      "Una sesión breve que combina masaje manual con presoterapia (botas de compresión), ideal para una pausa corta de relajación y bienestar.",
    featured: true,
    tiers: [
      { sessions: 1, total: 850 },
      { sessions: 4, pricePerSession: 775, total: 3100, validityMonths: 2 },
      { sessions: 6, pricePerSession: 733, total: 4400, validityMonths: 2 },
      { sessions: 10, pricePerSession: 710, total: 7100, validityMonths: 3 },
    ],
  },
  {
    id: "masaje-50",
    name: "Masaje",
    durationMinutes: 50,
    description:
      "Un masaje de cuerpo completo pensado para aliviar tensión y favorecer la relajación general, con tiempo suficiente para las zonas que más lo necesiten.",
    featured: true,
    tiers: [
      { sessions: 1, total: 1600 },
      { sessions: 4, pricePerSession: 1450, total: 5800, validityMonths: 2 },
      { sessions: 6, pricePerSession: 1383, total: 8300, validityMonths: 2 },
      { sessions: 10, pricePerSession: 1330, total: 13300, validityMonths: 3 },
    ],
  },
  {
    id: "masaje-80",
    name: "Masaje",
    durationMinutes: 80,
    description:
      "La sesión más extendida, pensada para un trabajo más completo y con más tiempo dedicado a cada zona del cuerpo.",
    featured: false,
    tiers: [
      { sessions: 1, total: 2450 },
      { sessions: 4, pricePerSession: 2250, total: 9000, validityMonths: 2 },
      { sessions: 6, pricePerSession: 2158, total: 12950, validityMonths: 2 },
      { sessions: 10, pricePerSession: 2085, total: 20850, validityMonths: 3 },
    ],
  },
];

export function formatUyu(amount: number): string {
  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: "UYU",
    maximumFractionDigits: 0,
  }).format(amount);
}
