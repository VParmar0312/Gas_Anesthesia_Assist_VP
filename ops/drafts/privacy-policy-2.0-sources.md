# Privacy policy 2.0 draft: evidence for each claim (C-19)

Draft: `ops/drafts/privacy-policy-2.0.html`. Live v1.0.0 page, not changed: `docs/privacy-policy.html`.
Read from the code at commit 5e00c0e on 15 December 2026. Paths are repository-relative; `expo/` paths are the app,
`supabase/` the server. "Repo code" means what the repository says; what is deployed on gas-dev or gas-prod was not
checked (see "Deployed state" at the end).

## 1. Claim by claim

| § | Claim in the draft | Evidence |
|---|---|---|
| Summary | Cases, case log and notes stay on the phone | `expo/services/data.ts:37-48` (AsyncStorage stores, keys `gas:*` at :49-394); no network code in the app except Supabase and the calendar fetch (`grep -rn "fetch(" expo/app expo/features expo/services`: only `services/scheduleFeed.ts:16`) |
| Summary | Account optional | `expo/content/account.ts:1-5`; `expo/app/account.tsx:64,171` ("Optional. Everything on this phone works without it.") |
| Summary | Server keeps email and a record of each AI suggestion | `expo/services/account.ts:39-42` (`signInWithOtp` with the email); `supabase/migrations/20261209190000_profiles_ai_usage.sql:15-26` (`ai_usage`) |
| Summary | Identifiers removed on the phone first; only cleaned text goes to Anthropic | `expo/utils/deidentify.ts:1-5`; `expo/features/DeidReview.tsx:1-4`; `supabase/functions/_shared/request.ts:5-7,79-82,98-120` |
| Summary, §4 | No ads, no analytics, no tracking | `expo/package.json` dependencies: no analytics, ads, crash or attribution SDK (grep for analytics, sentry, amplitude, mixpanel, firebase, segment, posthog, bugsnag, crashlytics: 0 hits). `ops/audits/2026-12-11-privacy-inventory.md` "Not present" |
| §1 | Formerly AnesthAssist; for students, residents, attendings | `AGENTS.md` Part 1 "What it is"; `expo/app.json` `name` "Gas: Anesthesia Companion" |
| §1 | Free, no paid features, no advertising | `ops/DECISIONS.md` D-03 (free, no paywalls); no ad SDK in `expo/package.json` |
| §2 | Cases, case log (and its trash), plans, notes, checklists, templates, rotations, targets, schedule, filing status, settings are on the phone | `expo/services/data.ts:49` (`gas:cases`), `:60` (`gas:acgme-cases`), `:67` (`gas:acgme-trash`), `:74` (rotations), `:88` (targets), `:109` (acgme-filing), `:116` (app-lock), `:123` (filing-reminder), `:137-193` (templates, workspace, notes, checklists), `:247` (preferences), `:394` (`gas:schedule`) |
| §2 | None of it goes to Gas's server | The only server writes from the app are the profile upsert (`expo/services/account.ts:70-72`, id only) and the two function calls (`case-build`, `delete-account`); the case-build body is `clean`, `staff`, `candidates`, `model`, `effort` (`supabase/functions/_shared/request.ts:29-35`) |
| §2 | Stored in the App's own storage; Gas adds no encryption | `expo/services/data.ts:37` (AsyncStorage); in-app text `expo/app/(tabs)/today/about.tsx:237-239` ("AsyncStorage, which is not encrypted storage") |
| §2 | Included in iCloud or computer backups | `ops/LEDGER.md` row L-23 (P-07 finding: AsyncStorage stores included in backups; excluding needs native code). iOS behavior, not tested on a device here |
| §2 | Sign-in session and calendar links in the Keychain, this device only, no backup | `expo/services/supabase.ts:6-7,32` (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`); `expo/services/scheduleFeedCore.ts:6-9`; `expo/services/scheduleFeed.ts:2` |
| §2 | Reminders are local notifications showing only a count; no push | `expo/features/FilingReminder.tsx:2-7`; no `getExpoPushTokenAsync` or `getDevicePushTokenAsync` in `expo/app`, `expo/features`, `expo/services` (grep, 0 hits) |
| §2 | App lock on by default; Face ID or passcode through iOS; Gas gets only pass or fail | `expo/content/appLock.ts:16` (`DEFAULT_LOCK = { enabled: true, timeoutMinutes: 5 }`); `expo/features/AppLock.tsx:1-6` (expo-local-authentication); `expo/app.json` plugin `expo-local-authentication` with `faceIDPermission` |
| §3 | No account and AI off: nothing goes to Gas's server | AI needs consent and a session: `expo/services/caseBuild.ts:33-40` (`canSend` then `getSession`); sign-in is the only other server call (`expo/services/account.ts`) |
| §3 | Sign-in sends the email; the server emails a one-time code | `expo/services/account.ts:31-47` (`signInWithOtp`, `shouldCreateUser: true`), `:53-78` (`verifyOtp`) |
| §3 | Server keeps email, account ID, profile with ID, default role, created and changed times | `supabase/migrations/20261209190000_profiles_ai_usage.sql:6-12`; the app writes only `id` (`expo/services/account.ts:70-72`); `training_year` is never written by the app (grep `training_year` in `expo/` outside tests: 0 hits). Email in Supabase Auth's `auth.users` (Supabase platform) |
| §3 | AI off until allowed; only while signed in | `expo/content/aiConsent.ts:117-126` (`canSend`); `expo/services/caseBuild.ts:33-40` |
| §3 | Identifier types: names, dates, record numbers, contact details, places, ages over 89 | `expo/utils/deidentify.ts:17-18` (`NAME`, `ID`, `DATE`, `AGE>89`, `CONTACT`, `PLACE`) |
| §3 | You see what was removed, can hide more or restore, then accept | `expo/features/DeidReview.tsx:1-4` |
| §3 | Server checks again and refuses | `supabase/functions/_shared/request.ts:79-82` (422 "identifiers found; de-identify on the device first") |
| §3 | Sent: cleaned text, staff names from the resident's staff list, setup titles; never original text, email or account ID | `supabase/functions/_shared/request.ts:29-35,98-120`; `expo/content/ai/caseBuild.ts:10,160,232-236`; the Anthropic call is `client.messages.create(buildRequest(...))` (`supabase/functions/case-build/index.ts:233`), and `buildRequest` sets only model, max_tokens, system, messages, output_config (no `metadata`, no user id) |
| §3 | Server passes it to Anthropic's Claude API; suggestion returns to the phone | `supabase/functions/case-build/index.ts:1-4,21,58,233`; `expo/content/aiConsent.ts:31-32` |
| §3 | Anthropic processes it under its commercial terms | Not in the repository. See §2 of this file |
| §3 | Server keeps no copy and does not log the text | No text column in either table (`20261209190000_profiles_ai_usage.sql:6-26`); `supabase/functions/case-build/index.ts:19` ("Request and response bodies are never logged"); `grep -rn "console\." supabase/functions`: 0 hits (`ops/audits/2026-12-15-backend-security-review.md` §4) |
| §3 (comment) | Anthropic zero data retention | **Not used.** Commented out for the owner: GAS2-ZDR-1 is open (`ops/OWNER-REVIEW.md:113-116`), although D-57 (`ops/DECISIONS.md:70`) and `expo/content/aiConsent.ts:33-36,44` say it is confirmed |
| §3 | Usage record: time, task, model, tokens, cost, under the account; no plan text | `supabase/migrations/20261209190000_profiles_ai_usage.sql:15-26`; written by the server only (`:39`, `:53-55`); rows inserted by `ai_hold` (`20261215100000_ai_hold_request_cap.sql:59`) and settled with token counts (`supabase/functions/case-build/index.ts` `settle`) |
| §3 | Used for a daily and monthly spending limit | `ops/DECISIONS.md` D-21; `supabase/migrations/20261209190000_profiles_ai_usage.sql:57-71` (`ai_month_spend`); `20261210200000_ai_day_spend_all.sql`; `20261215100000_ai_hold_request_cap.sql` (60 calls a day per account) |
| §3 | Dictation uses the keyboard microphone; Gas records no audio and asks for no microphone access | No speech or audio module in `expo/package.json`; the Dictate control only switches the input mode (`expo/features/capture/CaptureSheet.tsx:336-346`); `expo/app.json` has no iOS `infoPlist` keys and blocks `android.permission.RECORD_AUDIO`. Consent text: "The audio is transcribed on this phone and never sent" (`expo/content/aiConsent.ts:62`) |
| §3 | ACGME site in a tab; Gas never sees the ACGME password; session in the tab's storage on the phone | `expo/features/filing/AcgmeTab.tsx:1-8,21,76-79` (`sharedCookiesEnabled`); `ops/DECISIONS.md` D-13, D-50 |
| §3 | Gas fills and submits when the resident taps Submit; ACGME holds what is filed | `ops/DECISIONS.md` D-13; `expo/features/filing/AcgmeTab.tsx:6-8` (injected fill scripts) |
| §3 | Calendar downloaded directly by the phone, not via Gas's server | `expo/services/scheduleFeedCore.ts:6-9`; `expo/services/scheduleFeed.ts:16` |
| §3 | Source links, feedback form and non-ACGME addresses open in the browser | `expo/components/ui/index.tsx:697`; `expo/features/Feedback.tsx:36`; `expo/features/filing/AcgmeTab.tsx:6,83` |
| §3 | Feedback form on GitHub, prefilled with version and screen, nothing from a case | `expo/content/feedback.ts:9-10,88-96`; `expo/features/Feedback.tsx:1-5` |
| §4 | No field for a patient's name or record number | `ops/DECISIONS.md` D-07; `AGENTS.md` Part 1 "No PHI" |
| §4 | No location, contacts, photos, camera, microphone, health data about the user | `expo/app.json`: no iOS `infoPlist` usage strings; Android blocks location, camera, record audio; no contacts, photos, HealthKit or location module in `expo/package.json` |
| §4 | No advertising ID or push token | No ad SDK; no push-token call (above) |
| §4 | No tracking; no selling or renting | No tracking SDK (above). "No selling" is an owner commitment, not something code can show |
| §5 | Supabase runs sign-in, database and the two functions | `expo/services/supabaseCore.ts:68-74`; `expo/eas.json:11-12`; `supabase/functions/case-build`, `supabase/functions/delete-account` |
| §5 | Supabase logs request details such as IP address; Gas does not use them | Not in the repository. See §2 |
| §5 | Anthropic receives the cleaned text only when AI is allowed | As §3 above |
| §5 | Only Supabase's client library talks to a server for Gas | `expo/package.json`: `@supabase/supabase-js` is the only network SDK; `react-native-webview` loads ACGME's own site |
| §6 | Phone data kept until deleted, erased or uninstalled | `expo/services/account.ts:153-170` (`erasePhoneData`) |
| §6 | Email, account ID, profile until account deletion | `20261209190000_profiles_ai_usage.sql:7` (`on delete cascade`); `supabase/functions/_shared/deleteAccount.ts:27-41` |
| §6 | Usage records kept with no link after deletion, for the daily limit; no text, no email | `supabase/migrations/20261215120000_ai_usage_kept_on_account_delete.sql:1-18` (`on delete set null`); `expo/content/account.ts:93-105` |
| §6 (comment) | No end date for unlinked usage records | `ops/audits/2026-12-15-backend-security-review.md` F3 (suggested row C-08c) |
| §6 | AI text not kept by Gas's server | As §3 above |
| §7 | Turn off AI in Preferences & data, Privacy & suggestions | `expo/app/(tabs)/today/about.tsx:83,229-234` (`<AiConsent />`); `expo/features/AiConsent.tsx:40-46` ("Stop sending", `withdraw`); `expo/content/aiConsent.ts:139-141` |
| §7 | Sign out removes the session from the phone | `expo/services/account.ts:80-88` (`signOut` scope local); `expo/app/account.tsx:82` |
| §7 | Delete account on the Account screen; deletes sign-in account, email and profile; cannot be undone | `expo/app/account.tsx:93-145`; `expo/services/account.ts:113-144`; `supabase/functions/_shared/deleteAccount.ts:27-41`; `expo/content/account.ts:101-105` |
| §7 | Optional erase of phone data, off by default; covers cases, log, checklists, notes, settings, calendar links, reminders | `expo/app/account.tsx:108,119-145`; `expo/services/account.ts:146-170`; `expo/content/account.ts:106-111` ("off by default", :93-100) |
| §7 | Disconnect a calendar link removes the link and its shifts | `expo/services/scheduleFeedCore.ts:322-323` (`disconnectFeed`); `expo/features/schedule/ConnectSchedule.tsx:108` |
| §7 | ACGME sign-out on ACGME's page | Erase does not clear the web view's cookies (`grep -rn cookie expo/`: no clearing code), so the draft points to ACGME's own sign-out |
| §7 | Uninstall removes everything on the phone; backups and exports unaffected | iOS app sandbox behavior. See §2 |
| §7 | Exports (CSV, JSON backup, summary) go only where shared | `expo/features/ExportCases.tsx:2-4`; `expo/services/export.ts` (`Share`); `expo/app/(tabs)/today/about.tsx` "Export case backup (JSON)" |
| §8 | HTTPS to the server | `expo/eas.json:11` (`https://…supabase.co`) |
| §8 | Each account reads only its own rows | `20261209190000_profiles_ai_usage.sql:29-55` (RLS, `revoke all … from anon, authenticated`, read-own policies) |
| §8 | Server checks sign-in on every request; deletes only the token's account | `supabase/functions/_shared/charge.ts:89-99` (`bearer`, `identify`); `supabase/functions/case-build/index.ts` (identify before reading the body); `supabase/functions/_shared/deleteAccount.ts:6-7,33` |
| §8 | Keychain this phone only; app lock guards case log and ACGME tab | As §2 above; `expo/features/AppLock.tsx:1-6` |
| §9 | Not for PHI; identifier check can miss | v1 text (`docs/privacy-policy.html` §5); `ops/THREAT-MODEL.md` T1 (residual risk); `expo/utils/deidentify.ts:7-9` (names without a cue are not covered) |
| §10 | Not a substitute for judgment (v1 text, kept); AI fills case-log fields only | `docs/privacy-policy.html` §6; `expo/content/aiConsent.ts:52` ("Claude fills the case-log fields…") |
| §11 | For students, residents, clinicians; not for under 17 | Audience: `AGENTS.md` Part 1. Age 17: v1 text (`docs/privacy-policy.html` §7). See §2 |
| §12 | Changes update the date | v1 text, unchanged (`docs/privacy-policy.html` §8) |
| §13 | Contact through the GitHub repository link | Copied unchanged from `docs/privacy-policy.html` §9. See §2 |

## 2. Claims the repository cannot support

1. **Anthropic's handling "under its commercial terms".** The organization's agreement with Anthropic is not in the
   repository. The zero-data-retention sentence is left as an HTML comment (GAS2-ZDR-1 open; D-57 and the in-app consent
   text say confirmed; the two disagree, review F2, row C-24a). D-67 (15 Dec 2026): Anthropic support confirmed zero
   data retention to the owner by phone; the consent keeps its sentence and written confirmation is requested. The
   policy's sentence goes in when that written confirmation is recorded in D-67.
2. **Supabase records IP addresses and request details in its service logs.** Platform behavior; not in the repo, log
   retention for the plan not checked. Kept because leaving it out would understate what is recorded.
3. **The server emails the code.** Supabase Auth sends it; which mail provider (Supabase's default or custom SMTP) is
   set on gas-prod is not in the repo. Run 144 (16 Dec 2026), read through the management API: gas-dev has no custom
   SMTP sender saved, so Supabase's default sender is used there; once the owner saves one (GAS2-SMTP-1), it is the
   support Gmail address (D-69). gas-prod not read (do not touch).
4. **No microphone access.** True for `expo/app.json` and the JS code; what native modules add at prebuild (for
   example `expo-notifications`) was not checked (no prebuild here; review §1 row 5). That iOS keyboard dictation
   converts speech before Gas sees it is iOS behavior. Run 144: a prebuild of the iOS project (scratch copy) shows no
   microphone, camera, location, contacts or photos usage string; the only prompts are Face ID and, in development builds
   only, local network (L-07a removes it from store builds).
5. **Backups include Gas's data, and the per-app iCloud backup switch excludes it.** iOS behavior recorded in L-23; not
   tested on a device.
6. **Uninstalling removes everything, including the ACGME tab's sign-in.** iOS sandbox behavior; not tested.
7. **Not directed at under 17.** Reused from v1; the App Store age rating lives in App Store Connect, not here.
8. **The contact link works.** Resolved: the draft's §13 now gives the support address apeironresearch01@gmail.com
   (D-69, owner, 15 Dec 2026). No postal address is given.
9. **"Gas does not sell or rent any data" and "Gas does not use those logs".** Owner commitments; code can only show
   the absence of such code.

## 3. Deployed state (must match before the page goes live)

**Run 144 (16 Dec 2026), read through the Supabase management API on gas-dev:** every repository migration is applied
(10 files; `purge_delinked_usage` with its security-invoker fix applied as two steps), `delete-account` v1 and
`case-build` v11 are active, and the app offers account deletion (`expo/content/account.ts:101-115`). So the items below
hold on gas-dev; gas-prod still has none of them (GAS2-PROD-2, L-27), and the page is not true for production users until
it does. The list below is the state on 15 December 2026, kept as written.

The draft describes the repository. On 15 December 2026 the following are not deployed (owner items), and the page is
not true for users until they are:

- `delete-account` function and migration `20261215120000_ai_usage_kept_on_account_delete.sql`: GAS2-C08-1. Until then
  the app says deletion is not available (`expo/content/account.ts:132-133`), and on the server usage rows still go by
  cascade.
- Request cap migration and case-build redeploy: GAS2-C14-1.
- The production build profile points at gas-dev: L-27.

## 4. Related findings (both fixed in C-19a, 15 Dec 2026)

- The in-app privacy text (`expo/app/(tabs)/today/about.tsx:244-249`) says that without an account "nothing leaves this
  phone except the source links you open". The calendar link fetch and the ACGME tab also leave the phone. Suggested
  row: align that paragraph with this draft's §3.
- The privacy inventory (`ops/audits/2026-12-11-privacy-inventory.md:21-22`) still says usage rows go by cascade and that
  zero data retention is confirmed (review F9, F2).
