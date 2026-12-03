-- Subscriptions (server-written only via store webhooks; clients read their own household's)
create table public.subscriptions (
  id                  uuid primary key default gen_random_uuid(),
  household_id        uuid not null references public.households(id) on delete cascade,
  plan                text not null default 'free' check (plan in ('free', 'plus')),
  status              text not null default 'active',
  current_period_end  timestamptz,
  payer_user_id       uuid references public.profiles(id),
  store               text,
  store_ref           text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (household_id)
);

create trigger subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

create index idx_subscriptions_household_id on public.subscriptions(household_id);

alter table public.subscriptions enable row level security;

create policy "subscriptions: household member read"
  on public.subscriptions for select
  using (public.is_household_member(household_id));

-- No client INSERT/UPDATE/DELETE — service role only (store webhooks via Edge Function)
grant select on public.subscriptions to authenticated;

-- Push tokens
create table public.push_tokens (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  device_id   text not null,
  token       text not null,
  platform    text not null check (platform in ('ios', 'android')),
  updated_at  timestamptz not null default now(),
  unique (user_id, device_id)
);

create index idx_push_tokens_user_id on public.push_tokens(user_id);

alter table public.push_tokens enable row level security;

create policy "push_tokens: own read"
  on public.push_tokens for select
  using ((select auth.uid()) = user_id);

create policy "push_tokens: own insert"
  on public.push_tokens for insert
  with check ((select auth.uid()) = user_id);

create policy "push_tokens: own update"
  on public.push_tokens for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "push_tokens: own delete"
  on public.push_tokens for delete
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.push_tokens to authenticated;
