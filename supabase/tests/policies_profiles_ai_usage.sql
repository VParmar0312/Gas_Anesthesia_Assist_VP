-- C-04a policy tests for profiles and ai_usage. Run the whole file in one go (Supabase SQL editor or the connector's
-- execute_sql) against gas-dev; it rolls back, so nothing is kept. Success prints "C-04a: 12 policy checks passed".
-- Synthetic users only (two fixed UUIDs, no email); no patient data.
begin;

insert into auth.users (id, aud, role) values
  ('00000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated');
-- As the server would (service role bypasses RLS): one call each.
insert into public.ai_usage (user_id, task, model, output_tokens, cost_usd) values
  ('00000000-0000-4000-8000-00000000000a', 'case-build', 'claude-haiku-5-5', 600, 0.5),
  ('00000000-0000-4000-8000-00000000000b', 'case-build', 'claude-haiku-5-5', 600, 1.25);
insert into public.profiles (id, training_year) values ('00000000-0000-4000-8000-00000000000b', 1);

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';

do $$
declare n integer;
begin
  -- 1-2: usage is own rows only, and the month total counts only them.
  assert (select count(*) from public.ai_usage) = 1, 'FAIL 1: resident sees another resident''s usage';
  assert public.ai_month_spend() = 0.5, 'FAIL 2: month spend is not own spend';
  -- 3: residents cannot write usage (spend cannot be faked or lowered).
  begin
    insert into public.ai_usage (user_id, task, model, cost_usd)
      values ('00000000-0000-4000-8000-00000000000a', 'x', 'y', 0);
    raise exception 'FAIL 3: resident inserted usage';
  exception when insufficient_privilege then null;
  end;
  -- 4: nor delete it.
  begin
    delete from public.ai_usage;
    raise exception 'FAIL 4: resident deleted usage';
  exception when insufficient_privilege then null;
  end;
  -- 5: another resident's profile is invisible.
  assert (select count(*) from public.profiles) = 0, 'FAIL 5: resident sees another profile';
  -- 6: own profile can be created.
  insert into public.profiles (id, training_year) values ('00000000-0000-4000-8000-00000000000a', 2);
  assert (select count(*) from public.profiles) = 1, 'FAIL 6: own profile not created';
  -- 7: a profile for someone else cannot.
  begin
    insert into public.profiles (id) values ('00000000-0000-4000-8000-0000000000cc');
    raise exception 'FAIL 7: resident created a profile for another user';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
  -- 8: role cannot be set on insert or changed.
  begin
    update public.profiles set role = 'pd' where id = '00000000-0000-4000-8000-00000000000a';
    raise exception 'FAIL 8: resident changed own role';
  exception when insufficient_privilege then null;
  end;
  -- 9: training year can be changed on own profile.
  update public.profiles set training_year = 3 where id = '00000000-0000-4000-8000-00000000000a';
  get diagnostics n = row_count;
  assert n = 1, 'FAIL 9: own training year not updated';
  -- 10: another resident's profile cannot be changed (0 rows, no error).
  update public.profiles set training_year = 5 where id = '00000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  assert n = 0, 'FAIL 10: resident changed another profile';
  -- 11: a profile cannot be moved to another user id.
  begin
    update public.profiles set id = '00000000-0000-4000-8000-00000000000b'
      where id = '00000000-0000-4000-8000-00000000000a';
    raise exception 'FAIL 11: resident moved own profile to another id';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 12: anonymous callers reach nothing.
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
do $$
begin
  begin
    perform 1 from public.profiles;
    raise exception 'FAIL 12: anon read profiles';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.ai_usage;
    raise exception 'FAIL 12: anon read ai_usage';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ai_month_spend();
    raise exception 'FAIL 12: anon ran ai_month_spend';
  exception when insufficient_privilege then null;
  end;
end $$;

select 'C-04a: 12 policy checks passed' as result;
rollback;
