-- Reis Personal: private JSONB state with Supabase Auth and scoped RPC access.
-- Raw tables are never accessible through the Data API; callers use the checked RPCs below.

create table public.reis_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  trainer_id uuid references public.reis_accounts(id) on delete set null,
  app_key text not null unique,
  role text not null check (role in ('trainer', 'student')),
  email text not null,
  display_name text not null,
  profile_data jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint reis_account_parent check (
    (role = 'trainer' and trainer_id is null) or (role = 'student' and trainer_id is not null)
  )
);
create unique index reis_accounts_email_unique on public.reis_accounts (lower(email)) where email <> '';
alter table public.reis_accounts enable row level security;
revoke all on public.reis_accounts from public, anon, authenticated;

create table public.reis_settings (
  id boolean primary key default true check (id),
  bootstrap_email text,
  updated_at timestamptz not null default now()
);
insert into public.reis_settings (id, bootstrap_email) values (true, null)
on conflict (id) do nothing;
alter table public.reis_settings enable row level security;
revoke all on public.reis_settings from public, anon, authenticated;

create table public.reis_state (
  id boolean primary key default true check (id),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.reis_state (id, payload) values (true, '{}'::jsonb)
on conflict (id) do nothing;
alter table public.reis_state enable row level security;
revoke all on public.reis_state from public, anon, authenticated;
comment on table public.reis_accounts is 'RLS enabled; private account registry accessed only by vetted security-definer RPCs.';
comment on table public.reis_settings is 'RLS enabled; bootstrap settings are inaccessible from the client API.';
comment on table public.reis_state is 'RLS enabled; application JSON state is inaccessible directly from the client API.';

