create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text not null check (char_length(full_name) between 1 and 100),
  avatar_path   text,
  timezone      text not null default 'UTC',
  locale        text not null default 'en',
  weight_unit   text not null default 'kg' check (weight_unit in ('kg', 'lb')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- updated_at trigger
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- RLS
alter table public.profiles enable row level security;

-- Users can read their own profile, plus profiles of people who share a household (name + avatar only)
create policy "profiles: own read"
  on public.profiles for select
  using ((select auth.uid()) = id);

-- Note: "profiles: household member read" policy is in 20261203000004_households.sql
-- because it references household_members which doesn't exist yet at this point.

-- No INSERT policy: insert happens only through the handle_new_user trigger (security definer).

create policy "profiles: own update"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Grants
-- No INSERT grant: profiles are created exclusively by the handle_new_user trigger (security definer).
-- Clients can read and update their own profile only.
grant select, update on public.profiles to authenticated;

-- Trigger: auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, timezone, locale)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'timezone', 'UTC'),
    coalesce(new.raw_user_meta_data->>'locale', 'en')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
