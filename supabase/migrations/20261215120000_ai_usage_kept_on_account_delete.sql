-- C-08 review (medium): ai_usage.user_id was ON DELETE CASCADE, so deleting an account deleted its usage rows. Those
-- rows are what the all-accounts daily dollar ceiling sums (public.ai_day_spend_all and the day sum inside both
-- public.ai_hold overloads), so sign up, spend, delete and repeat escaped the shared daily ceiling.
--
-- From this migration on, deleting the auth user keeps its ai_usage rows and sets their user_id to null: the time,
-- task, model, token counts and cost stay, with no link to any account. The profiles row still goes by cascade.
--
-- Sums, checked one by one:
--   * public.ai_day_spend_all(): filters on created_at only, so rows with a null user_id count. Unchanged.
--   * public.ai_hold (six and seven arguments), day sum: filters on created_at only, so they count. Unchanged.
--   * public.ai_hold month sum and request count, public.ai_month_spend(): per resident (user_id = ...), so a null row
--     counts for nobody, which is right: the account is gone.
-- Row-level security: "ai_usage: read own" is auth.uid() = user_id, which is never true for a null user_id, so no
-- resident can read the kept rows; only service_role (which bypasses RLS) sees them.
alter table public.ai_usage
  drop constraint ai_usage_user_id_fkey,
  alter column user_id drop not null,
  add constraint ai_usage_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;
