-- L-29 (P-08 F3): the budget check and the charge were separate steps, so requests in flight could each pass the
-- monthly and daily ceilings. ai_hold checks both and writes a row at the call's worst-case cost in one transaction,
-- under one lock; the function then corrects that row to the real cost after the model answers. The lock lasts only
-- for this function (milliseconds), never for the model call. A hold that is never corrected stays at the worst case,
-- which overcounts and never undercounts.
create function public.ai_hold(
  p_user uuid,
  p_task text,
  p_model text,
  p_worst numeric,
  p_month_ceiling numeric,
  p_day_ceiling numeric
)
returns table (allowed boolean, scope text, month_spent numeric, hold_id bigint)
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  m numeric;
  d numeric;
  new_id bigint;
begin
  if p_user is null or p_worst is null or p_worst < 0 or p_month_ceiling is null or p_day_ceiling is null then
    raise exception 'ai_hold: bad arguments';
  end if;
  perform pg_advisory_xact_lock(hashtext('gas.ai_hold'));
  select coalesce(sum(cost_usd), 0) into m
  from public.ai_usage
  where user_id = p_user
    and created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  if m + p_worst > p_month_ceiling then
    return query select false, 'month'::text, m, null::bigint;
    return;
  end if;
  select coalesce(sum(cost_usd), 0) into d
  from public.ai_usage
  where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  if d + p_worst > p_day_ceiling then
    return query select false, 'day'::text, m, null::bigint;
    return;
  end if;
  insert into public.ai_usage (user_id, task, model, cost_usd)
  values (p_user, left(p_task, 40), left(p_model, 60), ceil(p_worst * 1000000) / 1000000)
  returning id into new_id;
  return query select true, null::text, m, new_id;
end;
$$;
revoke execute on function public.ai_hold(uuid, text, text, numeric, numeric, numeric) from public, anon, authenticated;
grant execute on function public.ai_hold(uuid, text, text, numeric, numeric, numeric) to service_role;

-- The server corrects its own hold to the real tokens and cost; residents still cannot write ai_usage at all.
grant update (input_tokens, cache_read_tokens, cache_write_tokens, output_tokens, cost_usd)
  on public.ai_usage to service_role;
