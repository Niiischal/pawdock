-- Rebuild today_tasks to:
--   1. Include routine_created_at so the client can suppress day-one tasks
--   2. Filter out time slots that existed before the routine was created
--      (in the household's IANA timezone, so UTC+5:45 users are not affected
--       by the UTC date boundary at the wrong time)
--   3. The p_date argument is the wall-clock date in the household's timezone
--      (the client passes it via localDateInTz — see timeFormat.ts)

-- Drop and recreate the composite type to add routine_created_at
drop type if exists public.today_task cascade;

create type public.today_task as (
  routine_id          uuid,
  pet_id              uuid,
  pet_name            text,
  pet_photo_path      text,
  title               text,
  kind                text,
  scheduled_time      time,
  status              text,         -- 'done' | 'skipped' | null
  logged_by_id        uuid,
  logged_by_name      text,
  logged_at           timestamptz,
  log_id              uuid,
  routine_created_at  timestamptz   -- used by client to suppress day-one tasks
);

create or replace function public.today_tasks(p_household_id uuid, p_date date)
returns setof public.today_task
language sql
security definer
set search_path = ''
stable
as $$
  select
    r.id              as routine_id,
    r.pet_id,
    p.name            as pet_name,
    p.photo_path      as pet_photo_path,
    r.title,
    r.kind,
    t.time            as scheduled_time,
    l.status,
    l.logged_by       as logged_by_id,
    pr.full_name      as logged_by_name,
    l.logged_at,
    l.id              as log_id,
    r.created_at      as routine_created_at
  from public.households h
  join public.care_routines r on r.household_id = h.id
  cross join lateral unnest(r.times) as t(time)
  join public.pets p on p.id = r.pet_id
  left join public.care_logs l
    on l.routine_id = r.id
   and l.occurrence_date = p_date
   and l.scheduled_time = t.time
  left join public.profiles pr on pr.id = l.logged_by
  where h.id = p_household_id
    and r.is_active = true
    and p.status = 'active'
    -- Only show routines that existed on p_date (in household timezone)
    -- Prevents day-one tasks: a routine created at 09:00 UTC+5:45 on day 1
    -- should not show time slots that were "before" its creation that day.
    -- We compare the wall-clock date so a UTC+5:45 user at 11:00am is not
    -- affected by the UTC date still being yesterday.
    and (p_date::timestamptz at time zone h.timezone)::date
        >= (r.created_at at time zone h.timezone)::date
    -- days_of_week: null = every day
    and (
      r.days_of_week is null
      or extract(dow from p_date)::smallint = any(r.days_of_week)
    )
    and public.is_household_member(p_household_id)
  order by t.time asc nulls last, p.name asc;
$$;

grant execute on function public.today_tasks(uuid, date) to authenticated;
