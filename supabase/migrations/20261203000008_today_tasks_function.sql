-- today_tasks: expand care routines for a given date into task rows, left-joined with care_logs
-- Returns one row per (routine × scheduled_time) so the UI can render done/due/overdue states.
create type public.today_task as (
  routine_id      uuid,
  pet_id          uuid,
  pet_name        text,
  pet_photo_path  text,
  title           text,
  kind            text,
  scheduled_time  time,
  status          text,         -- 'done' | 'skipped' | null (not yet logged)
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
  from public.care_routines r
  cross join lateral unnest(r.times) as t(time)
  join public.pets p on p.id = r.pet_id
  left join public.care_logs l
    on l.routine_id = r.id
   and l.occurrence_date = p_date
   and l.scheduled_time = t.time
  left join public.profiles pr on pr.id = l.logged_by
  where r.household_id = p_household_id
    and r.is_active = true
    and p.status = 'active'
    -- days_of_week: null means every day; otherwise check day of week (0=Sunday)
    and (
      r.days_of_week is null
      or extract(dow from p_date)::smallint = any(r.days_of_week)
    )
    -- Verify caller is a member
    and public.is_household_member(p_household_id)
  order by t.time asc nulls last, p.name asc;
$$;

grant execute on function public.today_tasks(uuid, date) to authenticated;
