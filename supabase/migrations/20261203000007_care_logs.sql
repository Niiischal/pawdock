create table public.care_logs (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households(id) on delete cascade,
  pet_id          uuid not null references public.pets(id) on delete cascade,
  routine_id      uuid references public.care_routines(id) on delete set null,
  occurrence_date date not null,
  scheduled_time  time,
  kind            text not null check (kind in ('feeding', 'walk', 'medication', 'litter', 'grooming', 'play', 'other')),
  status          text not null check (status in ('done', 'skipped')),
  details         jsonb,
  note            text,
  photo_path      text,
  logged_by       uuid not null references public.profiles(id),
  logged_at       timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  -- Unique constraint prevents double-logging same routine occurrence
  unique (routine_id, occurrence_date, scheduled_time)
);

create index idx_care_logs_household_id on public.care_logs(household_id);
create index idx_care_logs_pet_id on public.care_logs(pet_id);
create index idx_care_logs_occurrence_date on public.care_logs(occurrence_date);

alter table public.care_logs enable row level security;

-- Check pet belongs to same household, and routine (if provided) belongs to same household
create or replace function public.check_care_log_household()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Verify pet belongs to household
  if not exists (
    select 1 from public.pets
    where id = new.pet_id and household_id = new.household_id
  ) then
    raise exception 'pet_id does not belong to household_id';
  end if;
  -- If routine_id provided, verify it belongs to same household
  if new.routine_id is not null then
    if not exists (
      select 1 from public.care_routines
      where id = new.routine_id and household_id = new.household_id
    ) then
      raise exception 'routine not found in household';
    end if;
  end if;
  return new;
end;
$$;

create trigger care_logs_check_household
  before insert or update on public.care_logs
  for each row execute function public.check_care_log_household();

-- RLS
create policy "care_logs: household member read"
  on public.care_logs for select
  using (public.is_household_member(household_id));

create policy "care_logs: member insert"
  on public.care_logs for insert
  with check (
    public.is_household_member(household_id)
    and (select auth.uid()) = logged_by
  );

-- Members can update their own logs; owner/admin can update anyone's
create policy "care_logs: own update"
  on public.care_logs for update
  using (
    (select auth.uid()) = logged_by
    and public.is_household_member(household_id)
  )
  with check (
    (select auth.uid()) = logged_by
    and public.is_household_member(household_id)
  );

create policy "care_logs: owner/admin update"
  on public.care_logs for update
  using (public.has_household_role(household_id, 'owner', 'admin'))
  with check (public.has_household_role(household_id, 'owner', 'admin'));

-- Members can delete their own; owner/admin can delete anyone's
create policy "care_logs: own delete"
  on public.care_logs for delete
  using (
    (select auth.uid()) = logged_by
    and public.is_household_member(household_id)
  );

create policy "care_logs: owner/admin delete"
  on public.care_logs for delete
  using (public.has_household_role(household_id, 'owner', 'admin'));

grant select, insert, update, delete on public.care_logs to authenticated;

-- log_care_task RPC — idempotent, handles the unique constraint (double-tap = "already done")
create or replace function public.log_care_task(
  p_household_id    uuid,
  p_pet_id          uuid,
  p_routine_id      uuid,
  p_occurrence_date date,
  p_scheduled_time  time,
  p_kind            text,
  p_status          text default 'done',
  p_details         jsonb default null,
  p_note            text default null
)
returns public.care_logs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_log public.care_logs;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  -- Verify membership
  if not public.is_household_member(p_household_id) then
    raise exception 'not a member of this household';
  end if;

  -- Verify pet belongs to household
  if not exists (
    select 1 from public.pets
    where id = p_pet_id and household_id = p_household_id
  ) then
    raise exception 'pet not found in household';
  end if;

  -- Idempotent insert: only use ON CONFLICT when routine_id is not null.
  -- NULL routine_id = unplanned activity; NULLs are always distinct in the unique index
  -- so a plain INSERT is correct (no deduplication needed for unplanned logs).
  if p_routine_id is not null then
    insert into public.care_logs (
      household_id, pet_id, routine_id, occurrence_date, scheduled_time,
      kind, status, details, note, logged_by
    )
    values (
      p_household_id, p_pet_id, p_routine_id, p_occurrence_date, p_scheduled_time,
      p_kind, p_status, p_details, p_note, auth.uid()
    )
    on conflict (routine_id, occurrence_date, scheduled_time)
    do nothing
    returning * into v_log;

    -- Conflict hit (do nothing) — fetch the existing log so caller can show "Fed by Sam"
    if v_log is null then
      select * into v_log
      from public.care_logs
      where routine_id = p_routine_id
        and occurrence_date = p_occurrence_date
        and (
          (scheduled_time = p_scheduled_time)
          or (scheduled_time is null and p_scheduled_time is null)
        );
    end if;
  else
    -- Unplanned log — always insert
    insert into public.care_logs (
      household_id, pet_id, routine_id, occurrence_date, scheduled_time,
      kind, status, details, note, logged_by
    )
    values (
      p_household_id, p_pet_id, null, p_occurrence_date, p_scheduled_time,
      p_kind, p_status, p_details, p_note, auth.uid()
    )
    returning * into v_log;
  end if;

  return v_log;
end;
$$;

grant execute on function public.log_care_task(uuid, uuid, uuid, date, time, text, text, jsonb, text) to authenticated;
