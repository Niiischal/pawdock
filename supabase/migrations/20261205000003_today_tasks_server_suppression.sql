-- Sprint 2A: move day-one slot suppression into today_tasks SQL.
--
-- Previously, today_tasks returned all slots for the creation date and the
-- client filtered out slots before the routine's creation wall-clock time
-- (returning 'not_tracked'). This caused a gap between what the app showed
-- and what server-side code (future notifications) would see.
--
-- New rule (SQL only):
--   On the routine's creation date (in household timezone), exclude any time
--   slot that is strictly before the routine's creation wall-clock time.
--   i.e. keep slots where:
--     p_date > creation_date  (any day after creation → show all slots)
--     OR t.time >= creation_wall_clock_time  (creation day → only slots from that time on)
--
-- routine_created_at is no longer needed in the composite type or the app.

-- Drop and recreate the composite type without routine_created_at.
drop type if exists public.today_task cascade;

create type public.today_task as (
  routine_id      uuid,
  pet_id          uuid,
  pet_name        text,
  pet_photo_path  text,
  title           text,
  kind            text,
  scheduled_time  time,
  status          text,
  logged_by_id    uuid,
  logged_by_name  text,
  logged_at       timestamptz,
  log_id          uuid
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
    l.id              as log_id
  from public.households h
  join public.care_routines r   on r.household_id = h.id
  cross join lateral unnest(r.times) as t(time)
  join public.pets p            on p.id = r.pet_id
  left join public.care_logs l
         on l.routine_id      = r.id
        and l.occurrence_date = p_date
        and l.scheduled_time  = t.time
  left join public.profiles pr  on pr.id = l.logged_by
  where h.id = p_household_id
    and r.is_active   = true
    and p.status      = 'active'
    and public.is_household_member(p_household_id)
    -- Only show routines that existed on p_date (date-level day-one guard).
    and (p_date::timestamptz at time zone h.timezone)::date
        >= (r.created_at at time zone h.timezone)::date
    -- Time-level day-one suppression (server-side, replaces client not_tracked):
    -- On the creation date, hide slots before the routine's wall-clock creation time.
    and (
      -- Any day after creation → show all time slots.
      (p_date::timestamptz at time zone h.timezone)::date
        > (r.created_at at time zone h.timezone)::date
      or
      -- Creation date → only slots at or after creation wall-clock time.
      t.time >= (r.created_at at time zone h.timezone)::time
    )
    -- days_of_week: null = every day.
    and (
      r.days_of_week is null
      or extract(dow from p_date)::smallint = any(r.days_of_week)
    )
  order by t.time asc nulls last, p.name asc;
$$;

grant execute on function public.today_tasks(uuid, date) to authenticated;
