-- C-08c (C-20 review F3): usage rows with no account (kept after an account deletion, 20261215120000, and the
-- evaluation holds, 20261215140000) count only toward the all-accounts daily ceiling of their own UTC day. After that
-- day they serve no ceiling and no resident, so they are deleted. Rows with an account are not touched: they carry the
-- resident's monthly allowance and request count and go when the account is deleted (user_id set null, then purged
-- here after their day).
create function public.ai_usage_purge_delinked()
returns integer
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  n integer;
begin
  delete from public.ai_usage
  where user_id is null
    and created_at < date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  get diagnostics n = row_count;
  return n;
end;
$$;
-- Security invoker like every Gas function (P-08), and executable by no API role: service_role has no delete on
-- ai_usage and no grant here, so only the database owner's scheduled job below runs it.
revoke execute on function public.ai_usage_purge_delinked() from public, anon, authenticated, service_role;

-- Daily at 00:15 UTC where the platform offers pg_cron (Supabase does); a plain PostgreSQL without it (the local
-- migration check) gets the function only, and the function alone is what that check tests.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('gas-purge-delinked-usage', '15 0 * * *', 'select public.ai_usage_purge_delinked()');
  end if;
end;
$$;
