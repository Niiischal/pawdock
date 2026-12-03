-- Households
create table public.households (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 100),
  timezone      text not null default 'UTC',
  currency_code text not null default 'USD',
  created_by    uuid not null references public.profiles(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger households_updated_at
  before update on public.households
  for each row execute function public.set_updated_at();

alter table public.households enable row level security;

-- Household members
create table public.household_members (
  household_id  uuid not null references public.households(id) on delete cascade,
  user_id       uuid not null references public.profiles(id) on delete cascade,
  role          text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at     timestamptz not null default now(),
  primary key (household_id, user_id)
);

alter table public.household_members enable row level security;

-- Indexes
create index idx_household_members_household_id on public.household_members(household_id);
create index idx_household_members_user_id on public.household_members(user_id);

-- Helper functions for RLS checks
-- Using (select auth.uid()) inside these security definer functions ensures the call
-- is evaluated once per query, not once per row.

create or replace function public.is_household_member(p_household_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.household_members
    where household_id = p_household_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function public.has_household_role(p_household_id uuid, variadic p_roles text[])
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.household_members
    where household_id = p_household_id
      and user_id = (select auth.uid())
      and role = any(p_roles)
  );
$$;

-- shares_household_with: true if the caller and p_other_user_id share any household.
-- Used by the "profiles: household member read" policy.
create or replace function public.shares_household_with(p_other_user_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.household_members hm1
    join public.household_members hm2
      on hm1.household_id = hm2.household_id
    where hm1.user_id = (select auth.uid())
      and hm2.user_id = p_other_user_id
  );
$$;

grant execute on function public.shares_household_with(uuid) to authenticated;

-- Households RLS
create policy "households: member read"
  on public.households for select
  using (public.is_household_member(id));

create policy "households: owner/admin update"
  on public.households for update
  using (public.has_household_role(id, 'owner', 'admin'))
  with check (public.has_household_role(id, 'owner', 'admin'));

-- Household members RLS (clients read; writes only through RPCs)
create policy "household_members: member read"
  on public.household_members for select
  using (public.is_household_member(household_id));

-- Now that household_members exists, add the cross-table profile read policy.
-- shares_household_with() is security definer and uses (select auth.uid()) internally.
create policy "profiles: household member read"
  on public.profiles for select
  using (public.shares_household_with(id));

-- Grants
grant select, update on public.households to authenticated;
grant select on public.household_members to authenticated;
-- No INSERT/DELETE grants on household_members — handled by SECURITY DEFINER RPCs only

-- create_household RPC — creates household + owner membership in one transaction
create or replace function public.create_household(p_name text, p_timezone text default 'UTC', p_currency_code text default 'USD')
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_household public.households;
begin
  -- Must be authenticated
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  -- Trim and validate
  p_name := trim(p_name);
  if char_length(p_name) < 1 or char_length(p_name) > 100 then
    raise exception 'household name must be 1–100 characters';
  end if;

  insert into public.households (name, timezone, currency_code, created_by)
  values (p_name, p_timezone, p_currency_code, auth.uid())
  returning * into v_household;

  insert into public.household_members (household_id, user_id, role)
  values (v_household.id, auth.uid(), 'owner');

  return v_household;
end;
$$;

grant execute on function public.create_household(text, text, text) to authenticated;
