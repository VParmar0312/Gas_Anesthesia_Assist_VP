# Supabase (backend, D-15)

Projects (owner's account, C-02): `gas-dev` (ref `ahcrfvhhxblbvpfqkjov`) and `gas-prod` (ref `jglsmskaeioeqpwlpmmf`).
Sessions deploy to `gas-dev` only; `gas-prod` changes only at the owner's word.

| Path | What it is |
|---|---|
| `functions/case-build/` | E-33c: de-identified plan in, Claude case build out (deploy with JWT verification off; the function checks its own token) |
| `functions/delete-account/` | C-08: deletes the signed-in resident's own account (App Store 5.1.1(v)); deploy with JWT verification off, like case-build (the function checks its own token) |
| `functions/_shared/deleteAccount.ts` | Its handler: POST only, the user id from the verified token only, never from the body (tested from `expo/tests/delete-account-server.test.ts`) |
| `functions/_shared/request.ts` | The function's input checks and request body (hand-written, tested from `expo/tests/case-build-server.test.ts`) |
| `functions/_shared/caseBuild.json`, `deidentify.ts`, `clinicalWords.ts` | Generated from `expo/` by `npm run gen:case-build`; never edit |

Secrets (dashboard, Edge Functions > Secrets; never in this repository): `ANTHROPIC_API_KEY` on each project, from
that project's Anthropic workspace; `GAS_EVAL_TOKEN` on `gas-dev` only, also saved as the cloud environment's network
secret for `ahcrfvhhxblbvpfqkjov.supabase.co` (header `x-gas-eval-token`).

## Database (run 97)

- `migrations/20261209190000_profiles_ai_usage.sql`: `profiles` and `ai_usage` with row-level security (C-03a, C-04a).
  Applied to gas-dev through the Supabase connector (`apply_migration`). gas-prod gets it only at the owner's word.
- `tests/policies_profiles_ai_usage.sql`: 12 policy checks as the `authenticated` and `anon` roles; the file rolls
  back. Run it whole (SQL editor or `execute_sql`); success prints "C-04a: 12 policy checks passed".
- `functions/_shared/meter.ts`: the D-21 monthly budget rule (C-22a), tested by `expo/tests/meter.test.ts`. Not yet
  called by `case-build`: that needs resident sign-in (C-06) so the function knows whose budget to charge.

## Request cap and body limit (C-14)

Per-function settings live in `supabase/config.toml` (C-20a): `verify_jwt = false` for case-build and delete-account,
because both check the token themselves. The `--no-verify-jwt` flag in the commands below says the same thing and
stays as a second guard.

`case-build` reads the request body through `functions/_shared/body.ts` (413 over 40,000 bytes before buffering; 400
"body not read" if the client aborts mid-body) and calls the seven-argument `ai_hold` from
`migrations/20261215100000_ai_hold_request_cap.sql` (60 calls per resident per UTC day by default, secret
`GAS_DAILY_REQUEST_CAP`). Deploy order on each project (gas-dev first; gas-prod only at the owner's word):

1. Apply `migrations/20261215100000_ai_hold_request_cap.sql`. It only adds the seven-argument `ai_hold`; the deployed
   function keeps using the six-argument one, so applying it first breaks nothing.
2. Only then redeploy: `supabase functions deploy case-build --project-ref ahcrfvhhxblbvpfqkjov --no-verify-jwt`. A
   `case-build` redeployed before step 1 cannot find the seven-argument `ai_hold`, so every AI call fails closed with
   503 until the migration is applied.
3. Optional: set the secret `GAS_DAILY_REQUEST_CAP` to change the cap from 60.

## Evaluation and the daily ceiling (C-31a)

The capped evaluation (`expo/scripts/eval-ai.ts`, header `x-gas-eval-token`, honoured only where
`GAS_ALLOW_EVAL_TOKEN` is exactly "true", gas-dev only) has no resident, so it has no monthly budget and no request
cap. From C-31a it still counts against the all-accounts daily dollar ceiling (`GAS_DAILY_CEILING_USD`, default $10):
`case-build` calls `ai_hold_eval` from `migrations/20261215140000_ai_hold_eval.sql`, which under the same lock as
`ai_hold` checks today's spend for everyone and writes an `ai_usage` row with `user_id` null and task
`case-build-eval` at the call's worst case; after the answer the row is corrected to the real cost, as a resident's
hold is. At the ceiling the evaluation gets 429 "daily AI limit reached" and the script stops. Before C-31a evaluation
calls wrote no row, so they neither counted toward the ceiling nor showed in later calls' day totals. `ai_hold` still
refuses a null user. `scripts/pg-migration-check.py` check 8 covers this on a local PostgreSQL 16.

Deploy order on each project that runs the evaluation (gas-dev; gas-prod never sets `GAS_ALLOW_EVAL_TOKEN`, but apply
the migration there too so the schemas stay the same):

1. Apply `migrations/20261215140000_ai_hold_eval.sql`. It only adds `ai_hold_eval` (service_role only); the deployed
   `case-build` does not call it yet, so applying it first breaks nothing.
2. Only then redeploy: `supabase functions deploy case-build --project-ref ahcrfvhhxblbvpfqkjov --no-verify-jwt`. A
   `case-build` redeployed before step 1 cannot find `ai_hold_eval`, so every evaluation call fails closed with 503
   "meter unavailable" (residents' calls are not affected).
3. Evaluation runs now spend from the same day budget as residents: on gas-dev a full evaluation run can use part of
   the day's $10 default, so set `GAS_DAILY_CEILING_USD` higher on gas-dev if needed.

## Account deletion (C-08)

What it does: the app's Account screen (signed in) has "Delete account". After the confirm step the app calls
`delete-account` with the resident's access token. The function checks the token (`identify`, as case-build does) and
calls the Auth admin delete for that token's user id. The resident's `profiles` row goes with the auth user through its
`on delete cascade` foreign key (`migrations/20261209190000_profiles_ai_usage.sql`). The resident's `ai_usage` rows
(time, task, model, tokens, cost) are kept with `user_id` set to null
(`migrations/20261215120000_ai_usage_kept_on_account_delete.sql`, `on delete set null`): they are what the
all-accounts daily dollar ceiling sums (`ai_day_spend_all` and the day sum in both `ai_hold` versions, which filter on
time only), so deleting an account cannot lower today's total. Before that migration they were deleted by cascade, so
sign up, spend, delete, repeat escaped the daily ceiling. No resident can read the kept rows (row-level security matches
`auth.uid() = user_id`). `scripts/pg-migration-check.py` check 7 covers this on a local PostgreSQL 16. Cases are on the
phone, not the server; the app erases them (and cancels Gas's scheduled reminders) only if the resident ticks the
separate erase choice. Nothing is logged.

Deploy steps for the owner (not done by any session; built and tested in code only):

0. Apply `migrations/20261215120000_ai_usage_kept_on_account_delete.sql` on gas-dev before the function is deployed
   (or at the latest before the first real deletion); without it a deletion still works but takes the usage rows with
   it.
1. gas-dev first: `supabase functions deploy delete-account --project-ref ahcrfvhhxblbvpfqkjov --no-verify-jwt`
   (or the dashboard, Edge Functions > Deploy, with "Verify JWT" off). JWT verification is off, as for case-build, because the
   function verifies the token itself.
2. Secrets: none of its own. It uses Supabase's default `SUPABASE_URL` and the project's secret key
   (`SUPABASE_SECRET_KEYS`, or the legacy `SUPABASE_SERVICE_ROLE_KEY`); both are set by Supabase on every project. It
   does not need `ANTHROPIC_API_KEY` or the evaluation secrets.
3. Check on gas-dev with a throwaway synthetic account: sign in on a dev build, tap Delete account, confirm; the user
   is gone from Authentication > Users, its `profiles` row is gone, and its `ai_usage` rows are still there with
   `user_id` null. A request without a token answers 401; a GET answers 405.
4. gas-prod gets it only with the 2.0 release, at the owner's word (same command with `--project-ref
   jglsmskaeioeqpwlpmmf`), before the 2.0 build with sign-in goes to App Review. Until it is deployed there, the app
   should get a 404 and show "Account deletion is not available on the server yet. Nothing on this phone was
   changed." (the 404 from an undeployed function was not checked against a live project).
