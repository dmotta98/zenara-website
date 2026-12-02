-- Extends the client profile (app/portal) with fields the masseuse needs to
-- get to know a new client before their first session: birth date (used to
-- compute age on demand, not stored as a raw number that goes stale), sex,
-- and a free-text "ficha para tu sesión" health/injury note. See
-- docs/10-data-model.md for the rationale and the pending privacy-policy
-- note about medical_notes being sensitive health data under Uruguay's data
-- protection law.
--
-- No new RLS policy: clients_update_own (0002) already scopes updates to the
-- client's own row. Which columns a client may update is enforced at the
-- database level by column grants in 0004_restrict_client_update_columns.sql
-- (these three columns included), not just by ProfileForm.

alter table clients
  add column if not exists birth_date date,
  add column if not exists sex text,
  add column if not exists medical_notes text;

alter table clients drop constraint if exists clients_sex_check;
alter table clients add constraint clients_sex_check
  check (sex is null or sex in ('femenino', 'masculino', 'otro'));
