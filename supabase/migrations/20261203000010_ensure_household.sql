-- ensure_household: idempotent — creates a household + owner membership only if the
-- caller has none. Safe to call on every session start; a no-op for existing users.
create or replace function public.ensure_household(
  p_name text default null
)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_name       text;
  v_household  public.households;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  -- Return the existing household if the user already owns or belongs to one.
  select h.* into v_household
  from public.household_members hm
  join public.households h on h.id = hm.household_id
  where hm.user_id = v_uid
  order by hm.joined_at asc
  limit 1;

  if found then
    return v_household;
  end if;

  -- No household yet — derive a name from the profile or fall back to the supplied arg.
  if p_name is null or trim(p_name) = '' then
    select coalesce(trim(full_name), 'My home') || '''s home'
    into v_name
    from public.profiles
    where id = v_uid;
  else
    v_name := trim(p_name);
  end if;

  -- Clamp to the CHECK constraint on households.name (1–100 chars).
  v_name := left(v_name, 100);
  if char_length(v_name) < 1 then
    v_name := 'My home';
  end if;

  insert into public.households (name, created_by)
  values (v_name, v_uid)
  returning * into v_household;

  insert into public.household_members (household_id, user_id, role)
  values (v_household.id, v_uid, 'owner');

  return v_household;
end;
$$;

grant execute on function public.ensure_household(text) to authenticated;
