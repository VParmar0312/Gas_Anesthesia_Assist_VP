-- C-14 (ADR-005 §4: "a daily request cap stops a runaway client"): the dollar ceilings alone let a looping client make
-- many cheap calls. This version of ai_hold also counts the resident's ai_usage rows since the start of the UTC day (one
-- row per metered call, holds in flight included) and refuses with scope 'requests' once p_day_requests is reached. The
-- count runs under the same advisory lock as the ceilings, so calls arriving together cannot pass the cap together. The
-- index ai_usage_user_month (user_id, created_at) serves the count.
--
-- A new overload with one more argument: the six-argument ai_hold stays until the case-build function that calls this
-- one is deployed everywhere, so applying this migration first breaks nothing. Like it, this one is for service_role
-- only. A later migration drops the six-argument version.
create function public.ai_hold(
  p_user uuid,
  p_task text,
  p_model text,
  p_worst numeric,
  p_month_ceiling numeric,
  p_day_ceiling numeric,
  p_day_requests integer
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
  n bigint;
  new_id bigint;
begin
  if p_user is null or p_worst is null or p_worst < 0 or p_month_ceiling is null or p_day_ceiling is null
     or p_day_requests is null or p_day_requests < 1 then
    raise exception 'ai_hold: bad arguments';
  end if;
  perform pg_advisory_xact_lock(hashtext('gas.ai_hold'));
  select coalesce(sum(cost_usd), 0) into m
  from public.ai_usage
  where user_id = p_user
    and created_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  select count(*) into n
  from public.ai_usage
  where user_id = p_user
    and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  if n >= p_day_requests then
    return query select false, 'requests'::text, m, null::bigint;
    return;
  end if;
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
revoke execute on function public.ai_hold(uuid, text, text, numeric, numeric, numeric, integer) from public, anon, authenticated;
grant execute on function public.ai_hold(uuid, text, text, numeric, numeric, numeric, integer) to service_role;
