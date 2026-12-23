# Security and privacy release checklist, Gas 2.0 (ledger row L-07)

**Standard:** `ops/standards/PRIVACY-SECURITY.md` §7 (ops/standards/PRIVACY-SECURITY.md).
**Checked:** 16 December 2026 at commit 6f86040, Node 22.23.5, npm 10.9.9. **Checked again:** 23 December 2026 at
commit cc94f33c, by reading the code and with the checks that need no network and no installed packages. A result that
was not measured again on 23 December says so. **Builds on:** the offline walk in
`ops/audits/2026-12-15-backend-security-review.md` (C-20, at 4ec91f1).

**Status words:** **pass** = met, with the evidence named; **open** = a session can still do the remaining step;
**owner** = only the owner can do the remaining step (a dashboard, a device, a mailbox, a publish).
**Not touched:** gas-dev, gas-prod, Anthropic and apps.acgme.org. Nothing was deployed or called.

Test files are in `expo/tests/`. `_shared/` is `supabase/functions/_shared/`. `about.tsx` is
`expo/app/(tabs)/today/about.tsx`.

## Checks run on 23 December 2026 (cc94f33c)

| Check | Result |
|---|---|
| Secret patterns in tracked files: `sk-ant-`, `sb_secret_`, JWT, private-key headers, AWS, Stripe, GitHub, Google, Slack, OpenAI, a value after the Supabase, Anthropic or Expo key names, and a quoted value of 12 or more characters after password, secret, token or API key | 1,747 tracked files; 1,309 text files read, 438 images not read. 14 hits, 0 secrets: pattern names in tests, papers and a scanner (`build-config.test.ts:68`, `ops/audits/2026-12-15-backend-security-review.md:38,39,44`, `ops/guides/CLAUDE-INTEGRATION.md:61`, `scripts/pickup.py:27`, this file) and two made-up values (`eval-token.test.ts:30`, `schedule-feed.test.ts:30`) |
| Same patterns over the history since 257700f (`git log -p`, added and removed lines, and commit messages) | 337 commits without merges, 118,851 lines: 0 hits |
| Key files (`.env*`, `.pem`, `.p8`, `.p12`, `.key`, `.jks`, credentials, provisioning profiles) | 0 tracked; 0 ever added in this full clone (1,895 commits on all refs when counted) |
| Identifier patterns in tracked files: social security number, phone, birth date, record number, email | 0 real patient identifiers seen. Social security numbers 0. Outside tests: the public MH hotline (`expo/app/appstore/crisis/index.tsx:97`, `expo/content/appstore/crisisProtocols.v1.ts:13`, `drugs.v1.ts:629`), made-up examples (`expo/content/acgme/board.ts:539`, `ops/TESTFLIGHT-REVIEW.md:416`, `ops/LEDGER.md:443,773`), contact addresses and address examples. In tests: synthetic fixtures (`deid-golden.json` says so in its header). A name has no pattern, so names were not searched for |
| Same patterns over the history since 257700f | Hits only in tests, fixtures, 6 lines of `ops/LEDGER.md` and `scripts/test_testflight.py` (example.invalid); commit messages hold only the `noreply@anthropic.com` trailer |
| `console.*` in `supabase/functions` | 0 |
| `console.*` in `expo/{app,features,components,services,utils,content}` | 1: `expo/features/SafetyNet.tsx:64`, inside `if (__DEV__)`, so not in a store build |
| Permissions in `expo/app.json` and `expo/app.config.ts` | See "Permissions" below |
| Stores in `allStores` against backup, Erase and raw export | See "Stores" below |

**Last run on record, not run again** (no PostgreSQL, packages or network in this check):

| Check | Result |
|---|---|
| `python3 scripts/pg-migration-check.py` (16 Dec, 6f86040) | exit 0, "all checks passed"; 10 migrations applied on a throwaway PostgreSQL; 45 `ok` lines. The 10 migrations have not changed since |
| `npm audit` (Mac, UltraCode session 1, `ops/HANDOFF.md:655`) | 9 moderate, 7 with `--omit=dev`; 0 high, 0 critical. Was 10 and 8 on 16 Dec, before L-07b (commit 4a56af6). Advisories published since are not known |
| `npx expo export --platform ios`, then the secret patterns over the Hermes bundle (16 Dec, 6f86040) | 0 keys. One `sb_secret_` string: the prefix literal in `@supabase/supabase-js`, not a key. 460 commits have landed since |
| `npx expo prebuild --platform ios` in a scratch copy (run 144, ledger L-07a) | Store build: 0 local-network keys (was 2), 0 `aps-environment` (was 1), Face ID text kept, bundle ID unchanged |

## §7 items

| # | §7 item | Status | Evidence (cc94f33c) | Remaining step, and who |
|---|---|---|---|---|
| 1 | No PHI path exists (inputs, storage, logs, analytics, prompts), checked by reading the code | **pass**, with the residual risk named | **Server storage:** Supabase Auth holds the email address and account id. Neither of Gas's two tables has a free-text column: `profiles` holds id, role, training_year, timestamps; `ai_usage` holds task (≤ 40 chars), model (≤ 60), token counts, cost (`supabase/migrations/20261209190000_profiles_ai_usage.sql:6-26`). **Phone storage:** no screen has a patient-identifier field (D-07); each case is one record, `gas:case:v1:NNNNNN` (S-347; `ops/THREAT-MODEL.md` T18). A half-typed note is kept for the day as a cleaned copy nobody has reviewed (S-346; `expo/services/captureNote.ts:1-8,43-54`; T22; `capture-note-s5-1.test.ts`). **Inputs:** in Start a case and Paste a plan, a case with something removed is not made until the resident taps "Looks right" (`expo/features/capture/CaptureSheet.tsx:441-449,641-646`). A case's plan form has no such stop: Save cleans the notes, keeps them, sends them if AI suggestions are allowed, and then says what was removed (`expo/app/case-plan.tsx:301-333`); the server reads at most 40,000 bytes (`_shared/body.ts:14`) and refuses text in which it still finds an identifier, 422 (`_shared/request.ts:149-152`); delete-account never reads the body (`_shared/deleteAccount.ts:6,26-27`). **Logs:** `console.*` counts above; `case-build-server.test.ts:230`. **Analytics:** none in `expo/package.json` dependencies. **Prompts:** only the cleaned text, staff names that the text itself mentions, and the titles of Gas's own case setups are sent (`expo/content/ai/caseBuildCall.ts:59-81,91-95`). A request that could not be sent waits in the case on the phone as cleaned text and is tried again when Gas opens, at most 5 tries or 7 days (`expo/content/caseWorkspace.ts:1662-1664,1687-1738`; `expo/services/caseBuild.ts:71-98`). **Notifications:** local only, counts not case details (`expo/content/shiftReminder.ts:46-51`, `expo/content/acgme/filingReminder.ts:39-41`; `shift-reminder-s099.test.ts:101`). **De-identifier:** 252 of 252 on the golden set, 0 false positives; S-498: 153 dates, record numbers and ages removed, 248 ordinary plans whole (`deid-golden.test.ts`, `identifiers-s498.test.ts`; last run in the gate, not here) | None by the code read. Residual risk: what the de-identifier misses (T1, T22). S-460 is open: part of a name stays on about 15% of 4,000 invented lines, nearly all lower or mixed case, and on 901 of 3,200 lines (28%) of a later held-out set. The server uses the same rules, so it misses them too. The running server copy is also older (GAS2-S6-5, C-20 below) |
| 2 | Privacy note matches what the code stores and for how long | **owner** | In-app text: `about.tsx:498-514`; `about-privacy.test.ts`. The 2.0 policy is written with a claim-to-code map: `ops/drafts/privacy-policy-2.0.html`, `ops/drafts/privacy-policy-2.0-sources.md`, including the de-linked usage-row purge (C-08c; `20261216100000_purge_delinked_usage.sql:18,33`). **Not met live:** `docs/privacy-policy.html:105` is "Last updated: February 25, 2026" and `docs/privacy-policy.html:127` says data "never leaves your device"; 2.0 sends an email address, an account id, usage rows and de-identified plan text (C-20 review F1, release blocker) | Owner: at the 2.0 release, copy `ops/drafts/privacy-policy-2.0.html` over `docs/privacy-policy.html`, set the date and settle its OWNER comments (C-19, L-23). Check the App Store privacy label against `ops/drafts/app-privacy-label-2.0.md` (GAS2-37). The consent card says the text goes "as you accepted it on the review screen" (`expo/content/aiConsent.ts:55`); the plan form has none (row 1), so the card or the form has to change. If written zero-data-retention confirmation does not arrive (D-67), change the ZDR sentence in the draft and in `expo/content/aiConsent.ts:37-39,48` together |
| 3 | Deletion and withdrawal tested end to end | **owner** | **Code:** `_shared/deleteAccount.ts:27-41` (POST only, user from the verified token only); `expo/app/account.tsx:91-163` Delete account with confirm step and the choice to erase the phone; `expo/content/account.ts:101-118`. Tests: `delete-account-server.test.ts` (6), `account-delete.test.ts` (12). **Database:** pg-migration-check checks 7-7e and 10-10c, `ok` on 16 Dec. **Deployed:** gas-dev delete-account v1, smoke test GET 405, POST without or with a bad token 401 (`ops/HANDOFF.md`, run 139 fifth part). **AI withdrawal:** `aiConsent.ts:163` `withdraw`; `expo/features/AiConsent.tsx:49-55` "Stop sending"; `ai-consent.test.ts` | Owner: the device run with a throwaway synthetic account on gas-dev (`ops/TESTFLIGHT-REVIEW.md` item 334), then the same on gas-prod after GAS2-PROD-2. Then close C-08. AI withdrawal on a device: item 392 |
| 4a | No secrets in the repo (`git log -p \| grep -iE 'sk_\|secret\|token\|password'` reviewed) | **pass** | Targeted patterns: 0 secrets in tracked files and in the history since 257700f (above); 0 over all 1,361 commits in the C-20 review §2. The standard's broad grep was not read line by line (C-20 review: 2,236 lines); the targeted patterns replace it. `sb_publishable_` keys in `expo/eas.json` are public by design; `build-config.test.ts:68` asserts eas.json holds no `sb_secret_` or `service_role` | None now. A session: repeat the scan at the release commit |
| 4b | No secrets in the client bundle | **open** | The code reads only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`expo/services/supabaseCore.ts:83-94`); server keys are read only in the functions (`case-build/index.ts:62-75`, `delete-account/index.ts:34-35`). The export scan (0 keys) is from 6f86040, 460 commits ago | A session with packages: export iOS at the release commit and scan it again. Then the production `.ipa` at submission, the same scan (EAS could add env vars that are not in `eas.json`) |
| 5a | Dependencies audited | **pass** | 9 moderate, 7 in production, 0 high, 0 critical (above). C-20 review §3: the css-what, minimatch and uuid advisories sit in build tooling or SVG parsing of the app's own assets. The semver advisory is cleared (L-07b) | A session with network: `npm audit` at the release commit. Owner: the TestFlight build that L-07b waits for (native patch bumps) |
| 5b | Unused permissions removed | **open** | Built: L-07a, commit 7a7bbda; `expo/app.config.ts:23-58` drops the local-network keys from store builds and the push entitlement from every build; `release-trim.test.ts:13,25`; measured by prebuild (above) | A session: read Info.plist, entitlements and the privacy manifest (`PrivacyInfo.xcprivacy`) in the EAS `.ipa`; `expo/app.json` sets no manifest and this check did not read one. Owner: item 382 on a phone (no Local Network prompt, a reminder still arrives) |
| 6a | LLM features: golden set, measured accuracy, refusal tests | **open** | De-identification: row 1. Case builder: golden 51 of 52, held-out 24 of 24 (Haiku 5.5 low, 9 Dec), injected markers 0 of 8 (11 Dec; `plan-injection.test.ts`; ledger E-11, E-31). **These ran on an older prompt:** the last live run in `ops/evals/ai-spend.md:19` is 11 Dec 2026, and the prompt and the schema in `_shared/caseBuild.json` changed after it (version case-build-2026-12-16a; last prompt change 57ef28a9, 16 Dec). The offline sets still guard the rules (`plan-golden.test.ts`) | A session with live access, on the owner's yes to the spend: `eval:ai` on the golden, held-out and injection sets with the shipped version. The full earlier runs cost under $0.10 in all |
| 6b | LLM features: retention setting recorded | **owner** | D-67: Anthropic confirmed zero data retention by phone, 14 Dec 2026; `aiConsent.ts:36-39` carries it (`verifiedOn` 2026-12-09, from D-57). Gas's server keeps no text (`aiConsent.ts:47-48`; no text column, row 1) | Owner: record the written confirmation in `ops/DECISIONS.md` (D-67 says it will be added when it arrives) |

**Counts:** 9 rows (six §7 items, three split in two): **pass 3** (1, 4a, 5a), **open 3** (4b, 5b, 6a),
**owner 3** (2, 3, 6b). On 16 December: pass 5, open 1, owner 3. 4b and 6a moved to open because their measurement is
older than the code; nothing was found wrong in either.

## Permissions

| Permission or key | Where | Used by |
|---|---|---|
| Face ID text, "Gas uses Face ID to unlock your case log and the ACGME tab." | `expo/app.json`, plugin `expo-local-authentication` | App lock (B-14) |
| `ITSAppUsesNonExemptEncryption` false | `expo/app.json`, `ios.infoPlist` (the only key there) | Export compliance answer, not a permission |
| Notifications | No Info.plist key; iOS asks when a reminder is turned on (`expo/features/FilingReminder.tsx:255,303`) | Two local reminders, both off until turned on |
| Android: fine and coarse location, camera, microphone | `expo/app.json`, `android.blockedPermissions` | Blocked |
| Local network, Bonjour | Removed from every build but the development one, `expo/app.config.ts:23-37,51` | Nothing in a store build |
| Push entitlement | Removed from every build, `expo/app.config.ts:39-45,54` | Nothing |
| Clipboard | No key; iOS can ask when Gas reads it. Read only on a tap on Paste (`expo/features/capture/CaptureSheet.tsx:766-792`) | Start a case, Paste a plan |
| Files the resident picks | No key; the system picker. The copy in the app's cache is deleted after reading (`expo/services/pickText.ts:1-8`) | Calendar, case list and backup files |

## Stores (`allStores`, `expo/services/data.ts:491-521`)

29 stores (`store-health.test.ts:15` fails when a store is missing from the list).

| Path | Covers | Evidence |
|---|---|---|
| Erase (a choice inside Delete account) | All 29, the half-typed note, every `gas:` key with its previous and recovery copies, three v1.0.0 keys, calendar links in the Keychain, scheduled reminders. The sign-in session goes by sign-out | `expo/app/account.tsx:123-144`; `expo/services/account.ts:161-236`; `account-delete.test.ts:137,192,234,317,323` |
| Raw export | All 29 and the half-typed note: every `gas:` key and the three v1.0.0 keys. Not the Keychain | `about.tsx:708-727`; `recovery-copies-s256.test.ts:302` |
| Back up Gas | 17: case log, cases, board, filing receipts, case templates, rotations, case targets, ACGME totals, Siri inbox, My checklists, attending preferences, drug sets, plan templates, saved phrases, notes on references, preferences (11 fields), v1 case log | `expo/services/backup.ts:55-70,100-148`; `expo/content/workspaceBackup.ts:93-107`; `backup-file-s097.test.ts` |

**Not in the backup (12):** deleted cases (their filing receipts are in), AI suggestion consent, app lock, reminder
settings, ACGME site, ACGME spellings, preparation session, crisis progress, pediatric preparation, recent searches, open
sections, calendar schedule. Nor are the half-typed note, the sign-in session or the calendar links.

What this leaves open:

- The app names only the spellings (`backup.ts:51-52`; `backup-file-s097.test.ts:711`) and any store it could not read as
  left out of the file. It does not name the other 11.
- Erase is offered only inside Delete account, so a resident who never signed in has no single erase in the app; deleting
  the app is the way (`docs/support.html`, "Delete your account"). iOS can keep Keychain items after that: the sign-in
  session and calendar links. No code clears them at first launch. Not tested.
- Erase does not clear the ACGME sign-in kept by the web view (`expo/features/filing/AcgmeTab.tsx:3-4,109`); no code
  clears its cookies.
- Phone backups: the storage library marks its folder as left out of iCloud and computer backups unless Info.plist says
  otherwise (AsyncStorage 2.2.0, `RNCAsyncStorage.mm:37-57,518-527`), and Gas sets no such key (`expo/app.json`,
  `ios.infoPlist`). This is the opposite of L-23 and of `ops/THREAT-MODEL.md`. Read in the code, not tested with a
  backup. After Erase the library makes the folder again without the mark until Gas is next started.

## What leaves the phone

Found by searching `expo/` for requests, opened addresses, share, print and clipboard calls.

| What | Goes to | When | Evidence |
|---|---|---|---|
| Email address, then the emailed code | Supabase Auth | Sign-in | `expo/services/account.ts:35-72` |
| Account id (profile row, written once) | Supabase | Sign-in | `expo/services/account.ts:74-80` |
| Session token, to renew or end it | Supabase Auth | While signed in and Gas is open; sign-out | `expo/services/supabase.ts:53-60`; `expo/services/account.ts:88-90` |
| Cleaned plan text, staff names in it, Gas's setup titles | `case-build`, then Anthropic | Only with suggestions allowed and signed in | `expo/content/ai/caseBuildCall.ts:91-95`; `expo/services/caseBuild.ts:33-40` |
| Delete request with the token | `delete-account` | Delete account | `supabase/functions/_shared/deleteAccount.ts:27-41` |
| Form values of a case | ACGME's site, in the web view | The resident files | `expo/features/filing/AcgmeTab.tsx:1-8`; `filing-safety.test.ts:99` |
| A link on ACGME's page that leads elsewhere | That site, in the browser | When the page opens it | `expo/features/filing/AcgmeTab.tsx:106-115` |
| The calendar link itself | The calendar's host, directly | On connect, on Refresh, and when Gas opens, returns or stays open and the last read is 6 hours old | `expo/services/scheduleFeedCore.ts:139`; `expo/features/schedule/useFeedRefresh.ts:1-28` |
| Build, where it was seen and screen name | GitHub's feedback form, in the browser | A tap | `expo/content/feedback.ts:91-100`; `expo/features/Feedback.tsx:37` |
| Nothing of the resident's | Source pages, in the browser | A tap | `expo/components/ui/CitationPanel.tsx:27,72` |
| Exports, backups, printed lists, copied text | Where the resident sends them | A tap | `expo/services/export.ts:23-38` (the temporary file is deleted after the share sheet closes); `expo/features/ExportCases.tsx:102`; `expo/features/case/CasePlanNote.tsx:36`; `expo/features/filing/CopyFields.tsx:105`; `expo/app/(tabs)/or/crisis/[protocolId].tsx:269` |

## C-22, C-20 and P-07: what is built and what remains

### C-22, the AI budget per resident

**Built.** $5 target, $10 warning, $15 ceiling per month (`_shared/meter.ts:11`, D-21); $10 per day for all accounts
(`_shared/meter.ts:18-24`); 60 model calls a day per resident (`_shared/meter.ts:33-39`). The last two are defaults that
a server setting can change (`case-build/index.ts:206-207`); the values set on gas-dev were not read. A call runs only
when its worst case fits (`meter.ts:112-122,137-161`; `_shared/charge.ts:118-170`), is held before it is sent
(`case-build/index.ts:213-226`) and charged after (`:147-164`). Over a ceiling: 429. Meter unreadable: 503, so it fails
closed. The app then says "Suggestions paused for this month" and keeps the on-device reading
(`expo/content/ai/caseBuildCall.ts:104-116,168-180`).
Tests: `meter.test.ts` (6: `:22` to `:69`), `charge.test.ts:163,191,259,320,351,389,409,449`,
`request-cap.test.ts:170,202,223,255,263,284`, `case-build-escalate.test.ts:180`, `case-build-call.test.ts:95,163`.

**Remains: C-22c, the live check.** On gas-dev, a signed-in synthetic resident builds one case and one `ai_usage` row
appears for each model call: normally one, at most three (`_shared/attempts.ts:15-18`); with $15 of usage seeded for
that resident, the next build answers 429. It needs a sign-in code, one to three paid model calls and a seeded row. Who:
the owner on a phone or development build, or a session with live access on the owner's yes; the seeded row is a
session's step. Item 197 checks only the pause for the whole day.

**Also not built:** D-21's warning to the studio at $10. The code only returns `level: "warn"` to the app (`meter.ts:154-156`),
no screen reads it, and nobody is told.

### C-20, the backend security review

**Built.** The review (`ops/audits/2026-12-15-backend-security-review.md`) and its fixes: usage rows without an account
purged daily (F3, C-08c), server-side caps (F4, C-14a), function settings pinned (F5, C-20a;
`case-build-server.test.ts:251`). Row-level security, no anonymous grants, functions run as the caller
(`supabase-schema.test.ts:28,46,53,71`); nothing logged (`case-build-server.test.ts:217,230`); deletion only of the
token's own user (`delete-account-server.test.ts:37,69,77`); the evaluation path is off unless a server switch is on
(`eval-token.test.ts:32,86`). gas-dev advisors, run 144: 1 security warning (leaked-password check; Gas has no
passwords), 1 performance note.

**Remains:**

| Step | Who |
|---|---|
| Publish the 2.0 policy (C-19; review F1) | Owner |
| Delete a throwaway account end to end (C-08, item 334) | Owner, on a phone |
| Set up gas-prod: migrations, functions, key, purge job; then its advisors (GAS2-PROD-2, L-27) | Owner's yes and key, then a session |
| Redeploy case-build to gas-dev. The running v13 (22 Dec) has older identifier rules than the app; `_shared/deidentify.ts` changed on 23 Dec (1b35f077 to 0477a3a0; S-498, S-500). The phone's check runs first (GAS2-S6-5) | A session, on the owner's yes |
| Scan the EAS-built `.ipa` for secrets, permissions and entitlements (rows 4b, 5b) | A session, after the build |
| Sign-up and email-code limits on both projects (L-25b) | Owner |
| Written zero data retention (D-67, C-24) | Owner |

### P-07, the security review of the app

**Built.** The manual pass (`ops/audits/2026-12-07-plugin-audit.md` §3): no critical finding. Its findings closed since:

| Finding | Evidence |
|---|---|
| L-18, L-19 names, dates and places the de-identifier missed | `deid-golden.test.ts:138,164,192,210,233,261` |
| L-20 app lock before the lasting ACGME sign-in | `expo/content/appLock.ts:16,55-69`; `app-lock.test.ts:19` |
| L-21 every ACGME script checks the host in the page | `expo/content/acgme/fillScript.ts:195,205-209`; `filing-safety.test.ts:74,151,176` |
| L-22 messages from the page carry a one-time code | `expo/content/acgme/messageGuard.ts:31,49,61,72`; `message-guard.test.ts:52,73,90,106,147,165` |
| L-25a daily ceiling for all accounts | `_shared/meter.ts:18-24`; `charge.test.ts:259,320` |
| L-26 threat rows for new entry points | `ops/THREAT-MODEL.md` T17 to T20; T21 to T25 added since |

**Remains:**

| Step | Who |
|---|---|
| The Security Guidance plugin has never run on this code (P-01, HQ-11) | Owner adds the plugin; then a session |
| A security and privacy pass over the diff since 257700f, and a re-read of `ops/THREAT-MODEL.md` before release (its §4; program unit U8.3) | A session |
| L-23: phone backups. The library leaves Gas's storage out by default (see "Stores"), so L-23 and `ops/THREAT-MODEL.md` say the opposite of the code. Correct them, and check with one real iPhone backup | A session; the backup check is the owner's |
| L-24: spoken entries expire in the app after 7 days (`expo/content/acgme/siriInbox.ts:47-53`; `siri-inbox.test.ts:115`); the Siri side comes with B-29c, not in 2.0 | A session, later |
| L-25b: see C-20 | Owner |
| S-460: names in lower or mixed case that stay (row 1) | A session |
| S-524: on the iOS simulator, a ticked box and a value set by the page are still to be seen with "Use ACGME's spelling" | A session with the simulator |

## Outside §7, needed for the same release (existing rows)

| Item | Status | Row |
|---|---|---|
| gas-prod: migrations, functions, Anthropic key, purge cron | owner | GAS2-PROD-2, L-27 |
| Supabase Auth sign-up and email-code rate limits on both projects | owner | L-25b |
| Sign-in email carries a code: sender and templates set on gas-dev since 18 Dec; one sign-in on a phone and gas-prod's template are left | owner | GAS2-34, C-06a, L-27 |
| Supabase security advisors: gas-dev read in run 144; gas-prod after its migrations | open (a session with the connector) | C-20 |
| Filing on the live ACGME site: never run; only on the mock | owner, with a consenting resident | D-31, GAS2-L17-1 |
| Fresh sign-in before account deletion | 2.x | C-08d |
