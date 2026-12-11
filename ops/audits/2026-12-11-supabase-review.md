# Supabase schema and row-level security review (P-08)

**Date:** 11 December 2026, 111th run. **Scope:** `supabase/migrations/` (4 files), the case-build function's
database calls, ADR-003 §4. **Tools:** the supabase and supabase-postgres-best-practices skills (advice only), the
Supabase security and performance advisors on gas-dev, read-only catalogue queries. gas-prod was not touched. No
data was written to gas-dev; schema changes went through `apply_migration`, as for C-03a.

## 1. What holds

- Row-level security is on for both tables (`profiles`, `ai_usage`); anon has no grants; policies use
  `(select auth.uid())`, so it is evaluated once per query (best practices: security-rls-performance).
- Column grants keep `role` out of the resident's insert and update, so no one can make themselves a program director.
- `ai_usage` has no insert, update or delete for residents: spend cannot be faked or lowered from the app.
- Every function is `security invoker` with `set search_path = ''`; `ai_day_spend_all` runs only as service_role.
- The foreign key `ai_usage.user_id` is covered by the leading column of `ai_usage_user_month`.
- Advisors on gas-dev, 11 Dec 2026: security 0 lints, performance 0 lints (before and after the changes below).

## 2. Findings

| # | Finding | Severity | Done |
|---|---|---|---|
| F1 | `ai_day_spend_all()` (L-25a) filters on `created_at` alone; the `(user_id, created_at)` index cannot serve it, so each metered call would scan the whole table as it grows | low now (0 rows), grows with use | Built: index `ai_usage_created_at` (migration 20261211100000), applied to gas-dev |
| F2 | `profiles.updated_at` was writable by the resident and set by nothing else; ADR-003 §4 syncs by `updated_at` | low now, would break sync ordering | Built: trigger `profiles_touch_updated_at` sets it on every update; the resident's update grant on it is revoked (migration 20261211100100), applied to gas-dev. Read-only check: authenticated cannot update the column, the trigger exists; that it fires was not exercised (would need a write) |
| F3 | The budget check and the charge are separate steps (check, call the model, then record). Parallel requests each pass the check, so the monthly and daily ceilings can be exceeded by about one worst case ($0.05 for Sonnet) per request in flight | low to medium | New row L-29: record a reservation before the model call (an `ai_usage` row at the worst-case cost, corrected after), or serialise per user |
| F4 | Deleting an account cascades its `ai_usage` rows, and a new sign-up with the same email gets a new id and a fresh $15 | low; bounded by L-25a's daily ceiling | Noted on L-25b (sign-up limits) |

## 3. Rules for the rest of ADR-003 §4 (C-03)

Written into `expo/tests/supabase-schema.test.ts`, which reads every migration: RLS on every table; no grant to anon;
`(select auth.uid())`, never bare `auth.uid()` or `auth.role()`; no `security definer`; every function `security
invoker`, fixed search path, execute revoked from public and anon. Also, for the tables still to come:

- "PD of the same program reads" (profiles, cases_deid): put the membership lookup in a function in a schema the
  Data API does not expose, or a policy subquery on an indexed `program_id`; index every `program_id` and
  `institution_id` column used in a policy.
- Every synced table gets the `touch_updated_at` trigger and no client grant on `updated_at`.
- `fieldmap_health` ("insert by any device") needs a size check on each column and a rate limit, or a server-side
  insert through a function, so it cannot be used to fill the database.
- `vault` holds ciphertext only: a check on size and no text columns that could hold plaintext.
