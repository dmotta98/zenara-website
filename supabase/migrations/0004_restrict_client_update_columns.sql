-- Restricts which columns a logged-in client can update on their own row.
--
-- clients_update_own (0002) scopes UPDATE to the client's own row, but RLS
-- policies are row-level only: with Supabase's default table grants, an
-- authenticated user could PATCH any column of their row directly through the
-- REST API, bypassing components/portal/ProfileForm.tsx. Changing `email` is
-- the dangerous case: the Cal.com webhook upserts clients on `email`, so a
-- client who set their row's email to someone else's (not-yet-registered)
-- address would get that person's future bookings attached to their row and
-- readable through bookings_select_own.
--
-- Fix: drop table-wide UPDATE for API roles and grant it back only on the
-- profile fields the portal edits. email, auth_user_id, source and id stay
-- writable only by the service role (webhook, auth callback).

revoke update on table clients from anon, authenticated;

grant update (full_name, phone, birth_date, sex, medical_notes)
  on table clients to authenticated;
