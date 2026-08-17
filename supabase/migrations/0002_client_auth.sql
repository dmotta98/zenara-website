-- Links Supabase Auth users to the existing `clients` table and opens up
-- client-scoped access under Row Level Security for the new client portal
-- (login/registro via magic link, /portal profile + bookings).
-- See docs/10-data-model.md "Phase 3+ tables / Auth" for the rationale.
--
-- Nullable on purpose: clients created via the Cal.com webhook (0001) never
-- have to sign up — auth_user_id is only set the first time someone logs in
-- through /ingresar and app/auth/callback links or creates their row.

alter table clients
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;

create index if not exists clients_auth_user_id_idx on clients(auth_user_id);

-- Widen the `source` check constraint: someone can now become a client by
-- signing up directly in /ingresar, with no prior booking/contact-form/coupon
-- touchpoint. Constraint name relies on Postgres's default `<table>_<column>_check`
-- naming from the inline `check (...)` in 0001 — if this errors with
-- "constraint does not exist", check the real name via
-- `\d clients` in psql and adjust before re-running.
alter table clients drop constraint clients_source_check;
alter table clients add constraint clients_source_check
  check (source in ('booking', 'contact_form', 'coupon', 'portal'));

-- A client can read their own row once linked. No policy exists for anon
-- (unauthenticated) or for other users' rows — RLS stays deny-by-default
-- for everything not explicitly granted here.
create policy "clients_select_own" on clients
  for select
  to authenticated
  using (auth.uid() = auth_user_id);

-- A client can update their own contact info (full_name/email/phone) once
-- linked. RLS can't restrict this to specific columns on its own — the app
-- layer (app/portal/page.tsx's update call) is what limits the update to
-- those three fields; never build a raw "update clients set ..." path that
-- takes column names from user input.
create policy "clients_update_own" on clients
  for update
  to authenticated
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);

-- A client can read their own bookings, via the clients row they're linked to.
create policy "bookings_select_own" on bookings
  for select
  to authenticated
  using (
    exists (
      select 1 from clients
      where clients.id = bookings.client_id
        and clients.auth_user_id = auth.uid()
    )
  );
