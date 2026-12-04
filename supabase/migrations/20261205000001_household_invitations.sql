-- Sprint 2A: household invitations
--
-- Design decisions captured here:
--   • Token = 32 random bytes, base64url-encoded, returned once to caller,
--     stored only as sha256(token) — the plain token is never persisted.
--   • invited_email: if set, only that email may accept; null = link invite.
--   • role may be 'admin' or 'member' only — 'owner' is blocked by check constraint.
--   • expires_at = now() + 7 days (single use, revocable).
--   • Free plan: max 2 members (owner + 1). Block at create AND accept.
--     Only 1 pending (non-expired, non-revoked, non-accepted) invite at a time on free.
--   • Dev override: set app.dev_bypass_plan_limits = 'true' to skip plan checks.
--   • accept_invite: if the caller has a solo-owner empty household, delete it
--     and switch profiles.current_household_id to the invited household.
--   • Logs stay after a member is removed (logged_by is a FK to profiles, not members).

-- ─── profiles: add current_household_id ──────────────────────────────────────

alter table public.profiles
  add column if not exists current_household_id uuid references public.households(id) on delete set null;

-- ─── household_invitations ───────────────────────────────────────────────────

create table public.household_invitations (
  id             uuid primary key default gen_random_uuid(),
  household_id   uuid not null references public.households(id) on delete cascade,
  invited_email  text,                          -- null = link invite (anyone with link)
  role           text not null default 'member'
                   check (role in ('admin', 'member')),
  token_hash     text not null unique,          -- sha256(raw_token), hex-encoded
  invited_by     uuid not null references public.profiles(id),
  expires_at     timestamptz not null default (now() + interval '7 days'),
  accepted_at    timestamptz,
  accepted_by    uuid references public.profiles(id),
  revoked_at     timestamptz,
  created_at     timestamptz not null default now()
);

create index idx_household_invitations_household_id
  on public.household_invitations(household_id);
create index idx_household_invitations_token_hash
  on public.household_invitations(token_hash);

alter table public.household_invitations enable row level security;

-- Members (and admins/owners) can list their household's invites.
-- token_hash is never returned here — the view below is what clients use.
create policy "household_invitations: member read"
  on public.household_invitations for select
  using (public.is_household_member(household_id));

-- No direct client inserts/updates/deletes — all through RPCs.
-- Service role can do anything (Edge Functions, webhooks).

-- ─── household_invites_view — safe to expose to clients ──────────────────────
-- Never exposes token_hash.

create or replace view public.household_invites_view
  with (security_invoker = true)
as
select
  i.id,
  i.household_id,
  i.invited_email,
  i.role,
  i.invited_by,
  p.full_name  as invited_by_name,
  i.expires_at,
  i.accepted_at,
  i.accepted_by,
  i.revoked_at,
  i.created_at,
  case
    when i.revoked_at  is not null then 'revoked'
    when i.accepted_at is not null then 'accepted'
    when i.expires_at  < now()     then 'expired'
    else 'pending'
  end as status
from public.household_invitations i
join public.profiles p on p.id = i.invited_by
where public.is_household_member(i.household_id);

grant select on public.household_invites_view to authenticated;

-- ─── Internal helper: member count ───────────────────────────────────────────

create or replace function public._household_member_count(p_household_id uuid)
returns int
language sql
security definer
set search_path = ''
stable
as $$
  select count(*)::int from public.household_members
  where household_id = p_household_id;
$$;

-- ─── Internal helper: plan limit check ───────────────────────────────────────
-- Returns true when the household is on a free plan AND member_count >= 2.
-- Respects the dev bypass flag.

create or replace function public._is_over_free_limit(p_household_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  v_plan   text;
  v_count  int;
begin
  -- Dev bypass: set app.dev_bypass_plan_limits = 'true' to skip limits locally.
  if current_setting('app.dev_bypass_plan_limits', true) = 'true' then
    return false;
  end if;

  select coalesce(s.plan, 'free')
  into v_plan
  from public.subscriptions s
  where s.household_id = p_household_id;

  if v_plan <> 'free' then
    return false;
  end if;

  v_count := public._household_member_count(p_household_id);
  return v_count >= 2;
end;
$$;

-- ─── Internal helper: pending invite count ───────────────────────────────────

create or replace function public._pending_invite_count(p_household_id uuid)
returns int
language sql
security definer
set search_path = ''
stable
as $$
  select count(*)::int
  from public.household_invitations
  where household_id = p_household_id
    and accepted_at is null
    and revoked_at  is null
    and expires_at  > now();
$$;

-- ─── create_invite ───────────────────────────────────────────────────────────
-- Caller must be owner or admin.
-- Returns the raw (plain) token once — it is never stored.

create or replace function public.create_invite(
  p_household_id  uuid,
  p_role          text    default 'member',
  p_email         text    default null
)
returns text   -- the raw base64url token
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_raw_token  text;
  v_token_hash text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  -- Caller must be owner or admin of this household.
  if not public.has_household_role(p_household_id, 'owner', 'admin') then
    raise exception 'permission denied';
  end if;

  -- role must be admin or member (check constraint handles this too, but give a clear message).
  if p_role not in ('admin', 'member') then
    raise exception 'role must be admin or member';
  end if;

  -- Normalise email.
  p_email := nullif(trim(lower(coalesce(p_email, ''))), '');

  -- Free-plan check: at or over member limit.
  if public._is_over_free_limit(p_household_id) then
    raise exception 'free_plan_limit'
      using detail = 'The free plan includes 2 people. Upgrade to Plus to invite more.';
  end if;

  -- Free-plan check: only 1 pending invite at a time.
  -- coalesce guards against NULL (setting not configured = not bypassed).
  if coalesce(current_setting('app.dev_bypass_plan_limits', true), '') <> 'true' then
    declare
      v_plan text;
    begin
      select coalesce(s.plan, 'free') into v_plan
      from public.subscriptions s
      where s.household_id = p_household_id;

      if coalesce(v_plan, 'free') = 'free'
         and public._pending_invite_count(p_household_id) >= 1 then
        raise exception 'free_plan_limit'
          using detail = 'The free plan allows one pending invite at a time. Revoke the existing invite first.';
      end if;
    end;
  end if;

  -- Generate token: 32 random bytes → base64url (no padding, url-safe).
  -- extensions.* required because set search_path = '' excludes the extensions schema.
  v_raw_token  := encode(extensions.gen_random_bytes(32), 'base64');
  -- Convert standard base64 to base64url: replace +→-, /→_, strip =
  v_raw_token  := replace(replace(rtrim(v_raw_token, '='), '+', '-'), '/', '_');
  -- Hash for storage.
  v_token_hash := encode(extensions.digest(v_raw_token, 'sha256'), 'hex');

  insert into public.household_invitations
    (household_id, invited_email, role, token_hash, invited_by)
  values
    (p_household_id, p_email, p_role, v_token_hash, v_uid);

  return v_raw_token;
end;
$$;

grant execute on function public.create_invite(uuid, text, text) to authenticated;

-- ─── accept_invite ───────────────────────────────────────────────────────────
-- Validates token, adds membership, optionally cleans up caller's empty household.
-- First invitee to a household gets admin; subsequent ones get member (unless
-- the invite itself specifies admin).

create or replace function public.accept_invite(p_token text)
returns jsonb   -- { household_id, role, household_name }
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid           uuid := auth.uid();
  v_token_hash    text;
  v_invite        public.household_invitations%rowtype;
  v_assigned_role text;
  v_household     public.households%rowtype;
  v_caller_email  text;
  v_old_hh_id     uuid;
  v_old_hh_pets   int;
  v_old_hh_members int;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  -- Hash the supplied token.
  -- extensions.* required because set search_path = '' excludes the extensions schema.
  v_token_hash := encode(extensions.digest(p_token, 'sha256'), 'hex');

  -- Look up the invite.
  select * into v_invite
  from public.household_invitations
  where token_hash = v_token_hash;

  if not found then
    raise exception 'invalid_token'
      using detail = 'Invite not found.';
  end if;

  if v_invite.revoked_at is not null then
    raise exception 'invite_revoked'
      using detail = 'This invite has been revoked.';
  end if;

  if v_invite.accepted_at is not null then
    raise exception 'invite_already_used'
      using detail = 'This invite has already been accepted.';
  end if;

  if v_invite.expires_at < now() then
    raise exception 'invite_expired'
      using detail = 'This invite has expired. Ask an admin to send a new one.';
  end if;

  -- Email-matched invite: only the invited email may accept.
  if v_invite.invited_email is not null then
    select email into v_caller_email
    from auth.users
    where id = v_uid;

    if lower(trim(v_caller_email)) <> v_invite.invited_email then
      raise exception 'invite_email_mismatch'
        using detail = 'This invite was sent to a different email address.';
    end if;
  end if;

  -- Caller must not already be a member of this household.
  if public.is_household_member(v_invite.household_id) then
    raise exception 'already_member'
      using detail = 'You are already a member of this household.';
  end if;

  -- Free-plan check at accept time.
  if public._is_over_free_limit(v_invite.household_id) then
    raise exception 'free_plan_limit'
      using detail = 'The free plan includes 2 people. Upgrade to Plus to invite more.';
  end if;

  -- Determine role: use the invite's role.
  -- (First-invitee-gets-admin rule was removed in favour of always using the invite role,
  --  since the inviter explicitly chose it via create_invite.)
  v_assigned_role := v_invite.role;

  -- ── Clean up caller's old empty household ────────────────────────────────
  -- If the caller is the sole owner of a household with no pets and no other
  -- members, delete it and clear current_household_id.
  select hm.household_id into v_old_hh_id
  from public.household_members hm
  where hm.user_id = v_uid
    and hm.role = 'owner'
  order by hm.joined_at asc
  limit 1;

  if v_old_hh_id is not null then
    select count(*)::int into v_old_hh_members
    from public.household_members
    where household_id = v_old_hh_id;

    select count(*)::int into v_old_hh_pets
    from public.pets
    where household_id = v_old_hh_id
      and status = 'active';

    if v_old_hh_members = 1 and v_old_hh_pets = 0 then
      -- Safe to delete — sole member, no pets.
      delete from public.households where id = v_old_hh_id;
      -- current_household_id FK is ON DELETE SET NULL, so it clears automatically.
    end if;
  end if;

  -- ── Add membership ────────────────────────────────────────────────────────
  insert into public.household_members (household_id, user_id, role)
  values (v_invite.household_id, v_uid, v_assigned_role);

  -- Mark invite as accepted.
  update public.household_invitations
  set accepted_at = now(), accepted_by = v_uid
  where id = v_invite.id;

  -- Update the caller's current_household_id.
  update public.profiles
  set current_household_id = v_invite.household_id
  where id = v_uid;

  -- Return enough for the app to route correctly.
  select * into v_household
  from public.households
  where id = v_invite.household_id;

  return jsonb_build_object(
    'household_id',   v_invite.household_id,
    'household_name', v_household.name,
    'role',           v_assigned_role
  );
end;
$$;

grant execute on function public.accept_invite(text) to authenticated;

-- ─── revoke_invite ───────────────────────────────────────────────────────────

create or replace function public.revoke_invite(p_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_invite public.household_invitations%rowtype;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select * into v_invite
  from public.household_invitations
  where id = p_invite_id;

  if not found then
    raise exception 'not_found';
  end if;

  -- Must be owner or admin of the household.
  if not public.has_household_role(v_invite.household_id, 'owner', 'admin') then
    raise exception 'permission denied';
  end if;

  if v_invite.accepted_at is not null then
    raise exception 'invite_already_used'
      using detail = 'Cannot revoke an already-accepted invite.';
  end if;

  update public.household_invitations
  set revoked_at = now()
  where id = p_invite_id;
end;
$$;

grant execute on function public.revoke_invite(uuid) to authenticated;
