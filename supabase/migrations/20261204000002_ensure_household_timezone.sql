-- Add p_timezone to ensure_household.
-- For new households: saves the device timezone.
-- For existing households still on the UTC default: updates to the real timezone.
--   (This handles users who signed up before this migration was deployed.)

-- Drop the old single-arg overload so there is no ambiguity when calling with no args.
drop function if exists public.ensure_household(text);

create or replace function public.ensure_household(
  p_name     text default null,
  p_timezone text default null
)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_name       text;
  v_tz         text;
  v_household  public.households;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  -- Normalise timezone: trim, fall back to 'UTC' if blank or invalid.
  v_tz := coalesce(nullif(trim(p_timezone), ''), 'UTC');
  -- Basic sanity check — pg_timezone_names rejects nonsense strings.
  if not exists (select 1 from pg_timezone_names where name = v_tz) then
    v_tz := 'UTC';
  end if;

  -- Return (and optionally fix) the existing household.
  select h.* into v_household
  from public.household_members hm
  join public.households h on h.id = hm.household_id
  where hm.user_id = v_uid
  order by hm.joined_at asc
  limit 1;

  if found then
    -- Backfill timezone if it is still the default 'UTC' and the caller
    -- supplied a real timezone (covers users who signed up before this change).
    if v_household.timezone = 'UTC' and v_tz <> 'UTC' then
      update public.households
      set timezone = v_tz
      where id = v_household.id
      returning * into v_household;
    end if;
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

  v_name := left(v_name, 100);
  if char_length(v_name) < 1 then
    v_name := 'My home';
  end if;

  insert into public.households (name, timezone, created_by)
  values (v_name, v_tz, v_uid)
  returning * into v_household;

  insert into public.household_members (household_id, user_id, role)
  values (v_household.id, v_uid, 'owner');

  return v_household;
end;
$$;

-- Keep old single-arg signature working (called by existing clients with just p_name).
grant execute on function public.ensure_household(text, text) to authenticated;
