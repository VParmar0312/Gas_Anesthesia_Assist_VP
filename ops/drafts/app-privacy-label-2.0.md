# App Store privacy label for Gas 2.0 (draft, C-19 and L-13)

Answers for App Store Connect, App Privacy, that match `ops/drafts/privacy-policy-2.0.html`. Read from the code at
commit 5e00c0e, 15 December 2026. Apple's definitions are taken from `ops/audits/2026-12-11-privacy-inventory.md`
(collected = sent off the device and kept longer than needed to answer the request in real time; linked = tied to an
account; tracking = linking with other companies' data for ads, or sharing with data brokers). They were not re-read
against Apple's page in this run; check the wording when filling the form. The label App Store Connect shows today
is not known here (GAS2-37, L-13).

## Top-level answers

| Question | Answer | Evidence |
|---|---|---|
| Do you or your third-party partners collect data from this app? | **Yes** | Email and account ID at sign-in (`expo/services/account.ts:39-42,70-72`); usage records (`supabase/migrations/20261209190000_profiles_ai_usage.sql:15-26`) |
| Is any data used to track the user? | **No** | No ad, attribution or analytics SDK in `expo/package.json`; no advertising ID; the Anthropic request carries no user id (`supabase/functions/_shared/request.ts:98-120`) |

## Data types

| Apple category → type | Collected | Linked to the user | Tracking | Purposes | Evidence |
|---|---|---|---|---|---|
| Contact Info → Email Address | Yes, only when the user signs in (optional) | Yes | No | App Functionality | `expo/services/account.ts:31-47` (`signInWithOtp`); kept in Supabase Auth until deletion (`supabase/functions/_shared/deleteAccount.ts:27-41`) |
| Identifiers → User ID | Yes, with sign-in | Yes | No | App Functionality | `supabase/migrations/20261209190000_profiles_ai_usage.sql:6-12` (`profiles.id` = auth user id); `expo/services/account.ts:70-72` |
| Usage Data → Other Usage Data (AI request records: time, task, model, tokens, cost) | Yes, per AI suggestion | Yes while the account exists (`ai_usage.user_id`); unlinked after deletion | No | App Functionality (spending limits, D-21) | `20261209190000_profiles_ai_usage.sql:15-26`; `20261215120000_ai_usage_kept_on_account_delete.sql:15-18` |
| User Content → Other User Content (de-identified plan or dictation text, staff names, setup titles) | **Yes (default; owner decision below)** | **No**: Gas's server keeps no copy, and Anthropic receives no email or user id | No | App Functionality | `supabase/functions/_shared/request.ts:29-35,98-120`; `supabase/functions/case-build/index.ts:19,233`; consent required (`expo/content/aiConsent.ts:117-126`) |

Apple's form asks "linked" per data type, not per moment, so Usage Data is answered **linked** (it is linked for as
long as the account exists).

## Not collected (answer "not collected" or leave unchecked)

| Type | Why | Evidence |
|---|---|---|
| Health & Fitness → Health | Case details are de-identified clinical text about patients, not the user's own health; the text is listed under User Content above when sent | `ops/DECISIONS.md` D-07 |
| Cases, case log, notes, checklists, schedule, settings | Stay on the phone; never sent to Gas's server | `expo/services/data.ts:37-394`; app writes to the server only the profile id and two function calls |
| Calendar subscription content | Fetched by the phone directly from the user's calendar host; not sent to the developer or a partner | `expo/services/scheduleFeedCore.ts:6-9` |
| ACGME sign-in and filed cases | The user's own session with ACGME in a web view; not sent to the developer. ACGME is the user's own service, not a partner whose code is in the app (judgment; check Apple's wording) | `expo/features/filing/AcgmeTab.tsx:1-8`; D-13 |
| Location, Contacts, Photos or Videos, Audio Data, Browsing History, Search History | No module or permission for them | `expo/app.json` (no iOS `infoPlist` keys; Android blocks location, camera, record audio); `expo/package.json` |
| Diagnostics → Crash Data, Performance Data, Other Diagnostic Data | No crash or performance SDK; functions log nothing | `expo/package.json`; `grep -rn "console\." supabase/functions`: 0 |
| Identifiers → Device ID; Purchases; Financial Info; Sensitive Info; Other Data | None in the code | `expo/package.json`; D-03 (free) |
| Face ID | iOS returns pass or fail; nothing is sent | `expo/features/AppLock.tsx:1-6` |

## Owner decision this label depends on

**De-identified text sent for AI suggestions: list it or not.** Apple counts data as collected when it is kept longer
than needed to answer in real time, by the developer or a partner. Gas's server keeps none. Anthropic's retention is
unsettled (GAS2-ZDR-1). Choices: (a) list User Content → Other User Content, not linked, App Functionality (default:
safe whatever Anthropic keeps); (b) answer "not collected" for it, only after zero data retention is confirmed in
writing. If nothing is decided: (a).

## Before submitting

- The label describes the repository. The delete-account function and the usage-kept migration are not deployed yet
  (GAS2-C08-1).
- If the owner keeps a hash of the email after deletion (GAS2-C08A-1 choice (b)), add it here and in the policy.
- If a scheduled purge of unlinked usage rows is built (suggested row C-08c), nothing on the label changes; the
  policy's retention line does.
