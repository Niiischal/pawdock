create table public.care_routines (
  id              uuid primary key default gen_random_uuid(),
  household_id    uuid not null references public.households(id) on delete cascade,
  pet_id          uuid not null references public.pets(id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 100),
  kind            text not null check (kind in ('feeding', 'walk', 'medication', 'litter', 'grooming', 'play', 'other')),
  times           time[] not null default '{}',
  days_of_week    smallint[] check (
                    days_of_week is null or (
                      array_length(days_of_week, 1) > 0
                    )
                  ),
  usual_assignee  uuid references public.profiles(id),
  details         jsonb,
  is_active       boolean not null default true,
  created_by      uuid not null references public.profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger care_routines_updated_at
  before update on public.care_routines
  for each row execute function public.set_updated_at();

create index idx_care_routines_household_id on public.care_routines(household_id);
create index idx_care_routines_pet_id on public.care_routines(pet_id);

alter table public.care_routines enable row level security;

-- Immutability
create or replace function public.prevent_routine_field_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.household_id <> old.household_id then
    raise exception 'household_id is immutable';
  end if;
  if new.created_by <> old.created_by then
    raise exception 'created_by is immutable';
  end if;
  return new;
end;
$$;

create trigger care_routines_immutable_fields
  before update on public.care_routines
  for each row execute function public.prevent_routine_field_changes();

-- Check pet belongs to same household
create trigger care_routines_check_household
  before insert or update on public.care_routines
  for each row execute function public.check_pet_household();

-- RLS
create policy "care_routines: household member read"
  on public.care_routines for select
  using (public.is_household_member(household_id));

create policy "care_routines: member insert"
  on public.care_routines for insert
  with check (public.is_household_member(household_id) and (select auth.uid()) = created_by);

create policy "care_routines: member update"
  on public.care_routines for update
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "care_routines: owner/admin delete"
  on public.care_routines for delete
  using (public.has_household_role(household_id, 'owner', 'admin'));

grant select, insert, update, delete on public.care_routines to authenticated;
