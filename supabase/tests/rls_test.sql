-- Pawdock RLS tests — Sprint 1
-- Uses pgTAP (bundled with `supabase start` via the pg_tap extension).
-- Run with: supabase test db
--
-- Scenario:
--   alice   = owner of household H1, has pet Max with a breakfast routine
--   bob     = member of H1
--   charlie = outsider (no membership anywhere)
--   dave    = member of H1, then removed mid-test

begin;

select plan(78);

-- ============================================================
-- Setup (runs as postgres / service role inside the transaction)
-- ============================================================

-- email_confirmed_at = now() marks the account as confirmed so auth.uid() resolution works
-- and the handle_new_user trigger creates a fully usable profile row.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data,
  created_at, updated_at, aud, role, instance_id,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000001', 'alice@test.pawdock',   now(), '{"full_name":"Alice"}'::jsonb,   now(), now(), 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000002', 'bob@test.pawdock',     now(), '{"full_name":"Bob"}'::jsonb,     now(), now(), 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000003', 'charlie@test.pawdock', now(), '{"full_name":"Charlie"}'::jsonb, now(), now(), 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000004', 'dave@test.pawdock',    now(), '{"full_name":"Dave"}'::jsonb,    now(), now(), 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000', '', '', '', '');

insert into public.households (id, name, timezone, currency_code, created_by)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'Alice''s Home', 'UTC', 'USD', '00000000-0000-0000-0000-000000000001');

insert into public.household_members (household_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'owner'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'member'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', 'member');

insert into public.pets (id, household_id, name, species, status, created_by)
values ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Max', 'dog', 'active', '00000000-0000-0000-0000-000000000001');

insert into public.care_routines (id, household_id, pet_id, title, kind, times, is_active, created_by)
values ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'Breakfast', 'feeding', array['08:00:00'::time], true, '00000000-0000-0000-0000-000000000001');

insert into public.subscriptions (household_id, plan, status)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'free', 'active');

insert into public.care_logs (id, household_id, pet_id, routine_id, occurrence_date, scheduled_time, kind, status, logged_by)
values ('dddddddd-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', current_date, '08:00:00'::time, 'feeding', 'done', '00000000-0000-0000-0000-000000000001');

-- ============================================================
-- Auth helpers (defined in public — no separate schema needed)
--
-- pgtap_set_auth: switches to the `authenticated` Postgres role
--   AND sets request.jwt.claims so auth.uid() returns p_uid.
--   Both are required: the role switch enforces RLS; the JWT
--   claim is what auth.uid() reads inside policies.
--
-- pgtap_reset_auth: returns to the postgres superuser role so
--   subsequent setup statements bypass RLS.
-- ============================================================

create or replace function public.pgtap_set_auth(p_uid uuid)
returns void language plpgsql as $$
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text,
    true
  );
  set local role authenticated;
end;
$$;

create or replace function public.pgtap_reset_auth()
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  set local role postgres;
end;
$$;

-- ============================================================
-- 0. Role-switch sanity checks — prove the helpers actually work
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'pgtap_set_auth: role is authenticated');

select public.pgtap_reset_auth();
select is(current_user::text, 'postgres', 'pgtap_reset_auth: role is postgres');

-- ============================================================
-- 0b. RLS is actually in effect — same query, different roles
-- ============================================================

-- As postgres (superuser, bypasses RLS) we can see Max
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  1, 'RLS proof: postgres can see pet (superuser bypasses RLS)'
);

-- As charlie (authenticated outsider, RLS enforced) we cannot
select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'RLS proof: role switched to authenticated');
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  0, 'RLS proof: charlie (outsider, authenticated role) cannot see pet — RLS is active'
);
select public.pgtap_reset_auth();
select is(current_user::text, 'postgres', 'RLS proof: role back to postgres');

-- ============================================================
-- 1. Profiles — member cross-read
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'profiles: role is authenticated (alice)');

select is(
  (select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-000000000001'),
  1, 'alice can read own profile'
);
select is(
  (select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-000000000002'),
  1, 'alice can read bob''s profile (share household)'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'profiles: role is authenticated (charlie)');

select is(
  (select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-000000000001'),
  0, 'charlie (outsider) cannot read alice''s profile'
);
select is(
  (select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-000000000002'),
  0, 'charlie (outsider) cannot read bob''s profile'
);

-- ============================================================
-- 2. Households
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'households: role is authenticated (alice)');
select is(
  (select count(*)::int from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  1, 'alice can read household'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select is(current_user::text, 'authenticated', 'households: role is authenticated (bob)');
select is(
  (select count(*)::int from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  1, 'bob (member) can read household'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'households: role is authenticated (charlie)');
select is(
  (select count(*)::int from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0, 'charlie cannot read household'
);

-- ============================================================
-- 3. Pets
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'pets: role is authenticated (alice)');
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  1, 'alice can read pet'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select is(current_user::text, 'authenticated', 'pets: role is authenticated (bob)');
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  1, 'bob can read pet'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'pets: role is authenticated (charlie)');
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  0, 'charlie cannot read pet'
);

-- ============================================================
-- 4. Care routines
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select is(current_user::text, 'authenticated', 'care_routines: role is authenticated (bob)');
select is(
  (select count(*)::int from public.care_routines where id = 'cccccccc-0000-0000-0000-000000000001'),
  1, 'bob can read care_routine'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'care_routines: role is authenticated (charlie)');
select is(
  (select count(*)::int from public.care_routines where id = 'cccccccc-0000-0000-0000-000000000001'),
  0, 'charlie cannot read care_routine'
);

-- ============================================================
-- 5. Care logs
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select is(current_user::text, 'authenticated', 'care_logs: role is authenticated (bob)');
select is(
  (select count(*)::int from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000001'),
  1, 'bob can read alice''s care_log'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'care_logs: role is authenticated (charlie)');
select is(
  (select count(*)::int from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000001'),
  0, 'charlie cannot read care_logs'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select lives_ok(
  $$
    insert into public.care_logs (household_id, pet_id, occurrence_date, kind, status, logged_by)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', current_date, 'walk', 'done', '00000000-0000-0000-0000-000000000002')
  $$,
  'bob can insert an unplanned care_log'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select throws_ok(
  $$
    insert into public.care_logs (household_id, pet_id, occurrence_date, kind, status, logged_by)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', current_date, 'walk', 'done', '00000000-0000-0000-0000-000000000003')
  $$,
  null, null,
  'charlie cannot insert care_log'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select lives_ok(
  $$
    insert into public.care_logs (household_id, pet_id, routine_id, occurrence_date, scheduled_time, kind, status, logged_by)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', current_date, '08:00:00'::time, 'feeding', 'done', '00000000-0000-0000-0000-000000000002')
    on conflict (routine_id, occurrence_date, scheduled_time) do nothing
  $$,
  'double-tap on same routine occurrence silently does nothing'
);
select is(
  (select count(*)::int from public.care_logs
   where routine_id = 'cccccccc-0000-0000-0000-000000000001'
     and occurrence_date = current_date and scheduled_time = '08:00:00'::time),
  1, 'exactly one care_log exists after double-tap'
);

-- Bob cannot update Alice's log — RLS silently matches 0 rows
update public.care_logs set note = 'tampered' where id = 'dddddddd-0000-0000-0000-000000000001';
select is(
  (select note from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000001'),
  null,
  'bob cannot update alice''s care_log (note unchanged)'
);

-- ============================================================
-- 6. Subscriptions
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'subscriptions: role is authenticated (alice)');
select is(
  (select count(*)::int from public.subscriptions where household_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  1, 'alice can read subscription'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'subscriptions: role is authenticated (charlie)');
select is(
  (select count(*)::int from public.subscriptions where household_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0, 'charlie cannot read subscription'
);

-- ============================================================
-- 7. Removed member (Dave)
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000004'::uuid);
select is(current_user::text, 'authenticated', 'removed member: role is authenticated (dave, before removal)');
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  1, 'dave can read pet before removal'
);

select public.pgtap_reset_auth();
select is(current_user::text, 'postgres', 'removed member: role back to postgres for removal');
delete from public.household_members
where household_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  and user_id = '00000000-0000-0000-0000-000000000004';

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000004'::uuid);
select is(current_user::text, 'authenticated', 'removed member: role is authenticated (dave, after removal)');

select is(
  (select count(*)::int from public.households where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0, 'dave cannot read household after removal'
);
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  0, 'dave cannot read pets after removal'
);
select is(
  (select count(*)::int from public.care_logs where household_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0, 'dave cannot read care_logs after removal'
);
select is(
  (select count(*)::int from public.care_routines where household_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0, 'dave cannot read care_routines after removal'
);

-- ============================================================
-- 8. Delete permissions on pets
-- ============================================================

-- Use a throwaway pet so deleting it never affects shared test data.
select public.pgtap_reset_auth();
insert into public.pets (id, household_id, name, species, status, created_by)
values ('bbbbbbbb-0000-0000-0000-000000000099', 'aaaaaaaa-0000-0000-0000-000000000001', 'Throwaway', 'cat', 'active', '00000000-0000-0000-0000-000000000001');

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select is(current_user::text, 'authenticated', 'pet delete: role is authenticated (bob)');
delete from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000099';
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000099'),
  1, 'member (bob) cannot delete a pet'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'pet delete: role is authenticated (alice/owner)');
delete from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000099';
select is(
  (select count(*)::int from public.pets where id = 'bbbbbbbb-0000-0000-0000-000000000099'),
  0, 'owner (alice) can delete a pet'
);

select public.pgtap_reset_auth();
select is(current_user::text, 'postgres', 'pet delete: role back to postgres');

-- ============================================================
-- 9. Delete permissions on care_logs
-- ============================================================

insert into public.care_logs (id, household_id, pet_id, occurrence_date, kind, status, logged_by)
values ('dddddddd-0000-0000-0000-000000000010', 'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', current_date - 2, 'walk', 'done', '00000000-0000-0000-0000-000000000002');

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select is(current_user::text, 'authenticated', 'care_log delete: role is authenticated (bob)');
-- Pre-condition: confirm the target log exists before bob's delete attempt
select is(
  (select count(*)::int from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000001'),
  1, 'care_log delete pre-condition: alice''s log exists before bob''s attempt'
);
delete from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000001'),
  1, 'member (bob) cannot delete another member''s care_log'
);

delete from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000010';
select is(
  (select count(*)::int from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000010'),
  0, 'member (bob) can delete their own care_log'
);

select public.pgtap_reset_auth();
insert into public.care_logs (id, household_id, pet_id, occurrence_date, kind, status, logged_by)
values ('dddddddd-0000-0000-0000-000000000010', 'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', current_date - 2, 'walk', 'done', '00000000-0000-0000-0000-000000000002');

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'care_log delete: role is authenticated (alice/owner)');
delete from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000010';
select is(
  (select count(*)::int from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000010'),
  0, 'owner (alice) can delete another member''s care_log'
);

select public.pgtap_reset_auth();
update public.household_members set role = 'admin'
where household_id = 'aaaaaaaa-0000-0000-0000-000000000001' and user_id = '00000000-0000-0000-0000-000000000002';
insert into public.care_logs (id, household_id, pet_id, occurrence_date, kind, status, logged_by)
values ('dddddddd-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', current_date - 3, 'play', 'done', '00000000-0000-0000-0000-000000000001');

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select is(current_user::text, 'authenticated', 'care_log delete: role is authenticated (bob/admin)');
delete from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000011';
select is(
  (select count(*)::int from public.care_logs where id = 'dddddddd-0000-0000-0000-000000000011'),
  0, 'admin (bob, promoted) can delete another member''s care_log'
);

select public.pgtap_reset_auth();
update public.household_members set role = 'member'
where household_id = 'aaaaaaaa-0000-0000-0000-000000000001' and user_id = '00000000-0000-0000-0000-000000000002';

-- ============================================================
-- 10. Profile INSERT is blocked for authenticated users (trigger-only)
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'profile insert: role is authenticated (charlie)');
select throws_ok(
  $$
    insert into public.profiles (id, full_name, timezone, locale, weight_unit)
    values ('00000000-0000-0000-0000-000000000003', 'Charlie', 'UTC', 'en', 'kg')
  $$,
  '42501',
  null,
  'authenticated user cannot INSERT directly into profiles (no INSERT grant)'
);

-- ============================================================
-- 11. Immutability: pet household_id cannot change
-- ============================================================

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'immutability: role is authenticated (alice)');
select throws_ok(
  $$
    update public.pets
    set household_id = 'ffffffff-0000-0000-0000-000000000099'
    where id = 'bbbbbbbb-0000-0000-0000-000000000001'
  $$,
  'P0001',
  'household_id is immutable',
  'pet household_id is immutable'
);

-- ============================================================
-- 12. Push tokens — users only see their own
-- ============================================================

select public.pgtap_reset_auth();
select is(current_user::text, 'postgres', 'push_tokens: role is postgres (insert alice token)');
insert into public.push_tokens (user_id, device_id, token, platform)
values ('00000000-0000-0000-0000-000000000001', 'device-alice-1', 'ExponentPushToken[testAlice]', 'ios');

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'push_tokens: role is authenticated (alice)');
select is(
  (select count(*)::int from public.push_tokens where user_id = '00000000-0000-0000-0000-000000000001'),
  1, 'alice can read her own push token'
);

select public.pgtap_set_auth('00000000-0000-0000-0000-000000000002'::uuid);
select is(current_user::text, 'authenticated', 'push_tokens: role is authenticated (bob)');
select is(
  (select count(*)::int from public.push_tokens where user_id = '00000000-0000-0000-0000-000000000001'),
  0, 'bob cannot read alice''s push tokens'
);

-- ============================================================
-- 13. ensure_household — idempotent, never creates two households
-- ============================================================

-- 13a. Existing user (alice already has household H1).
-- Calling ensure_household() twice must return the SAME household id both times
-- and must not create a second household.
select public.pgtap_set_auth('00000000-0000-0000-0000-000000000001'::uuid);
select is(current_user::text, 'authenticated', 'ensure_household: role is authenticated (alice)');

select is(
  (select id from public.ensure_household()),
  'aaaaaaaa-0000-0000-0000-000000000001'::uuid,
  'ensure_household returns alice''s existing household on first call'
);
select is(
  (select id from public.ensure_household()),
  'aaaaaaaa-0000-0000-0000-000000000001'::uuid,
  'ensure_household returns same household on second call (idempotent)'
);
select is(
  (select count(*)::int from public.household_members where user_id = '00000000-0000-0000-0000-000000000001'),
  1, 'alice still has exactly one household membership after two ensure_household calls'
);

-- 13b. Brand-new user (charlie has no household yet).
-- ensure_household() must create exactly one household for charlie.
select public.pgtap_set_auth('00000000-0000-0000-0000-000000000003'::uuid);
select is(current_user::text, 'authenticated', 'ensure_household: role is authenticated (charlie, new user)');

select lives_ok(
  $$ select public.ensure_household() $$,
  'ensure_household succeeds for a user with no household'
);
select is(
  (select count(*)::int from public.household_members where user_id = '00000000-0000-0000-0000-000000000003'),
  1, 'charlie has exactly one household after ensure_household'
);

-- ============================================================
select public.pgtap_reset_auth();
select * from finish();
rollback;
