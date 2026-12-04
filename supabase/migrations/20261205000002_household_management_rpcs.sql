-- Sprint 2A: household management RPCs
--
-- Rules enforced here:
--   • Admins can change member↔admin; they cannot touch the owner's role.
--   • Only the owner can transfer ownership (demotes themselves to admin).
--   • Removing a member: logs stay (logged_by is a profiles FK, not members FK).
--   • leave_household: blocked if the caller is the sole owner — must transfer first.
--   • All writes are security definer; clients never write household_members directly.

-- ─── change_member_role ───────────────────────────────────────────────────────
-- Owner can set any role (admin/member) for any non-owner member.
-- Admin can set member→admin or admin→member, but cannot touch the owner.

create or replace function public.change_member_role(
  p_household_id  uuid,
  p_target_user   uuid,
  p_new_role      text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_caller_role text;
  v_target_role text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  if p_new_role not in ('admin', 'member') then
    raise exception 'invalid_role'
      using detail = 'Use transfer_ownership to assign the owner role.';
  end if;

  -- Get caller's role.
  select role into v_caller_role
  from public.household_members
  where household_id = p_household_id and user_id = v_uid;

  if not found or v_caller_role not in ('owner', 'admin') then
    raise exception 'permission denied';
  end if;

  -- Get target's current role.
  select role into v_target_role
  from public.household_members
  where household_id = p_household_id and user_id = p_target_user;

  if not found then
    raise exception 'not_found'
      using detail = 'Target user is not a member of this household.';
  end if;

  -- Admins cannot change the owner's role.
  if v_caller_role = 'admin' and v_target_role = 'owner' then
    raise exception 'permission denied'
      using detail = 'Admins cannot change the owner''s role.';
  end if;

  -- Owner cannot demote themselves via this function (use transfer_ownership).
  if p_target_user = v_uid and v_caller_role = 'owner' then
    raise exception 'invalid_operation'
      using detail = 'Use transfer_ownership to change your own role.';
  end if;

  update public.household_members
  set role = p_new_role
  where household_id = p_household_id and user_id = p_target_user;
end;
$$;

grant execute on function public.change_member_role(uuid, uuid, text) to authenticated;

-- ─── remove_member ────────────────────────────────────────────────────────────
-- Owner or admin can remove any non-owner member.
-- The member's care_logs remain (they belong to the household, not the member).

create or replace function public.remove_member(
  p_household_id  uuid,
  p_target_user   uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_caller_role text;
  v_target_role text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  if p_target_user = v_uid then
    raise exception 'invalid_operation'
      using detail = 'Use leave_household to remove yourself.';
  end if;

  select role into v_caller_role
  from public.household_members
  where household_id = p_household_id and user_id = v_uid;

  if not found or v_caller_role not in ('owner', 'admin') then
    raise exception 'permission denied';
  end if;

  select role into v_target_role
  from public.household_members
  where household_id = p_household_id and user_id = p_target_user;

  if not found then
    raise exception 'not_found'
      using detail = 'Target user is not a member of this household.';
  end if;

  -- Cannot remove the owner.
  if v_target_role = 'owner' then
    raise exception 'permission denied'
      using detail = 'The owner cannot be removed. Transfer ownership first.';
  end if;

  -- Admin cannot remove another admin (only owner can).
  if v_caller_role = 'admin' and v_target_role = 'admin' then
    raise exception 'permission denied'
      using detail = 'Admins cannot remove other admins.';
  end if;

  delete from public.household_members
  where household_id = p_household_id and user_id = p_target_user;

  -- Clear current_household_id if it pointed here.
  update public.profiles
  set current_household_id = null
  where id = p_target_user
    and current_household_id = p_household_id;
end;
$$;

grant execute on function public.remove_member(uuid, uuid) to authenticated;

-- ─── transfer_ownership ───────────────────────────────────────────────────────
-- Only the current owner can call this.
-- New owner must already be a member. Caller becomes admin.

create or replace function public.transfer_ownership(
  p_household_id  uuid,
  p_new_owner     uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_caller_role text;
  v_target_role text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  if p_new_owner = v_uid then
    raise exception 'invalid_operation'
      using detail = 'You are already the owner.';
  end if;

  select role into v_caller_role
  from public.household_members
  where household_id = p_household_id and user_id = v_uid;

  if not found or v_caller_role <> 'owner' then
    raise exception 'permission denied'
      using detail = 'Only the owner can transfer ownership.';
  end if;

  select role into v_target_role
  from public.household_members
  where household_id = p_household_id and user_id = p_new_owner;

  if not found then
    raise exception 'not_found'
      using detail = 'Target user is not a member of this household.';
  end if;

  -- Promote new owner, demote old owner to admin.
  update public.household_members
  set role = 'owner'
  where household_id = p_household_id and user_id = p_new_owner;

  update public.household_members
  set role = 'admin'
  where household_id = p_household_id and user_id = v_uid;
end;
$$;

grant execute on function public.transfer_ownership(uuid, uuid) to authenticated;

-- ─── leave_household ─────────────────────────────────────────────────────────
-- Any member can leave. Owner is blocked if they're the sole owner.
-- (They must transfer ownership first.)

create or replace function public.leave_household(p_household_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_my_role    text;
  v_owner_count int;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select role into v_my_role
  from public.household_members
  where household_id = p_household_id and user_id = v_uid;

  if not found then
    raise exception 'not_found'
      using detail = 'You are not a member of this household.';
  end if;

  if v_my_role = 'owner' then
    -- Check whether there is another owner.
    select count(*)::int into v_owner_count
    from public.household_members
    where household_id = p_household_id and role = 'owner';

    if v_owner_count <= 1 then
      raise exception 'sole_owner'
        using detail = 'You are the only owner. Transfer ownership before leaving.';
    end if;
  end if;

  delete from public.household_members
  where household_id = p_household_id and user_id = v_uid;

  -- Clear current_household_id if it pointed here.
  update public.profiles
  set current_household_id = null
  where id = v_uid
    and current_household_id = p_household_id;
end;
$$;

grant execute on function public.leave_household(uuid) to authenticated;
