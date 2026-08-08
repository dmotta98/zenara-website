# Zenara

Sitio web de Zenara — masajes, presoterapia y bienestar. Catálogo de servicios, reserva de turnos, cupones de regalo y pagos.

Planificación completa en [`docs/`](docs/README.md). Empezá por ahí para entender decisiones de producto/arquitectura antes de tocar código.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS v4, desplegado en Cloudflare Workers (`@opennextjs/cloudflare`), con Supabase como base de datos y Cal.com para la agenda. Ver [`docs/07-tech-architecture.md`](docs/07-tech-architecture.md).

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # completar con las claves reales, nunca commitear
npm run dev
```

## Base de datos

Las migraciones viven en `supabase/migrations/`. Para aplicarlas localmente (requiere `SUPABASE_DB_URL` en `.env.local`, usando el **Session Pooler**, no el host directo — ver comentario en `.env.example`):

```bash
npm run db:migrate
```

## Deploy

```bash
npm run cf:deploy
```

Requiere tener configurados los secrets de Cloudflare (`wrangler secret put <NOMBRE>`) — ver la tabla de variables en [`docs/07-tech-architecture.md`](docs/07-tech-architecture.md).

## Estado

MVP en desarrollo: catálogo + reserva de turnos. Ver [`docs/08-roadmap.md`](docs/08-roadmap.md) para las fases siguientes.
