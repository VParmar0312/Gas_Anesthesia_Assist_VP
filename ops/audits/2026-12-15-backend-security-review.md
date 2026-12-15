# Backend security review (C-20), 15 December 2026

**Scope:** the parts of row C-20 that need no deploy and no owner. Read at HEAD 4ec91f1: `supabase/` (7 migrations, the
`case-build` and `delete-account` functions, `_shared/`), `expo/eas.json`, `expo/services/supabaseCore.ts`,
`expo/content/aiConsent.ts`, `docs/privacy-policy.html`, `ops/THREAT-MODEL.md`, `ops/audits/2026-12-11-supabase-review.md`
and `ops/audits/2026-12-11-privacy-inventory.md`. Checklist: `studio-hq/standards/PRIVACY-SECURITY.md` §7.

**Not touched:** gas-dev, gas-prod, Anthropic, apps.acgme.org. Nothing was deployed. What the live projects hold
(function versions, Auth settings, secrets, exposed schemas, advisors) was not checked; those lines say "needs deploy"
or "needs owner".

**Run here:**

- `python3 scripts/pg-migration-check.py`: all 7 migrations on a throwaway local PostgreSQL 16, 29 checks `ok`, "all
  checks passed" (exit 0).
- `npx tsx --test` on the 8 backend suites (supabase-schema, delete-account-server, account-delete, body-limit,
  eval-token, charge, request-cap, case-build-server): 54 tests, 54 pass.
- `npm audit --json` in `expo/` (npm 10.9.9, Node 22.23.5).
- A pattern scan of `git log --all -p` (1,361 commits).

## 1. PRIVACY-SECURITY §7, item by item

| §7 item | Status | Evidence |
|---|---|---|
| No PHI path exists (inputs, storage, logs, analytics, prompts) | **Met for the backend** (read from the code). Residual risk T1 stays open | Storage: neither table has a free-text column. `profiles` holds id, role, training_year and timestamps; `ai_usage` holds task (≤ 40 chars), model (≤ 60), token counts and cost (`20261209190000_profiles_ai_usage.sql:6-26`). Inputs: case-build reads at most 40,000 bytes (`_shared/body.ts:14`, `case-build/index.ts:165-168`), then rechecks every text for identifiers and refuses with 422 rather than cleaning (`_shared/request.ts:79-82`). delete-account never reads the body (`_shared/deleteAccount.ts:26-41`). Logs: there is no `console.*` anywhere in `supabase/functions/` (grep, 0 hits), and both function headers say nothing is logged. Analytics: none in `expo/package.json` (privacy inventory). Prompts: only the de-identified plan, staff names and setup titles reach the model, inside a `<plan>` block (`request.ts:98-120`). Residual: what the de-identifier misses (THREAT-MODEL T1, §3) |
| Privacy note matches what the code stores and for how long | **Not met** | `docs/privacy-policy.html:105` is "Last updated: February 25, 2026", and `:127` says the data "never leaves your device". The code sends an email address, the account id, `ai_usage` rows and de-identified plan text. Since `20261215120000_ai_usage_kept_on_account_delete.sql` the usage rows outlive the account with no end date (F3). The privacy inventory still says "Until deletion (cascade)" (`2026-12-11-privacy-inventory.md:21`). Row C-19 (todo) |
| Deletion and withdrawal tested end to end | **Code tested; end to end needs deploy and owner** | Server: `_shared/deleteAccount.ts:27-41` (POST only, user id from the verified token only), `delete-account/index.ts:52-57`; `tests/delete-account-server.test.ts`, `tests/account-delete.test.ts` pass. Database: pg-migration-check 7 to 7e (the profile goes, usage rows stay with a null user_id, the day ceiling still counts them, residents read 0 of them). AI consent withdrawal: `content/aiConsent.ts:139` `withdraw`; `tests/ai-consent.test.ts:45`. Not done: deploy to gas-dev and a device run with a synthetic account (GAS2-C08-1) |
| No secrets in the repo, none in the client bundle | **Met** (repo history and source). Built bundle not inspected | §2 below: 0 secret-shaped strings in 1,361 commits, and no `.env*`, `.pem`, `.p8`, `.p12` or `.key` file ever committed. Client: only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`services/supabaseCore.ts:68-74`, `eas.json:11-12`). No server key name appears in app code; `service_role` appears only in two tests. The secret key is read on the server only (`case-build/index.ts:69`, `delete-account/index.ts:35`). The standard's grep (`sk_|secret|token|password` on +/- lines) gives 2,236 lines, too broad to read one by one; the targeted patterns in §2 replace it. `expo/dist` was not built or scanned |
| Dependencies audited; unused permissions removed | **Met (audit); permissions partly checked** | §3 below: 9 moderate, 0 high, 0 critical, the same as `ops/HANDOFF.md` §3. Permissions: `app.json` declares no iOS `infoPlist` keys and blocks Android location, camera and microphone. The only permission plugin is `expo-local-authentication`, which the app lock (B-14) uses. What the native prebuild adds from other modules, such as `expo-notifications`, was not checked (no prebuild here) |
| LLM features: golden set, measured accuracy, refusal tests, retention setting recorded | **Met except retention: needs owner** | Golden sets and measured accuracy: E-03/E-03b (de-identification recall 252/252), plan-golden, E-11 refusal and injection (`tests/plan-injection.test.ts`; injected markers 0/8). Retention: `content/aiConsent.ts:33-35,44` tells residents that Anthropic keeps no copy (zero data retention, "confirmed … 9 Dec 2026"). `ops/OWNER-REVIEW.md:113` (GAS2-ZDR-1) says that confirmation is still waiting, and C-24 is in progress. The two disagree (F2) |

## 2. Secrets in git history

`git log --all -p` over 1,361 commits, scanning added and removed lines only. Values are not reproduced here.

| Pattern | Hits |
|---|---|
| `sk-ant-` (Anthropic key) | 0 |
| `sb_secret_` | 0 |
| JWT (`eyJ….eyJ….…`), any role including `service_role` | 0 |
| `SUPABASE_SERVICE_ROLE_KEY=` with a value | 0 (the name appears only as `Deno.env.get(...)`) |
| `BEGIN … PRIVATE KEY` | 0 |
| AWS `AKIA` / `ASIA` | 0 |
| `sk_live_` / `sk_test_`, GitHub `gh?_`, Google `AIza` | 0 |
| `.env*`, `.pem`, `.p8`, `.p12`, `.key`, credentials files ever added | 0 (`.gitignore` covers `*.p8`, `*.p12`, `*.key`, `*.jks`) |
| `password/secret/token/api_key = "<12+ chars>"` | 17 lines, 5 distinct values, all synthetic test fakes, in `expo/tests/account-delete.test.ts`, `account.test.ts`, `case-build-call.test.ts`, `eval-token.test.ts` and `schedule-feed.test.ts` |
| `sb_publishable_` (public by design, not a leak) | 3 lines, all in `expo/eas.json` (commits 18f568f onward; gas-dev's key; L-27 moves production to gas-prod) |

## 3. npm audit (`expo/`)

9 moderate, 0 low, 0 high, 0 critical. The same as `ops/HANDOFF.md` §3 ("9 moderate … 0 high, 0 critical", npm 11.19.1 /
Node 24.22.3). The count was measured here with npm 10.9.9 / Node 22.23.5.

| Package | Path | Advisory | Fix offered |
|---|---|---|---|
| css-what (via css-select, react-native-svg, lucide-react-native) | `node_modules/css-what` | Selector parsing and stack-depth issues (3) | none |
| minimatch (via @expo/fingerprint, expo) | `node_modules/@expo/fingerprint/node_modules/minimatch` | ReDoS via globparts; `escape()` mismatch | "expo@52.0.49" (a downgrade by 6 majors: not usable) |
| uuid (via @expo/ngrok) | `node_modules/uuid` | Missing buffer bounds check in v3/v5/v6 when `buf` is given | none |

All of them are in build or dev tooling, or in SVG parsing of the app's own assets. None takes network input on the
server. Tracked by B-06a.

## 4. Extra checks

| Check | Result | Evidence |
|---|---|---|
| CORS on the Edge Functions | No `Access-Control-*` headers and no OPTIONS handler. A preflight gets 405 | `case-build/index.ts:40-44,143`, `delete-account/index.ts:18-22,53`. Browsers on other origins cannot call the functions. The native app (fetch, no CORS) is not affected. The web export cannot use AI or deletion against a live project (F7) |
| Functions log request bodies | No. There is no `console.*` in `supabase/functions/` | `grep -rn "console\." supabase/functions`: 0. Errors return codes only (`case-build/index.ts:86,93,108,138`) |
| SECURITY DEFINER functions with a fixed search_path | There are none. All 5 functions (`ai_month_spend`, `ai_day_spend_all`, `touch_updated_at` and both `ai_hold` overloads) are `security invoker` with `set search_path = ''` | `20261209190000:62-63`, `20261210200000:8-9`, `20261211100100:6-7`, `20261211120000:17-18`, `20261215100000:22-23`; `tests/supabase-schema.test.ts` enforces it |
| RLS on every public table, grants revoked from anon | Yes, for both tables | `20261209190000:29-33` (RLS on; `revoke all … from anon, authenticated`). Execute is revoked from `public` and `anon` on every function (`:70`, `20261210200000:15`, `20261211100100:14`, `20261211120000:50`, `20261215100000:65`). pg-migration-check 3 and 6e: anon and authenticated are refused |
| delete-account and case-build verify the JWT themselves (deployed with verification off) | Yes | case-build calls `identify` before reading the body (`case-build/index.ts:155-161`); delete-account calls it through `deleteAccount` (`_shared/deleteAccount.ts:33`). `identify` (`_shared/charge.ts:82-98`) needs `Bearer <token>` and calls `admin.auth.getUser(jwt)` (`case-build/index.ts:74-78`, `delete-account/index.ts:40-44`). A missing or bad token, or a verify that throws, gives 401. The evaluation header counts only when `GAS_ALLOW_EVAL_TOKEN === "true"` and `GAS_EVAL_TOKEN` is set, compared in constant time; a wrong token gives 401 (`_shared/request.ts:123-149`). "Verification off" depends on the deploy flag: there is no `supabase/config.toml` (F5) |
| Run-139 additions | Present and tested | Request cap: `20261215100000` (pg check 6 to 6e). Usage kept on deletion: `20261215120000` (pg check 7 to 7e). delete-account: §1 row 3. Body limit: `_shared/body.ts` (`tests/body-limit.test.ts`). Eval switch: `callerKind` (`tests/eval-token.test.ts`). None is deployed (GAS2-C14-1, GAS2-C08-1, GAS2-C31-1) |

## 5. Findings

1. **F1, high (release blocker): the privacy policy contradicts the code.** `docs/privacy-policy.html:105,127` is the
   v1 text ("never leaves your device"). Gas 2.0 sends an email address, the account id, usage records and
   de-identified plan text. Existing row **C-19**; no new row needed. It must ship before the 2.0 build goes to App
   Review.
2. **F2, medium: the zero-data-retention claim is shipped while the owner item is open.** `expo/content/aiConsent.ts:33-35,44`
   says Anthropic keeps no copy (confirmed 9 Dec 2026, D-57), but `ops/OWNER-REVIEW.md:113` (GAS2-ZDR-1) and C-24 say
   the confirmation is still waiting. Suggested row: **C-24a Reconcile the zero-data-retention claim:** record the
   confirmation date and reference in D-56, or soften the consent text and bump its version.
3. **F3, medium: usage rows kept after account deletion have no end date.** `20261215120000` keeps `ai_usage` rows with
   `user_id` null for good. Only today's rows count toward the all-accounts day ceiling, and the month sums are per
   account, so a de-linked row serves nothing after its UTC day ends. Suggested row: **C-08c Purge de-linked usage
   rows after their UTC day:** a scheduled delete of `user_id is null and created_at < today`, or state the retention
   in C-19. Needs a deploy (pg_cron or a scheduled function).
4. **F4, low: the six-argument `ai_hold` is still in place.** It has no request cap (`20261211120000:6-51`). Only
   service_role can run it, and the deployed case-build (v7) still uses it. Suggested row: **C-14a Drop the
   six-argument ai_hold after case-build is redeployed on each project:** one migration, after GAS2-C14-1 (README
   already says "a later migration drops it").
5. **F5, low: function settings depend on a deploy flag.** There is no `supabase/config.toml`, so `verify_jwt = false`
   for case-build and delete-account rests on `--no-verify-jwt` at each deploy (README). Both functions verify the token
   themselves either way; a deploy without the flag breaks only the evaluation path. Suggested row: **C-20a Pin
   per-function settings in supabase/config.toml:** `[functions.case-build] verify_jwt = false`, and the same for
   delete-account.
6. **F6, low: deletion needs no recent sign-in.** Any valid access token deletes the account
   (`_shared/deleteAccount.ts:33-36`). Mitigations: the confirm step in `app/account.tsx`, the app lock (B-14), and
   the token's short life (Supabase default 1 hour; the project setting was not checked). Suggested row (2.x):
   **C-08d Ask for a fresh email code before deleting an account.**
7. **F7, info: no CORS.** Browsers cannot call either function (preflight 405), so the web preview cannot use AI
   suggestions or account deletion against a live project. Native is unaffected. As a security default this is the safe
   direction. Row only if web AI is wanted: **C-20b Allow-list the web origin in CORS for case-build and
   delete-account.**
8. **F8, info: the evaluation path is unmetered and skips the day ceiling.** This holds on gas-dev only, when both
   secrets are set (`case-build/index.ts:148-161,183`). Existing row **C-31a** (2.x).
9. **F9, low (docs): stale "cascade" wording.** The privacy inventory (`2026-12-11-privacy-inventory.md:21`) and
   ledger row C-08's "After" text still say usage rows go by cascade on deletion. Since C-08b they are kept with no
   account link. Fold into **C-19** (privacy inventory) and the next ledger edit to C-08.
10. **F10, info: one global advisory lock serialises every hold across all residents**
    (`hashtext('gas.ai_hold')`, `20261215100000:35`). It is held for milliseconds and is fine at current scale. No row.
11. **Needs owner or deploy (existing rows, no new row):**
    - Auth sign-up and email-code rate limits: L-25b.
    - gas-dev deploys of the cap, the usage-kept migration, delete-account and the eval switch: GAS2-C14-1,
      GAS2-C08-1, GAS2-C31-1.
    - The production build profile still points at gas-dev: L-27.
    - Live-project checks (Supabase security advisors on the new migrations, exposed schemas, JWT expiry) were not
      run.

**C-20 status after this review:** the code-only parts are done. Items 2, 3 and 6 of §7 stay open: C-19,
GAS2-C08-1 and GAS2-ZDR-1.
