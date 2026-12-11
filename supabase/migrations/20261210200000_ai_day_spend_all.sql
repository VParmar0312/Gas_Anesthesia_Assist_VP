-- L-25 (P-07, severity medium): today's model spend across every account, for the case-build function's daily ceiling.
-- Security invoker and executable only by service_role, which bypasses row-level security on ai_usage; residents
-- (authenticated) and anon cannot call it, so no account can read others' spend.
create function public.ai_day_spend_all()
returns numeric
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(sum(cost_usd), 0)
  from public.ai_usage
  where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
$$;
revoke execute on function public.ai_day_spend_all() from public, anon, authenticated;
grant execute on function public.ai_day_spend_all() to service_role;
