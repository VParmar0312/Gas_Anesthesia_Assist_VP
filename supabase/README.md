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

## Account deletion (C-08)

What it does: the app's Account screen (signed in) has "Delete account". After the confirm step the app calls
`delete-account` with the resident's access token. The function checks the token (`identify`, as case-build does) and
calls the Auth admin delete for that token's user id. The resident's `profiles` row and `ai_usage` rows go with the auth
user through their `on delete cascade` foreign keys (`migrations/20261209190000_profiles_ai_usage.sql`); no migration
is needed. Cases are on the phone, not the server; the app erases them only if the resident ticks the separate erase
choice. Nothing is logged.

Deploy steps for the owner (not done by any session; built and tested in code only):

1. gas-dev first: `supabase functions deploy delete-account --project-ref ahcrfvhhxblbvpfqkjov --no-verify-jwt`
   (or the dashboard, Edge Functions > Deploy, with "Verify JWT" off). JWT verification is off, as for case-build, because the
   function verifies the token itself.
2. Secrets: none of its own. It uses Supabase's default `SUPABASE_URL` and the project's secret key
   (`SUPABASE_SECRET_KEYS`, or the legacy `SUPABASE_SERVICE_ROLE_KEY`); both are set by Supabase on every project. It
   does not need `ANTHROPIC_API_KEY` or the evaluation secrets.
3. Check on gas-dev with a throwaway synthetic account: sign in on a dev build, tap Delete account, confirm; the user
   is gone from Authentication > Users and its `profiles` and `ai_usage` rows are gone. A request without a token
   answers 401; a GET answers 405.
4. gas-prod gets it only with the 2.0 release, at the owner's word (same command with `--project-ref
   jglsmskaeioeqpwlpmmf`), before the 2.0 build with sign-in goes to App Review. Until it is deployed there, the app
   should get a 404 and show "Account deletion is not available on the server yet. Nothing on this phone was
   changed." (the 404 from an undeployed function was not checked against a live project).
