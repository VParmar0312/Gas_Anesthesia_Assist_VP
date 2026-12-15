-- C-14a (C-20 review F4): drop the six-argument ai_hold that has no per-resident request cap.
-- Safe once every deployed case-build calls the seven-argument overload (20261215100000_ai_hold_request_cap.sql):
-- case-build v10 on gas-dev does (supabase/functions/case-build/index.ts passes p_day_requests). gas-prod has no
-- Gas functions yet (GAS2-PROD-2), so it gets this migration with the others and never has a caller of the old one.
drop function if exists public.ai_hold(uuid, text, text, numeric, numeric, numeric);
