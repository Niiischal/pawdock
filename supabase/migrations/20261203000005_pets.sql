create table public.pets (
  id                      uuid primary key default gen_random_uuid(),
  household_id            uuid not null references public.households(id) on delete cascade,
  name                    text not null check (char_length(name) between 1 and 60),
  species                 text not null check (species in ('dog', 'cat')),
  breed                   text,
  sex                     text check (sex in ('male', 'female', 'unknown')),
  date_of_birth           date,
  birthday_is_approximate boolean not null default false,
  adoption_date           date,
  color                   text,
  neutered                boolean,
  microchip_number        text,
  weight_grams            integer check (weight_grams > 0),
  allergies               text[] not null default '{}',
  conditions              text,
  diet_notes              text,
  photo_path              text,
  status                  text not null default 'active' check (status in ('active', 'memorial', 'archived')),
  created_by              uuid not null references public.profiles(id),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create trigger pets_updated_at
  before update on public.pets
  for each row execute function public.set_updated_at();

create index idx_pets_household_id on public.pets(household_id);

alter table public.pets enable row level security;

-- Immutability: household_id and created_by cannot change after insert
create or replace function public.prevent_pet_field_changes()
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

create trigger pets_immutable_fields
  before update on public.pets
  for each row execute function public.prevent_pet_field_changes();

-- RLS
create policy "pets: household member read"
  on public.pets for select
  using (public.is_household_member(household_id));

create policy "pets: member insert"
  on public.pets for insert
  with check (
    public.is_household_member(household_id)
    and (select auth.uid()) = created_by
  );

create policy "pets: member update"
  on public.pets for update
  using (public.is_household_member(household_id))
  -- WITH CHECK prevents moving a pet to a household the updater isn't a member of
  with check (public.is_household_member(household_id));

create policy "pets: owner/admin delete"
  on public.pets for delete
  using (public.has_household_role(household_id, 'owner', 'admin'));

grant select, insert, update, delete on public.pets to authenticated;

-- Pet contacts
create table public.pet_contacts (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households(id) on delete cascade,
  pet_id        uuid not null references public.pets(id) on delete cascade,
  kind          text not null check (kind in ('vet', 'emergency_vet', 'groomer', 'insurance', 'other')),
  name          text not null,
  phone         text,
  address       text,
  notes         text,
  created_by    uuid not null references public.profiles(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger pet_contacts_updated_at
  before update on public.pet_contacts
  for each row execute function public.set_updated_at();

create index idx_pet_contacts_pet_id on public.pet_contacts(pet_id);
create index idx_pet_contacts_household_id on public.pet_contacts(household_id);

alter table public.pet_contacts enable row level security;

-- Trigger: pet_id must belong to same household
create or replace function public.check_pet_household()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.pets
    where id = new.pet_id and household_id = new.household_id
  ) then
    raise exception 'pet_id does not belong to household_id';
  end if;
  return new;
end;
$$;

create trigger pet_contacts_check_household
  before insert or update on public.pet_contacts
  for each row execute function public.check_pet_household();

create policy "pet_contacts: household member read"
  on public.pet_contacts for select
  using (public.is_household_member(household_id));

create policy "pet_contacts: member insert"
  on public.pet_contacts for insert
  with check (public.is_household_member(household_id) and (select auth.uid()) = created_by);

create policy "pet_contacts: member update"
  on public.pet_contacts for update
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "pet_contacts: owner/admin delete"
  on public.pet_contacts for delete
  using (public.has_household_role(household_id, 'owner', 'admin'));

grant select, insert, update, delete on public.pet_contacts to authenticated;

-- Pet weight logs
create table public.pet_weight_logs (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references public.households(id) on delete cascade,
  pet_id        uuid not null references public.pets(id) on delete cascade,
  weight_grams  integer not null check (weight_grams > 0),
  measured_on   date not null,
  created_by    uuid not null references public.profiles(id),
  created_at    timestamptz not null default now()
);

create index idx_pet_weight_logs_pet_id on public.pet_weight_logs(pet_id);
create index idx_pet_weight_logs_household_id on public.pet_weight_logs(household_id);

alter table public.pet_weight_logs enable row level security;

create trigger pet_weight_logs_check_household
  before insert or update on public.pet_weight_logs
  for each row execute function public.check_pet_household();

create policy "pet_weight_logs: household member read"
  on public.pet_weight_logs for select
  using (public.is_household_member(household_id));

create policy "pet_weight_logs: member insert"
  on public.pet_weight_logs for insert
  with check (public.is_household_member(household_id) and (select auth.uid()) = created_by);

create policy "pet_weight_logs: owner/admin delete"
  on public.pet_weight_logs for delete
  using (public.has_household_role(household_id, 'owner', 'admin'));

grant select, insert, delete on public.pet_weight_logs to authenticated;
