-- Zenara MVP schema: clients, bookings, contact_messages.
-- See docs/10-data-model.md for the full rationale and later-phase tables.

create extension if not exists "pgcrypto";

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text unique,
  phone text,
  source text not null default 'booking' check (source in ('booking', 'contact_form', 'coupon')),
  created_at timestamptz not null default now()
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  service_name text not null,
  starts_at timestamptz not null,
  duration_minutes int,
  calcom_booking_uid text not null unique,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'rescheduled')),
  created_at timestamptz not null default now()
);

create index if not exists bookings_client_id_idx on bookings(client_id);
create index if not exists bookings_starts_at_idx on bookings(starts_at);

create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete set null,
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Deny-by-default: no browser reads/writes at MVP. All access goes through
-- server-side Route Handlers using the service role key, which bypasses RLS.
-- Revisit before any client-facing feature (e.g. a client portal) ever queries
-- these tables with the anon key — see docs/10-data-model.md.
alter table clients enable row level security;
alter table bookings enable row level security;
alter table contact_messages enable row level security;

-- Lightweight keep-alive target so the free-tier project doesn't pause after
-- 7 days of inactivity — see docs/07-tech-architecture.md and
-- app/api/keepalive/route.ts. A dedicated table (instead of touching real data)
-- keeps the keep-alive job harmless and easy to reason about.
create table if not exists keepalive_pings (
  id bigint generated always as identity primary key,
  pinged_at timestamptz not null default now()
);

alter table keepalive_pings enable row level security;
