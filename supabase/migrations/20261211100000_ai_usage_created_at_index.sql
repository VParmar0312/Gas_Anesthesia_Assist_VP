-- P-08 (111th run): public.ai_day_spend_all() filters ai_usage on created_at alone, which the (user_id, created_at)
-- index cannot serve, so every metered call would scan the whole table. ai_usage is append-only and time-ordered.
create index ai_usage_created_at on public.ai_usage (created_at);
