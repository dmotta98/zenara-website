# Services & Pricing (source: `assets/ZENARA_NUEVOS PRECIOS.pdf`)

All prices in UYU ($). "Botas" = presoterapia (pressotherapy boots), bundled with the 30-minute massage price tier per the PDF.

## Masaje / Botas — 30 minutos

| Cuponera | Precio/sesión | Total |
|---|---|---|
| 1 sesión | — | $850 |
| 4 sesiones | ($775) | $3.100 |
| 6 sesiones | ($733) | $4.400 |
| 10 sesiones | ($710) | $7.100 |

## Masaje — 50 minutos

| Cuponera | Precio/sesión | Total |
|---|---|---|
| 1 sesión | — | $1.600 |
| 4 sesiones | ($1.450) | $5.800 |
| 6 sesiones | ($1.383) | $8.300 |
| 10 sesiones | ($1.330) | $13.300 |

## Masaje — 80 minutos

| Cuponera | Precio/sesión | Total |
|---|---|---|
| 1 sesión | — | $2.450 |
| 4 sesiones | ($2.250) | $9.000 |
| 6 sesiones | ($2.158) | $12.950 |
| 10 sesiones | ($2.085) | $20.850 |

## Cuponera validity (shown on Services page + FAQ)

- 4 sesiones: 2 meses
- 6 sesiones: 2 meses
- 10 sesiones: 3 meses

## Policies (source: `assets/important.png`, page 2 of PDF)

To surface on the Services page (or a dedicated "Info importante" block) and reused in the FAQ:

- **Organización de sesiones**: responsabilidad del paciente; sesiones vencidas y no usadas se consideran realizadas salvo excepción conversada.
- **Reprogramación**: avisar con 24 h de anticipación o la sesión se descuenta igual (o se abona aparte para conservarla).
- **Puntualidad**: sesiones de 30 min piden puntualidad estricta; sesiones de 50/80 min toleran 10 min, luego la sesión termina en el horario original agendado.
- **Uso de la cuponera**: puede usarla el titular o un tercero designado; quien asista firma la sesión.
- **Compromiso de Zenara**: si la reprogramación la origina la profesional con <24h de aviso, compensa con tiempo extra o tratamiento complementario.

## Content model implication

Model services as structured data (not hardcoded JSX) so prices can be updated without a redeploy-by-hand of markup:

```ts
type SessionTier = { sessions: number; pricePerSession?: number; total: number; validityMonths?: number };
type Service = { id: string; name: string; durationMinutes: number; tiers: SessionTier[] };
```

This same data source feeds: Services page, Home page "most booked" highlights (needs a manual `featured: boolean` flag or simple popularity ranking — see [09-open-questions.md](09-open-questions.md)), and the coupon generator's "vale por" dropdown.
