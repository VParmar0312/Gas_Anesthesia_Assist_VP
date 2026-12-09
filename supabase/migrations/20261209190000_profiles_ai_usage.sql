-- C-03a, C-04a (run 97): the first tables, only what the case builder needs (ADR-003 §4, D-21).
-- No patient field anywhere (D-07): a profile describes the resident, ai_usage counts tokens and dollars.
-- Applied to gas-dev only. gas-prod gets it at the owner's word.

-- One row per resident, keyed by the backend's own user id (C-26: never the Apple `sub`).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'resident' check (role in ('student', 'resident', 'attending', 'pd')),
  training_year smallint check (training_year between 0 and 8),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per model call, written only by the server (Edge Function with the secret key). The resident reads own rows.
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  task text not null check (char_length(task) <= 40),
  model text not null check (char_length(model) <= 60),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  cache_read_tokens integer not null default 0 check (cache_read_tokens >= 0),
  cache_write_tokens integer not null default 0 check (cache_write_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  cost_usd numeric(12, 6) not null check (cost_usd >= 0)
);
create index ai_usage_user_month on public.ai_usage (user_id, created_at);

alter table public.profiles enable row level security;
alter table public.ai_usage enable row level security;

-- Nothing for anonymous callers. Signed-in residents: the columns they may touch, then the rows (policies below).
revoke all on public.profiles, public.ai_usage from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, training_year) on public.profiles to authenticated;
grant update (training_year, updated_at) on public.profiles to authenticated;
grant delete on public.profiles to authenticated;
grant select on public.ai_usage to authenticated;
grant select, insert on public.ai_usage to service_role;
grant select, insert, update, delete on public.profiles to service_role;

-- Role is not in the insert or update grants, so a resident cannot make themselves an attending or program director.
create policy "profiles: read own" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "profiles: create own" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
create policy "profiles: delete own" on public.profiles for delete to authenticated
  using ((select auth.uid()) = id);

-- Read only; no insert, update or delete policy for residents, so spend cannot be lowered or faked from the app.
create policy "ai_usage: read own" on public.ai_usage for select to authenticated
  using ((select auth.uid()) = user_id);

-- Month-to-date spend for the signed-in resident; security invoker, so the policy above decides which rows count.
create function public.ai_month_spend()
returns numeric
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(sum(cost_usd), 0)
  from public.ai_usage
  where user_id = (select auth.uid())
    and created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
$$;
revoke execute on function public.ai_month_spend() from public, anon;
grant execute on function public.ai_month_spend() to authenticated, service_role;
