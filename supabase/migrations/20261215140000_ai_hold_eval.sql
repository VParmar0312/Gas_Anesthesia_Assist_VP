-- C-31a: the capped evaluation (case-build called with x-gas-eval-token, honoured only where GAS_ALLOW_EVAL_TOKEN is
-- "true", gas-dev only) has no resident, so case-build skipped the hold and wrote no ai_usage row: its spend did not
-- count against the all-accounts daily dollar ceiling, and later calls could not see it.
--
-- ai_hold_eval is the evaluation's hold: under the same advisory lock as both public.ai_hold overloads, it checks
-- today's spend across every account (holds in flight included) against p_day_ceiling and, when the call's worst case
-- fits, writes an ai_usage row with user_id null at that worst case and returns its id. case-build corrects the row to
-- the real cost after the answer, as it does a resident's hold. The per-resident month ceiling and request cap do not
-- apply: there is no resident. A null user_id row counts toward every day sum (ai_day_spend_all and the day sum in
-- both ai_hold overloads filter on time only) and toward no resident's month sum, request count or read policy
-- (20261215120000_ai_usage_kept_on_account_delete.sql made user_id nullable).
--
-- A new function, not a change to ai_hold: ai_hold still refuses a null user, so a resident's hold can never be written
-- without its owner. Like ai_hold, it is for service_role only. The deployed case-build does not call it until it is
-- redeployed, so applying this migration first breaks nothing.
create function public.ai_hold_eval(
  p_task text,
  p_model text,
  p_worst numeric,
  p_day_ceiling numeric
)
returns table (allowed boolean, scope text, hold_id bigint)
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  d numeric;
  new_id bigint;
begin
  if p_task is null or p_model is null or p_worst is null or p_worst < 0 or p_day_ceiling is null then
    raise exception 'ai_hold_eval: bad arguments';
  end if;
  perform pg_advisory_xact_lock(hashtext('gas.ai_hold'));
  select coalesce(sum(cost_usd), 0) into d
  from public.ai_usage
  where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  if d + p_worst > p_day_ceiling then
    return query select false, 'day'::text, null::bigint;
    return;
  end if;
  insert into public.ai_usage (user_id, task, model, cost_usd)
  values (null, left(p_task, 40), left(p_model, 60), ceil(p_worst * 1000000) / 1000000)
  returning id into new_id;
  return query select true, null::text, new_id;
end;
$$;
revoke execute on function public.ai_hold_eval(text, text, numeric, numeric) from public, anon, authenticated;
grant execute on function public.ai_hold_eval(text, text, numeric, numeric) to service_role;
