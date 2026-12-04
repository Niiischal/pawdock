-- Pawdock invite + household management tests — Sprint 2A
-- Run with: psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f supabase/tests/invite_test.sql
--
-- Scenarios covered:
--   1.  create_invite: owner can create; admin can create; member cannot
--   2.  create_invite: role=owner is blocked
--   3.  free-plan limit: cannot create invite when household already has 2 members
--   4.  free-plan limit: only 1 pending invite at a time on free plan
--   5.  free-plan limit: dev bypass flag overrides limit
--   6.  accept_invite: happy path — membership created, invite marked accepted
--   7.  accept_invite: expired token rejected
--   8.  accept_invite: revoked token rejected
--   9.  accept_invite: reused (already-accepted) token rejected
--   10. accept_invite: wrong-household token (outsider token) — hash not found
--   11. accept_invite: email-matched invite — wrong email rejected
--   12. accept_invite: email-matched invite — correct email accepted
--   13. accept_invite: free-plan limit at accept time
--   14. accept_invite: invitee's empty solo-owner household is deleted
--   15. accept_invite: invitee's non-empty household is preserved
--   16. revoke_invite: owner can revoke; member cannot
--   17. removed member loses RLS access immediately
--   18. change_member_role: admin cannot change owner's role
--   19. change_member_role: owner can demote admin to member
--   20. transfer_ownership: owner demotes self, new owner promoted
--   21. leave_household: sole owner is blocked
--   22. leave_household: non-owner can leave

begin;

create extension if not exists pgtap;

select plan(32);

-- ============================================================
-- Auth helpers (same pattern as rls_test.sql)
-- ============================================================

create or replace function public.pgtap_set_auth(p_uid uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_uid::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
end; $$;

create or replace function public.pgtap_reset_auth()
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  set local role postgres;
end; $$;

-- ============================================================
-- Setup
-- ============================================================

-- Users
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data,
  created_at, updated_at, aud, role, instance_id,
  confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('10000000-0000-0000-0000-000000000001', 'alice@inv.pawdock',   now(), '{"full_name":"Alice"}'::jsonb,   now(), now(), 'authenticated','authenticated','00000000-0000-0000-0000-000000000000','','','',''),
  ('10000000-0000-0000-0000-000000000002', 'bob@inv.pawdock',     now(), '{"full_name":"Bob"}'::jsonb,     now(), now(), 'authenticated','authenticated','00000000-0000-0000-0000-000000000000','','','',''),
  ('10000000-0000-0000-0000-000000000003', 'carol@inv.pawdock',   now(), '{"full_name":"Carol"}'::jsonb,   now(), now(), 'authenticated','authenticated','00000000-0000-0000-0000-000000000000','','','',''),
  ('10000000-0000-0000-0000-000000000004', 'dave@inv.pawdock',    now(), '{"full_name":"Dave"}'::jsonb,    now(), now(), 'authenticated','authenticated','00000000-0000-0000-0000-000000000000','','','',''),
  ('10000000-0000-0000-0000-000000000005', 'eve@inv.pawdock',     now(), '{"full_name":"Eve"}'::jsonb,     now(), now(), 'authenticated','authenticated','00000000-0000-0000-0000-000000000000','','','',''),
  ('10000000-0000-0000-0000-000000000006', 'frank@inv.pawdock',   now(), '{"full_name":"Frank"}'::jsonb,   now(), now(), 'authenticated','authenticated','00000000-0000-0000-0000-000000000000','','','','');

-- H1: Alice (owner), Bob (admin) — will test free-plan limits
insert into public.households (id, name, timezone, currency_code, created_by)
values ('a1000000-0000-0000-0000-000000000001', 'Alice H1', 'UTC', 'USD', '10000000-0000-0000-0000-000000000001');

insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'owner'),
  ('a1000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'admin');

insert into public.subscriptions (household_id, plan, status)
values ('a1000000-0000-0000-0000-000000000001', 'free', 'active');

-- H2: Dave (owner, solo, no pets) — will be deleted on invite acceptance
insert into public.households (id, name, timezone, currency_code, created_by)
values ('a1000000-0000-0000-0000-000000000002', 'Dave H2', 'UTC', 'USD', '10000000-0000-0000-0000-000000000004');

insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000004', 'owner');

-- H3: Eve (owner, solo, WITH a pet) — should NOT be deleted on invite acceptance
insert into public.households (id, name, timezone, currency_code, created_by)
values ('a1000000-0000-0000-0000-000000000003', 'Eve H3', 'UTC', 'USD', '10000000-0000-0000-0000-000000000005');

insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005', 'owner');

insert into public.pets (household_id, name, species, status, created_by)
values ('a1000000-0000-0000-0000-000000000003', 'Fluffy', 'cat', 'active', '10000000-0000-0000-0000-000000000005');

-- Plus household for plan-bypass tests
insert into public.households (id, name, timezone, currency_code, created_by)
values ('a1000000-0000-0000-0000-000000000004', 'Plus H4', 'UTC', 'USD', '10000000-0000-0000-0000-000000000001');

insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 'owner'),
  ('a1000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002', 'member');

insert into public.subscriptions (household_id, plan, status)
values ('a1000000-0000-0000-0000-000000000004', 'plus', 'active');

-- Pre-create temp tables as postgres and grant access to authenticated
-- so DO blocks running as authenticated can read/write them.
create temp table tmp_tokens   (key text primary key, token text);
create temp table tmp_invite_ids (key text primary key, invite_id uuid);
grant all on tmp_tokens, tmp_invite_ids to authenticated;

-- ============================================================
-- 1. create_invite: owner can create
-- ============================================================

select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
select ok(
  length(public.create_invite('a1000000-0000-0000-0000-000000000004'::uuid, 'member', null)) > 10,
  'owner can create an invite'
);
select pgtap_reset_auth();

-- ============================================================
-- 2. create_invite: role=owner is blocked
-- ============================================================

select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
select throws_ok(
  $$ select public.create_invite('a1000000-0000-0000-0000-000000000004'::uuid, 'owner', null) $$,
  'role must be admin or member',
  'create_invite: owner role is rejected'
);
select pgtap_reset_auth();

-- ============================================================
-- 3. create_invite: member cannot create
-- ============================================================

-- Make Carol a member of H1 so we can test.
insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'member');

select pgtap_set_auth('10000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ select public.create_invite('a1000000-0000-0000-0000-000000000001'::uuid, 'member', null) $$,
  'permission denied',
  'create_invite: member cannot create invite'
);
select pgtap_reset_auth();

-- ============================================================
-- 4. create_invite: free-plan limit — cannot invite when at 2 members
-- ============================================================
-- H1 now has Alice (owner) + Bob (admin) + Carol (member) = 3 members.
-- But we need to test the 2-member cap. Use a fresh scenario:
-- H1 has Alice + Bob = 2 members, free plan. Attempting to create invite should fail.

-- Remove Carol from H1 for this test.
delete from public.household_members
where household_id = 'a1000000-0000-0000-0000-000000000001'
  and user_id = '10000000-0000-0000-0000-000000000003';

select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
select throws_ok(
  $$ select public.create_invite('a1000000-0000-0000-0000-000000000001'::uuid, 'member', null) $$,
  'free_plan_limit',
  'create_invite: free plan at 2 members blocks new invite'
);
select pgtap_reset_auth();

-- ============================================================
-- 5. free-plan limit: only 1 pending invite at a time
-- ============================================================
-- Use plus H4 (Alice is owner, 2 members = at limit for free but it's plus).
-- Test on a specially crafted fresh household with 1 member.
insert into public.households (id, name, timezone, currency_code, created_by)
values ('a1000000-0000-0000-0000-000000000005', 'Solo H5', 'UTC', 'USD', '10000000-0000-0000-0000-000000000001');

insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000001', 'owner');

insert into public.subscriptions (household_id, plan, status)
values ('a1000000-0000-0000-0000-000000000005', 'free', 'active');

select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
-- First invite succeeds.
do $$ begin
  perform public.create_invite('a1000000-0000-0000-0000-000000000005'::uuid, 'member', null);
end $$;

-- Second invite should fail (1 pending already).
select throws_ok(
  $$ select public.create_invite('a1000000-0000-0000-0000-000000000005'::uuid, 'member', null) $$,
  'free_plan_limit',
  'create_invite: free plan blocks second pending invite'
);
select pgtap_reset_auth();

-- ============================================================
-- 6. dev bypass flag overrides plan limit
-- ============================================================

select set_config('app.dev_bypass_plan_limits', 'true', true);
select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
select ok(
  length(public.create_invite('a1000000-0000-0000-0000-000000000005'::uuid, 'member', null)) > 10,
  'dev bypass: second invite allowed when flag is true'
);
select pgtap_reset_auth();
select set_config('app.dev_bypass_plan_limits', 'false', true);

-- ============================================================
-- 7. accept_invite: happy path
-- ============================================================
-- Use plus H4 (Alice owner, Bob member). Invite Frank.
select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
do $$
declare v_tok text;
begin
  v_tok := public.create_invite('a1000000-0000-0000-0000-000000000004'::uuid, 'member', null);
  insert into tmp_tokens values ('frank_invite', v_tok)
    on conflict (key) do update set token = excluded.token;
end $$;
select pgtap_reset_auth();

select pgtap_set_auth('10000000-0000-0000-0000-000000000006');
select ok(
  (select (public.accept_invite((select token from tmp_tokens where key='frank_invite')))->>'role') = 'member',
  'accept_invite: Frank accepted with role=member'
);
select is(
  (select count(*)::int from public.household_members
   where household_id = 'a1000000-0000-0000-0000-000000000004'
     and user_id = '10000000-0000-0000-0000-000000000006'),
  1, 'accept_invite: Frank is now a member of H4'
);
select pgtap_reset_auth();

-- ============================================================
-- 8. accept_invite: expired token rejected
-- ============================================================
-- Insert an expired invite directly (bypassing RPC).
insert into public.household_invitations (household_id, invited_email, role, token_hash, invited_by, expires_at)
values (
  'a1000000-0000-0000-0000-000000000004',
  null, 'member',
  encode(extensions.digest('expired_raw_token_abc123', 'sha256'), 'hex'),
  '10000000-0000-0000-0000-000000000001',
  now() - interval '1 day'   -- already expired
);

select pgtap_set_auth('10000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ select public.accept_invite('expired_raw_token_abc123') $$,
  'invite_expired',
  'accept_invite: expired token is rejected'
);
select pgtap_reset_auth();

-- ============================================================
-- 9. accept_invite: revoked token rejected
-- ============================================================
insert into public.household_invitations (household_id, invited_email, role, token_hash, invited_by, revoked_at)
values (
  'a1000000-0000-0000-0000-000000000004',
  null, 'member',
  encode(extensions.digest('revoked_raw_token_xyz789', 'sha256'), 'hex'),
  '10000000-0000-0000-0000-000000000001',
  now()
);

select pgtap_set_auth('10000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ select public.accept_invite('revoked_raw_token_xyz789') $$,
  'invite_revoked',
  'accept_invite: revoked token is rejected'
);
select pgtap_reset_auth();

-- ============================================================
-- 10. accept_invite: reused token rejected
-- ============================================================
-- Frank already accepted — his token was consumed in test 7. Try again.
select pgtap_set_auth('10000000-0000-0000-0000-000000000006');
select throws_ok(
  $$ select public.accept_invite((select token from tmp_tokens where key='frank_invite')) $$,
  'invite_already_used',
  'accept_invite: already-accepted token is rejected'
);
select pgtap_reset_auth();

-- ============================================================
-- 11. accept_invite: bogus token not found
-- ============================================================
select pgtap_set_auth('10000000-0000-0000-0000-000000000003');
select throws_ok(
  $$ select public.accept_invite('totally_made_up_token_does_not_exist') $$,
  'invalid_token',
  'accept_invite: unknown token returns invalid_token'
);
select pgtap_reset_auth();

-- ============================================================
-- 12. accept_invite: email-matched invite — wrong email rejected
-- ============================================================
select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
do $$
declare v_tok text;
begin
  v_tok := public.create_invite(
    'a1000000-0000-0000-0000-000000000004'::uuid, 'member', 'carol@inv.pawdock'
  );
  insert into tmp_tokens values ('carol_email_invite', v_tok)
    on conflict (key) do update set token = excluded.token;
end $$;
select pgtap_reset_auth();

-- Dave tries to use Carol's email invite — should fail.
select pgtap_set_auth('10000000-0000-0000-0000-000000000004');
select throws_ok(
  $$ select public.accept_invite((select token from tmp_tokens where key='carol_email_invite')) $$,
  'invite_email_mismatch',
  'accept_invite: wrong email cannot accept email-matched invite'
);
select pgtap_reset_auth();

-- ============================================================
-- 13. accept_invite: email-matched invite — correct email accepted
-- ============================================================
-- Add Carol to H4 is currently blocked (free-plan limit? No — H4 is plus).
-- But Carol is not yet a member of H4. Dave's H2 is her old empty household.
-- Actually Carol has no household at all (we removed her from H1 and she never had her own).
-- Make Carol a fresh solo-owner household (empty) to test the cleanup path.
insert into public.households (id, name, timezone, currency_code, created_by)
values ('a1000000-0000-0000-0000-000000000006', 'Carol H6', 'UTC', 'USD', '10000000-0000-0000-0000-000000000003');

insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000003', 'owner');

select pgtap_set_auth('10000000-0000-0000-0000-000000000003');
select ok(
  (public.accept_invite((select token from tmp_tokens where key='carol_email_invite')))->>'role' = 'member',
  'accept_invite: correct email can accept email-matched invite'
);
select is(
  (select count(*)::int from public.household_members
   where household_id = 'a1000000-0000-0000-0000-000000000004'
     and user_id = '10000000-0000-0000-0000-000000000003'),
  1, 'accept_invite: Carol is now a member of H4'
);
select pgtap_reset_auth();

-- ============================================================
-- 14. accept_invite: free-plan limit at accept time
-- ============================================================
-- Manufacture an invite for H1 (free plan, Alice+Bob = 2 members) by inserting
-- directly — bypasses the create_invite limit check deliberately.
insert into public.household_invitations (household_id, invited_email, role, token_hash, invited_by)
values (
  'a1000000-0000-0000-0000-000000000001',
  null, 'member',
  encode(extensions.digest('accept_limit_test_token', 'sha256'), 'hex'),
  '10000000-0000-0000-0000-000000000001'
);

select pgtap_set_auth('10000000-0000-0000-0000-000000000004');
select throws_ok(
  $$ select public.accept_invite('accept_limit_test_token') $$,
  'free_plan_limit',
  'accept_invite: free-plan limit enforced at accept time'
);
select pgtap_reset_auth();

-- ============================================================
-- 15. accept_invite: invitee's empty solo-owner household is deleted
-- ============================================================
-- Dave has H2 (solo owner, no pets). Create an invite for H4 and have Dave accept.
select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
do $$
declare v_tok text;
begin
  v_tok := public.create_invite(
    'a1000000-0000-0000-0000-000000000004'::uuid, 'admin', null
  );
  insert into tmp_tokens values ('dave_invite', v_tok)
    on conflict (key) do update set token = excluded.token;
end $$;
select pgtap_reset_auth();

select is(
  (select count(*)::int from public.households where id = 'a1000000-0000-0000-0000-000000000002'),
  1, 'Dave H2 exists before acceptance'
);

do $$
declare v_tok text;
begin
  select token into v_tok from tmp_tokens where key = 'dave_invite';
  perform public.pgtap_set_auth('10000000-0000-0000-0000-000000000004'::uuid);
  perform public.accept_invite(v_tok);
  perform public.pgtap_reset_auth();
end $$;

select is(
  (select count(*)::int from public.households where id = 'a1000000-0000-0000-0000-000000000002'),
  0, 'accept_invite: Dave''s empty solo household was deleted after accepting'
);

select is(
  (select count(*)::int from public.household_members
   where household_id = 'a1000000-0000-0000-0000-000000000004'
     and user_id = '10000000-0000-0000-0000-000000000004'),
  1, 'accept_invite: Dave joined H4 as admin'
);

-- ============================================================
-- 16. accept_invite: invitee's non-empty household is preserved
-- ============================================================
-- Eve has H3 with a pet. Create an invite for H4 and have Eve accept.
-- H4 is now at: Alice(owner) + Bob(member) + Frank(member) + Carol(member) + Dave(admin)
-- That's 5 members but H4 is plus so no limit.
select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
do $$
declare v_tok text;
begin
  v_tok := public.create_invite(
    'a1000000-0000-0000-0000-000000000004'::uuid, 'member', null
  );
  insert into tmp_tokens values ('eve_invite', v_tok)
    on conflict (key) do update set token = excluded.token;
end $$;
select pgtap_reset_auth();

do $$
declare v_tok text;
begin
  select token into v_tok from tmp_tokens where key = 'eve_invite';
  perform public.pgtap_set_auth('10000000-0000-0000-0000-000000000005'::uuid);
  perform public.accept_invite(v_tok);
  perform public.pgtap_reset_auth();
end $$;

select is(
  (select count(*)::int from public.households where id = 'a1000000-0000-0000-0000-000000000003'),
  1, 'accept_invite: Eve''s household with a pet was NOT deleted'
);

-- ============================================================
-- 17. revoke_invite: owner can revoke
-- ============================================================
-- Create a fresh invite on H5 (Alice solo owner).
-- Clear existing pending invites on H5 as postgres (no RLS) for clean test.
delete from public.household_invitations
where household_id = 'a1000000-0000-0000-0000-000000000005'
  and accepted_at is null and revoked_at is null;

select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
do $$
declare
  v_tok text;
begin
  v_tok := public.create_invite('a1000000-0000-0000-0000-000000000005'::uuid, 'member', null);
  insert into tmp_tokens values ('revoke_test', v_tok)
    on conflict (key) do update set token = excluded.token;
end $$;
select pgtap_reset_auth();

-- Look up the invite ID as postgres (authenticated can't SELECT token_hash directly).
do $$
declare v_tok text; v_inv_id uuid;
begin
  select token into v_tok from tmp_tokens where key = 'revoke_test';
  select id into v_inv_id
  from public.household_invitations
  where token_hash = encode(extensions.digest(v_tok, 'sha256'), 'hex');
  insert into tmp_invite_ids values ('revoke_test', v_inv_id)
    on conflict (key) do update set invite_id = excluded.invite_id;
end $$;

-- Now revoke as Alice (owner of H5).
do $$
declare v_inv_id uuid;
begin
  select invite_id into v_inv_id from tmp_invite_ids where key = 'revoke_test';
  perform public.pgtap_set_auth('10000000-0000-0000-0000-000000000001'::uuid);
  perform public.revoke_invite(v_inv_id);
  perform public.pgtap_reset_auth();
end $$;

select is(
  (select revoked_at is not null from public.household_invitations
   where id = (select invite_id from tmp_invite_ids where key='revoke_test')),
  true, 'revoke_invite: owner can revoke an invite'
);

-- ============================================================
-- 18. revoke_invite: member cannot revoke
-- ============================================================
-- Bob is an admin on H1 — but H1 has no pending invites. Test with H5 Bob as non-member.
-- Use Carol (member of H4) trying to revoke an H4 invite.

-- Create a pending invite on H4 to revoke (as Alice, owner of H4).
do $$
declare v_tok text; v_inv_id uuid;
begin
  perform public.pgtap_set_auth('10000000-0000-0000-0000-000000000001'::uuid);
  v_tok := public.create_invite('a1000000-0000-0000-0000-000000000004'::uuid, 'member', null);
  perform public.pgtap_reset_auth();
  -- Look up invite id as postgres (authenticated can't read token_hash column directly).
  select id into v_inv_id
  from public.household_invitations
  where token_hash = encode(extensions.digest(v_tok, 'sha256'), 'hex');
  insert into tmp_invite_ids values ('member_revoke_test', v_inv_id)
    on conflict (key) do update set invite_id = excluded.invite_id;
end $$;

-- Carol is a member of H4; members cannot revoke invites.
-- (Carol accepted and joined H4 above, role = member)
select pgtap_set_auth('10000000-0000-0000-0000-000000000003');
select throws_ok(
  format($$ select public.revoke_invite(%L::uuid) $$,
    (select invite_id from tmp_invite_ids where key='member_revoke_test')),
  'permission denied',
  'revoke_invite: member cannot revoke an invite'
);
select pgtap_reset_auth();

-- ============================================================
-- 19. removed member loses RLS access immediately
-- ============================================================
-- Bob is an admin on H1. Alice (owner) removes him.
do $$
begin
  perform public.pgtap_set_auth('10000000-0000-0000-0000-000000000001'::uuid);
  perform public.remove_member(
    'a1000000-0000-0000-0000-000000000001'::uuid,
    '10000000-0000-0000-0000-000000000002'::uuid
  );
  perform public.pgtap_reset_auth();
end $$;

-- Bob should no longer see H1's households row.
select pgtap_set_auth('10000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from public.households
   where id = 'a1000000-0000-0000-0000-000000000001'),
  0, 'removed member loses RLS access to household immediately'
);
select pgtap_reset_auth();

-- ============================================================
-- 20. change_member_role: admin cannot change owner's role
-- ============================================================
-- Re-add Bob as admin for this test.
insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'admin');

select pgtap_set_auth('10000000-0000-0000-0000-000000000002');
select throws_ok(
  $$ select public.change_member_role(
       'a1000000-0000-0000-0000-000000000001'::uuid,
       '10000000-0000-0000-0000-000000000001'::uuid,
       'member'
     ) $$,
  'permission denied',
  'change_member_role: admin cannot change owner''s role'
);
select pgtap_reset_auth();

-- ============================================================
-- 21. change_member_role: owner can demote admin to member
-- ============================================================
select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ select public.change_member_role(
       'a1000000-0000-0000-0000-000000000001'::uuid,
       '10000000-0000-0000-0000-000000000002'::uuid,
       'member'
     ) $$,
  'change_member_role: owner can demote admin to member'
);
select pgtap_reset_auth();

select is(
  (select role from public.household_members
   where household_id = 'a1000000-0000-0000-0000-000000000001'
     and user_id = '10000000-0000-0000-0000-000000000002'),
  'member', 'change_member_role: Bob is now member'
);

-- ============================================================
-- 22. transfer_ownership
-- ============================================================
select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
select lives_ok(
  $$ select public.transfer_ownership(
       'a1000000-0000-0000-0000-000000000001'::uuid,
       '10000000-0000-0000-0000-000000000002'::uuid
     ) $$,
  'transfer_ownership: owner can transfer to member'
);
select pgtap_reset_auth();

select is(
  (select role from public.household_members
   where household_id = 'a1000000-0000-0000-0000-000000000001'
     and user_id = '10000000-0000-0000-0000-000000000002'),
  'owner', 'transfer_ownership: Bob is now owner'
);
select is(
  (select role from public.household_members
   where household_id = 'a1000000-0000-0000-0000-000000000001'
     and user_id = '10000000-0000-0000-0000-000000000001'),
  'admin', 'transfer_ownership: Alice is now admin'
);

-- ============================================================
-- 23. leave_household: sole owner is blocked
-- ============================================================
-- H5: Alice is sole owner.
select pgtap_set_auth('10000000-0000-0000-0000-000000000001');
select throws_ok(
  $$ select public.leave_household('a1000000-0000-0000-0000-000000000005'::uuid) $$,
  'sole_owner',
  'leave_household: sole owner is blocked'
);
select pgtap_reset_auth();

-- ============================================================
-- 24. leave_household: non-owner can leave
-- ============================================================
-- Bob is now member of H1 (after change_member_role in test 21,
-- before transfer Bob was admin, now Alice is admin and Bob is owner — wait,
-- test 22 swapped them. Alice is now admin, Bob is owner of H1.
-- We need a non-owner to test leave. Add Carol back to H1.
insert into public.household_members (household_id, user_id, role) values
  ('a1000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'member')
  on conflict do nothing;

select pgtap_set_auth('10000000-0000-0000-0000-000000000003');
select lives_ok(
  $$ select public.leave_household('a1000000-0000-0000-0000-000000000001'::uuid) $$,
  'leave_household: member can leave'
);
select pgtap_reset_auth();

select is(
  (select count(*)::int from public.household_members
   where household_id = 'a1000000-0000-0000-0000-000000000001'
     and user_id = '10000000-0000-0000-0000-000000000003'),
  0, 'leave_household: Carol is no longer a member'
);

-- ============================================================
-- Finish
-- ============================================================

select * from finish();
rollback;
