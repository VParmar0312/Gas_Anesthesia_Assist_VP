# App Store privacy label for Gas 2.0 (draft, C-19 and L-13)

Answers for App Store Connect, App Privacy, that match `ops/drafts/privacy-policy-2.0.html`. Read from the code at
commit cc94f33c, 23 December 2026. Apple's definitions are taken from `ops/audits/2026-12-11-privacy-inventory.md`
(collected = sent off the device and kept longer than needed to answer the request in real time; linked = tied to an
account; tracking = linking with other companies' data for ads, or sharing with data brokers). They were not re-read
against Apple's page in this run; check the wording when filling the form. The live v1.0.0 listing says "Data Not
Collected" (`ops/APPSTORE-LISTING.md:22,32`). The 2.0 build needs the answers below instead (GAS2-37, L-13).

## Top-level answers

| Question | Answer | Evidence |
|---|---|---|
| Do you or your third-party partners collect data from this app? | **Yes** | Email and account ID at sign-in (`expo/services/account.ts:43-46,77-79`); usage records (`supabase/migrations/20261209190000_profiles_ai_usage.sql:15-26`) |
| Is any data used to track the user? | **No** | No ad, attribution or analytics SDK in `expo/package.json`; no advertising ID; the Anthropic request carries no user id (`supabase/functions/_shared/request.ts:170-192`) |

## Data types

| Apple category → type | Collected | Linked to the user | Tracking | Purposes | Evidence |
|---|---|---|---|---|---|
| Contact Info → Email Address | Yes, only when the user signs in (optional) | Yes | No | App Functionality | `expo/services/account.ts:35-51` (`signInWithOtp`); kept in Supabase Auth until deletion (`supabase/functions/_shared/deleteAccount.ts:27-41`). Supabase's sign-in logs can hold it longer (`ops/drafts/privacy-policy-2.0-sources.md` §2 item 10) |
| Identifiers → User ID | Yes, with sign-in | Yes | No | App Functionality | `supabase/migrations/20261209190000_profiles_ai_usage.sql:6-12` (`profiles.id` = auth user id); `expo/services/account.ts:77-79` |
| Usage Data → Other Usage Data (AI request records: time, task, model, tokens, cost) | Yes, one record per model call Gas makes, up to three per AI suggestion | Yes while the account exists (`ai_usage.user_id`); unlinked after deletion, then deleted shortly after midnight UTC | No | App Functionality (spending limits, D-21) | `20261209190000_profiles_ai_usage.sql:15-26`; `20261215120000_ai_usage_kept_on_account_delete.sql:15-18`; `20261216100000_purge_delinked_usage.sql:16-18,27-34`; `supabase/functions/_shared/attempts.ts:15-18` |
| User Content → Other User Content (plan or note text after the identifier check, the saved staff names that appear in it, names of Gas's setups that may fit) | **Yes (default; owner decision below)** | **No**: Gas's server keeps no copy, and Anthropic receives no email or user id | No | App Functionality | `expo/content/ai/caseBuildCall.ts:57-95`; `supabase/functions/_shared/request.ts:170-192`; `supabase/functions/case-build/index.ts:19,231`; consent required (`expo/content/aiConsent.ts:140-150`). Dictation is off in 2.0 (D-82) |

Apple's form asks "linked" per data type, not per moment, so Usage Data is answered **linked** (it is linked for as
long as the account exists).

## Not collected (answer "not collected" or leave unchecked)

| Type | Why | Evidence |
|---|---|---|
| Health & Fitness → Health | Case details are clinical text about patients, put through the identifier check, not the user's own health; the text is listed under User Content above when sent | `ops/DECISIONS.md` D-07 |
| Cases, case log, notes, checklists, notes on attendings, typed ACGME totals, remembered ACGME spellings, filing status, schedule, settings, pediatric preparation (age and weight), recent searches, data from version 1.0 | Stay on the phone; not sent to Gas's server, except the text listed under User Content above | `expo/services/data.ts:491-521`; the app writes to the server only the profile id (`expo/services/account.ts:77-79`) and makes two function calls |
| Backup and export files | The user makes them and chooses where they go in the share or print sheet; no copy goes to the developer | `expo/services/export.ts:3-7,25-37`; `expo/features/ExportCases.tsx:49-105` |
| Files opened in Gas, and the clipboard | Files are read on the phone and the temporary copy is deleted. Copy buttons write the clipboard; Gas reads it on Paste | `expo/services/pickText.ts:14-38`; `expo/features/filing/CopyFields.tsx:105`; `expo/features/capture/CaptureSheet.tsx:766-789` |
| Phone backups (iCloud or computer) | Gas's storage folder is marked to stay out of them; iOS does not guarantee it. Either way nothing goes to the developer | `ops/drafts/privacy-policy-2.0-sources.md` §1 (rows on phone backups) and §2 item 5 |
| Reminders | Two local notifications with a count only; no push token | `expo/features/FilingReminder.tsx:55-96`; `expo/app.config.ts:38-44` |
| Feedback | Opens a GitHub form in the browser, or the share sheet; the user writes and sends it outside Gas, and it reaches the developer's GitHub repository. The link carries the build, the kind of build and the screen; the shared note also carries the version and, on a test build, the server name. Whether Apple counts this as User Content → Customer Support was not checked; read Apple's wording on optional feedback when filling the form | `expo/content/feedback.ts:47-72,91-100`; `expo/features/Feedback.tsx:33-50` |
| Calendar subscription content | Fetched by the phone directly from the user's calendar host; not sent to the developer or a partner | `expo/services/scheduleFeedCore.ts:6-10,139` |
| ACGME sign-in and filed cases | The user's own session with ACGME in a web view; not sent to the developer. Gas reads the form and case list in that tab to check what was filed, on the phone only. ACGME is the user's own service, not a partner whose code is in the app (judgment; check Apple's wording) | `expo/features/filing/AcgmeTab.tsx:1-8,109`; `expo/content/acgme/fillScript.ts:380-436`; D-13 |
| Location, Contacts, Photos or Videos, Audio Data, Browsing History, Search History | No module or permission for them. Recent searches stay on the phone | `expo/app.json:23-25,33-38` (the one iOS `infoPlist` key is about encryption export; Android blocks location, camera, record audio); `expo/package.json`; `expo/services/data.ts:454-474` |
| Diagnostics → Crash Data, Performance Data, Other Diagnostic Data | No crash or performance SDK; Gas's functions log nothing. Supabase's own request logs, and Apple's crash reports from people who share analytics, are outside this code | `expo/package.json`; `grep -rn "console\." supabase/functions`: 0 |
| Identifiers → Device ID; Purchases; Financial Info; Sensitive Info; Other Data | None in the code | `expo/package.json`; D-03 (free) |
| Face ID | iOS returns pass or fail; nothing is sent | `expo/features/AppLock.tsx:1-6` |

## Owner decision this label depends on

**De-identified text sent for AI suggestions: list it or not.** Apple counts data as collected when it is kept longer
than needed to answer in real time, by the developer or a partner. Gas's server keeps none. Anthropic confirmed zero
data retention to the owner by phone on 14 December 2026; written confirmation is not recorded yet (D-67). Choices: (a)
list User Content → Other User Content, not linked, App Functionality (default: safe whatever Anthropic keeps); (b)
answer "not collected" for it, only after zero data retention is confirmed in writing. If nothing is decided: (a).

## Before submitting

- Supabase Auth keeps, for each active sign-in, an IP address and a technical description of the app, linked to the
  account (`ops/drafts/privacy-policy-2.0-sources.md` §2 item 10). Whether Apple wants a data type for that was not
  settled; read Apple's wording when filling the form.
- The label describes the repository. The production build points at gas-prod (`expo/eas.json:50`), which has none of
  Gas's migrations, functions or the Anthropic key yet (GAS2-PROD-2). gas-dev has them (`ops/OWNER-REVIEW.md:461`).
- No email hash is kept after deletion (D-71), so there is nothing to add for it.
- Unlinked usage rows are deleted daily at 00:15 UTC where the database offers `pg_cron`. Check that the job
  `gas-purge-delinked-usage` exists on gas-prod.
- The page per attending (U7.3, in this build) sends nothing. Siri entries are not in this build. If either ever leaves the phone, this label
  changes.
