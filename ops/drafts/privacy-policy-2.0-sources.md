# Privacy policy 2.0 draft: evidence for each claim (C-19)

Draft: `ops/drafts/privacy-policy-2.0.html`. Live v1.0.0 page, not changed: `docs/privacy-policy.html`.
Read from the code at commit cc94f33c on 23 December 2026 (the first version was read at 5e00c0e on 15 December 2026).
Paths are repository-relative; `expo/` paths are the app, `supabase/` the server. What is deployed on gas-dev or
gas-prod was not checked in this read (see §3).

## 1. Claim by claim

| § | Claim in the draft | Evidence |
|---|---|---|
| Summary | Cases, case log and notes stay on the phone unless filed on ACGME, shared, copied, or sent for AI suggestions | `expo/services/data.ts:60-65` (one storage object, one record per case), `:491-521` (every store); network code in the app is the Supabase client (`expo/services/supabaseCore.ts:102`), the calendar fetch (`expo/services/scheduleFeed.ts:16`), the ACGME web view (`expo/features/filing/AcgmeTab.tsx:102`) and links that open outside Gas |
| Summary | Account optional | `expo/services/caseBuild.ts:33-40` (only AI needs a session); in-app text `expo/app/(tabs)/today/about.tsx:508-513` |
| Summary | Server keeps email, sign-in records and a record of each AI suggestion | `expo/services/account.ts:43-46` (`signInWithOtp` with the email); `supabase/migrations/20261209190000_profiles_ai_usage.sql:15-26` (`ai_usage`). Sign-in records: §2 item 10 |
| Summary | Gas looks for identifiers on the phone and removes what it finds; the checked text goes to Anthropic | `expo/content/ai/caseBuildCall.ts:91-95` (body is `clean`, `staff`, `candidates`); `supabase/functions/_shared/request.ts:149-152,170-192`. Not "identifiers are removed": the check can miss one (`expo/utils/deidentify.ts:7-9`) |
| Summary, §4 | No ads, no analytics, no tracking | `expo/package.json`: no analytics, ads, crash or attribution SDK (grep for analytics, sentry, amplitude, mixpanel, firebase, segment, posthog, bugsnag, crashlytics, admob: 0 hits) |
| §1 | Formerly AnesthAssist; for students, residents, attendings | `AGENTS.md` Part 1 "What it is"; `expo/app.json:3` |
| §1 | Free, no paid features, no advertising | `ops/DECISIONS.md` D-03; no ad SDK in `expo/package.json` |
| §2 | The list of what is on the phone | `expo/services/data.ts:491-521` (29 stores, checked by `expo/tests/store-health.test.ts:15`). Cases, log, trash and filing status are views over one record per case (`:62-65`, `:82-84`, `:128`, `:177`); older case log `gas:cases:v1` `:71-77`; board `:93`; targets `:100`; typed ACGME totals `:107`; ACGME page addresses `:156`; ACGME spellings `:163`; attending preferences `:179`; preferences `:227-287`; crisis steps `:386`; pediatric preparation, with age in months and weight, `:446-453` (`expo/content/pediatric.ts:2-10`; `expo/app/(tabs)/today/pediatric-setup.tsx:304`); recent searches `:454-474`; schedule `:484` |
| §2 | Shifts hold the site, and an attending already logged | `expo/content/schedule.ts:48-53,627-630`; `expo/content/scheduleFeeds.ts:41-58` |
| §2 | Data from version 1.0, kept as it was | `expo/content/account.ts:140-144` (three keys); read once and left in place, `expo/services/data.ts:71-77`; `expo/content/acgme/migrate.ts:3` |
| §2 | Files opened are read on the phone; the temporary copy is deleted | `expo/services/pickText.ts:4-6,14-38`; called from `expo/app/(tabs)/log/rotations.tsx:135` (calendar), `expo/features/CaseImport.tsx:108` (case list), `expo/app/(tabs)/today/about.tsx:636` (backup) |
| §2 | Copy buttons write the clipboard; Gas reads it on Paste | Write: `expo/features/filing/CopyFields.tsx:105`, `expo/features/case/CasePlanNote.tsx:36`, `expo/app/(tabs)/or/crisis/[protocolId].tsx:269`. Read: `expo/features/capture/CaptureSheet.tsx:766-789`, the only call |
| §2 | Filing status includes ACGME's case number | `expo/content/acgme/filingStatus.ts:33-44` |
| §2 | A checklist can be for one attending or one site | `expo/content/myChecklists.ts:37-42` |
| §2 | None of it goes to Gas's server except the cleaned text and names | The app's only server writes are the profile upsert (`expo/services/account.ts:77-79`, id only) and the two function calls (`case-build`, `delete-account`); case-build body as above |
| §2 | An unfinished note, for a new or an existing case: Gas may keep a cleaned copy, that day only | `expo/services/captureNote.ts:1-8` (rules), `:17-22,43-54` (what is kept: not a board, two patients or over 4,000 characters), `:173-178` (dropped on a later day); `expo/features/useCaptureNote.ts:21-33`, called at launch by `expo/app/_layout.tsx:87` |
| §2 | Stored in the App's own storage; Gas adds no encryption | `expo/services/data.ts:60` (AsyncStorage); in-app text `expo/app/(tabs)/today/about.tsx:500-501` |
| §2 | The storage folder is marked to stay out of phone backups | AsyncStorage 2.2.0 (`expo/package.json:34`), `expo/node_modules/@react-native-async-storage/async-storage/ios/RNCAsyncStorage.mm:518-527` (excluded unless the Info.plist key `RCTAsyncStorageExcludeFromBackup` says otherwise), `:37-57` (sets `NSURLIsExcludedFromBackupKey`). Gas does not set that key: `expo/app.json:23-25`, `expo/app.config.ts:28-36`. On this Mac's simulators, 5 of 5 AsyncStorage folders carried the exclusion mark on 23 December 2026. **This corrects L-23**, which says the stores are in backups by default. Not tested with a real iPhone backup |
| §2 | iOS treats the mark as guidance, not a guarantee | Apple, "Optimizing your app's data for iCloud Backup", read 23 December 2026: https://developer.apple.com/documentation/foundation/optimizing-your-app-s-data-for-icloud-backup |
| §2 | Sign-in session and calendar links in the Keychain, never moved to another phone | `expo/services/supabase.ts:31-38` (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`); `expo/services/scheduleFeedCore.ts:6-10,72,248`; `expo/services/scheduleFeed.ts:11-14`. expo-secure-store describes this setting as "not migrated to a new device when restoring from a backup" (`SecureStore.d.ts:8-12`), so the draft no longer says "never go into a backup" |
| §2 | Two reminders, off until turned on, count only, local | Sunday: `expo/content/acgme/filingReminder.ts:12-13,37-42`; `expo/features/FilingReminder.tsx:55-73,254-265`. Weekday: `expo/content/shiftReminder.ts:1-14,28-52`; `expo/features/FilingReminder.tsx:82-96,283-300`. Both off: `expo/services/data.ts:149-154`; `filingReminder.ts:81-85`. iOS permission asked: `expo/features/FilingReminder.tsx:255,303` |
| §2 | No push notifications | No `getExpoPushTokenAsync` or `getDevicePushTokenAsync` in `expo/app`, `expo/features`, `expo/services` (0 hits); push entitlement removed (`expo/app.config.ts:38-44`) |
| §2 | App lock on by default; Face ID or passcode through iOS; cannot lock on a phone with neither | `expo/content/appLock.ts:1-5,16`; `expo/features/AppLock.tsx:1-6`; `expo/app.json:49` (`faceIDPermission`) |
| §3 | No account and AI off: nothing goes to Gas's server | `expo/services/caseBuild.ts:33-40` (`canSend`, then a session); `expo/services/supabaseCore.ts:125-126` (no session, no request) |
| §3 | Sign-in sends the email; the server emails a one-time code | `expo/services/account.ts:35-51,57-72` |
| §3 | Server keeps sign-in times and, for each active sign-in, IP address and app description | Supabase Auth, not Gas's code. See §2 item 10 |
| §3 | Server keeps email, account ID, profile with ID, default role, created and changed times | `supabase/migrations/20261209190000_profiles_ai_usage.sql:6-12`; the app writes only `id` (`expo/services/account.ts:77-79`); no app file names `training_year` (0 hits). Email is in Supabase Auth's `auth.users` |
| §3 | Sign-in renewed while Gas is open | `expo/services/supabase.ts:53-59`; `expo/services/supabaseCore.ts:105` |
| §3 | AI off until allowed; only while signed in | `expo/content/aiConsent.ts:140-150`; `expo/services/caseBuild.ts:33-40` |
| §3, §10 | AI suggests case-log fields, checklist items and questions | `expo/content/aiConsent.ts:56`; `expo/content/caseWorkspace.ts:1541-1546`. Only the "plan" feature is live (`aiConsent.ts:51-95`; dictation is off, D-82) |
| §3 | Identifier types | `expo/utils/deidentify.ts:17-18` |
| §3 | Paste a plan: see, hide more, restore, accept | `expo/features/DeidReview.tsx:1-5,30-47`; `expo/app/paste-plan.tsx:241-247`; sent from `:201-206,294-299` |
| §3 | Start a case, and adding a note: shown and a second tap if something was removed; one tap if not | `expo/features/capture/CaptureSheet.tsx:446-449,870-908`; `expo/features/capture/IdentifierStrip.tsx:31-60`; sent from `CaptureSheet.tsx:515,528,557` |
| §3 | Case plan page: cleaned on save, sent, then told what was removed | `expo/app/case-plan.tsx:301-333` |
| §3 | In Start a case, a board, two patients and a case only logged are not sent | `expo/features/capture/CaptureSheet.tsx:461-477` (board), `:515,519,557` (`several`, `logNow`) |
| §3 | Server checks again and refuses | `supabase/functions/_shared/request.ts:149-152` (422 "identifiers found; de-identify on the device first") |
| §3 | Sent: checked text with any restored word, saved staff names that appear in it, names of setups that may fit | `expo/content/ai/caseBuildCall.ts:57-95` (`mentionedStaff`, `setupCandidates`); restored words: `expo/features/DeidReview.tsx:30-47`; `expo/content/ai/caseBuild.ts:222-236` (setups that match the text); where the names come from: `expo/content/caseWorkspace.ts:1312-1331`, `expo/content/acgme/quickLog.ts:434-441` |
| §3 | Sign-in goes to Gas's server; Anthropic gets no email or account ID | `expo/services/supabaseCore.ts:121-127`; `supabase/functions/_shared/charge.ts:89-112`; `supabase/functions/_shared/request.ts:170-192` (no user field in the model request); `supabase/functions/case-build/index.ts:231` |
| §3 | Waiting text: up to 5 tries within 7 days | `expo/content/caseWorkspace.ts:1662-1664,1687-1738`; `expo/services/caseBuild.ts:71-98`; `expo/features/PendingBuilds.tsx:6-15` |
| §3 | Server passes it to Anthropic's Claude API | `supabase/functions/case-build/index.ts:21,231`; `expo/content/aiConsent.ts:34-48` |
| §3 | Anthropic processes it under its commercial terms | Not in the repository. See §2 of this file |
| §3 | Server keeps no copy and does not log the text | No text column in either table (`20261209190000_profiles_ai_usage.sql:6-26`); `supabase/functions/case-build/index.ts:19`; `grep -rn "console\." supabase/functions`: 0 hits |
| §3 | Anthropic zero data retention | **In the draft, on the owner's word.** `ops/DECISIONS.md` D-57 and D-67: confirmed to the owner by phone on 14 December 2026. Written confirmation is not recorded; the HTML comment above the sentence says to record it before publishing |
| §3 | Usage record: time, task, model, tokens, cost; no plan text; up to three calls per suggestion | `supabase/migrations/20261209190000_profiles_ai_usage.sql:14-26,39`; `supabase/functions/_shared/attempts.ts:15-18`; a failed call can keep the highest cost, `:163-176`. The records can be fewer than the requests: the Anthropic SDK repeats a failed request up to 2 times by itself, and Gas does not change that (`supabase/functions/case-build/index.ts:21,59`; default in `client.js` of `@anthropic-ai/sdk` 1.18.0, read on unpkg.com 23 December 2026) |
| §3 | Used for a daily and monthly spending limit | `ops/DECISIONS.md` D-21; `20261209190000_profiles_ai_usage.sql:57-69`; `supabase/functions/case-build/index.ts:15-17` |
| §3 | No audio, no microphone access | No audio or speech module in `expo/package.json`; `expo/app.json:33-38` blocks `RECORD_AUDIO`; no iOS microphone text in `expo/app.json` |
| §3 | ACGME site in a tab; Gas never sees the password; sign-in kept on the phone | `expo/features/filing/AcgmeTab.tsx:1-8,109`; scripts stop on a page with a password field (`expo/content/acgme/fillScript.ts:403`); D-13, D-50 |
| §3 | The tab loads when a case is opened to file | `expo/app/file/[id].tsx:802,1068-1102` (mounted even while hidden) |
| §3 | Gas fills the form and submits only after the resident's tap; Submit all files each ready case on one tap | `ops/DECISIONS.md` D-13, D-72; `expo/features/filing/MatchCardView.tsx:93-96,143-150`; `expo/app/file/[id].tsx:12-13,951-953`; `expo/content/acgme/filingStatus.ts:47-56` |
| §3 | Gas reads the form and the case list in the tab; it stays on the phone | `expo/content/acgme/fillScript.ts:313-329` (form read back), `:380-436` (list, read only); no ACGME data in any server call (above) |
| §3 | Calendar downloaded directly by the phone, first when the link is read, again when the last try is 6 hours old or on refresh | `expo/features/schedule/ConnectSchedule.tsx:60-70`; `expo/services/scheduleFeedCore.ts:6-10,139,317-328`; `expo/content/scheduleFeeds.ts:31-32,319-326`; `expo/features/schedule/useFeedRefresh.ts:1-24` |
| §3 | Source links, feedback form and non-ACGME addresses open in the browser | `expo/components/ui/CitationPanel.tsx:27,72`; `expo/features/Feedback.tsx:37`; `expo/features/filing/AcgmeTab.tsx:112-117` |
| §3 | Feedback form on GitHub, prefilled with the build, the kind of build and the screen; the note adds version and server | `expo/content/feedback.ts:9-10,47-72,91-100`; `expo/utils/buildInfo.ts:20-38`. A production build also says "TestFlight (iPhone)", so the draft does not say "how Gas was installed". The screen is a tab name or path with no case in it (`expo/components/ui/index.tsx:366-404`, only screens without Back) |
| §4 | No field for a patient's name or record number; the check removes what it finds and can miss one | `expo/utils/deidentify.ts:7-9`; `ops/DECISIONS.md` D-07; `AGENTS.md` Part 1 "No PHI" |
| §4 | No location, contacts, photos, camera, microphone, health data about the user | `expo/app.json:33-38`; no contacts, camera, image, HealthKit or location module in `expo/package.json` (grep, 0 hits) |
| §4 | No advertising ID or push token; no analytics beyond the usage records | No such SDK or call (above); usage records as §3 |
| §4 | No tracking; no selling or renting | No tracking SDK. "No selling" is an owner commitment, not something code can show |
| §5 | Supabase runs sign-in, database and the two functions | `expo/services/supabaseCore.ts:97-114`; `expo/eas.json:11,50`; `supabase/functions/case-build`, `supabase/functions/delete-account` |
| §5 | Supabase logs request details such as IP address; Gas does not use them | Not in the repository. See §2 |
| §5 | Supabase logs sign-in events with account ID and email; an email service delivers the code | Not in the repository. See §2 items 3 and 10 |
| §5 | Calendar host and opened sites get the request from the phone | As §3 above |
| §5 | Only Supabase's client library talks to a server for Gas | `expo/package.json`: `@supabase/supabase-js` is the only server SDK; `react-native-webview` loads ACGME's site |
| §6 | Trash: 30 days, removed when the case list opens | `expo/content/acgme/trash.ts:26,145-153`; `expo/features/CaseList.tsx:76-82` (the only caller) |
| §6 | What stays after a deleted case is removed | Page: `expo/services/logTrash.ts:52-90`. Filing status: `expo/content/acgme/migrate.ts:241-243`; `expo/services/backup.ts:93-97`. Older log: `expo/content/acgme/migrate.ts:3,139` |
| §6 | Last saved version and a few recovery copies | `expo/services/store.ts:162-163`; `expo/services/recoveryCopies.ts:7-8,51-58`; `expo/services/caseRecords.ts:358-373` (the removed copy: at least 30 days) |
| §6 | Older copy of the cases stays at least 30 days after a storage change | `expo/services/caseRecordsMigrate.ts:1-4,164-185`; `expo/services/caseRecords.ts:231-236` (longer when a case cannot be read or an older build changed them) |
| §6 | Email, account ID, profile and sign-in records until account deletion; Supabase's logs can last longer | §2 items 2 and 10; `20261209190000_profiles_ai_usage.sql:7` (`on delete cascade`); `supabase/functions/_shared/deleteAccount.ts:27-41` |
| §6 | Usage records unlinked at deletion, deleted shortly after midnight UTC | `supabase/migrations/20261215120000_ai_usage_kept_on_account_delete.sql:15-18`; `supabase/migrations/20261216100000_purge_delinked_usage.sql:16-18,27-34` (00:15 UTC, only where `pg_cron` is offered); `expo/content/account.ts:104-105`; test `expo/tests/about-privacy.test.ts` (C-08c) |
| §7 | Turn off AI in Preferences & data, Privacy & suggestions | `expo/app/(tabs)/today/about.tsx:268,492-497`; `expo/features/AiConsent.tsx:48-55`; also `expo/features/capture/CaptureSheet.tsx:687-692` |
| §7 | Sign out removes the session from the phone, offline too | `expo/services/account.ts:87-95`; `expo/node_modules/@supabase/auth-js/src/GoTrueClient.ts:4115-4142` (`local` scope); `expo/app/account.tsx:84` |
| §7 | Delete account; what goes; cannot be undone | `expo/app/account.tsx:102-146`; `expo/services/account.ts:115-151`; `supabase/functions/_shared/deleteAccount.ts:27-41`; `expo/content/account.ts:101-118` |
| §7 | Erase: everything in §2, copies, links, reminders; off by default; only with Delete account | `expo/services/account.ts:153-236`; `expo/content/account.ts:139-147` (every `gas:` key and the v1 keys); only call with a button `expo/app/account.tsx:107-142` |
| §7 | Erase does not touch the ACGME sign-in, filed cases or exported files | No code clears the web view's cookies (`grep -rniE "cookie\|clearCache" expo/app expo/features expo/services`: no clearing code); `expo/services/account.ts:161-179` lists all it removes |
| §7 | Disconnect a calendar link removes the link and its shifts | `expo/services/scheduleFeedCore.ts:330-340`; `expo/features/schedule/ConnectSchedule.tsx:113` |
| §7 | Uninstall removes storage; Keychain items can stay | iOS sandbox behavior, not tested. Keychain: Expo SecureStore docs, read 23 December 2026 (data can persist across an uninstall when the same bundle ID is installed again, not guaranteed); no code clears the Keychain at first launch |
| §7 | Exports go only where sent; not encrypted | `expo/services/export.ts:3-7,25-37` (Gas's own copy is deleted when the sheet closes); `expo/services/backup.ts:46-48`; print sheet `expo/features/ExportCases.tsx:102` |
| §7 | Back up Gas: what it holds | `expo/services/backup.ts:54-70,99-148`; `expo/content/workspaceBackup.ts:93-122,132-148`; the case log is written whole, private fields included, without the welcome sample (`expo/content/acgme/exportCases.ts:93-105`). Settings kept: `workspaceBackup.ts:95-107` (also whether the training question was asked). Older case log: `backup.ts:134`; filing status of deleted cases: `:142` |
| §7 | Back up Gas: what it leaves out | Stores in `expo/services/data.ts:491-521` that are not in `backup.ts:54-70`; Trash is read only to skip its cases (`backup.ts:83-91`); spellings, said in the app when there are any (`backup.ts:50-52,125-126,146`); look, lock, consent, calendar (`workspaceBackup.ts:94`); the unfinished note is not a store (`expo/services/captureNote.ts:7,17`) |
| §7 | CSV and summary | `expo/content/acgme/exportCases.ts:30-50,118-165`; `expo/features/ExportCases.tsx:49-105` |
| §7 | Smaller exports | `expo/app/(tabs)/today/about.tsx:552-577` (older cases, JSON), `:579-623` (plans and checklists), `:658-673` (case history, CSV) |
| §7 | Raw recovery export | `expo/app/(tabs)/today/about.tsx:706-726`; `expo/services/caseRecords.ts:538-543` |
| §8 | HTTPS to the server | `expo/services/supabaseCore.ts:92` (any other address turns the server off); `expo/eas.json:11,50` |
| §8 | Each account reads only its own rows | `20261209190000_profiles_ai_usage.sql:29-55` |
| §8 | Server checks sign-in on every AI and account-deletion request; deletes only the token's account | `supabase/functions/_shared/charge.ts:95-112`; `supabase/functions/_shared/deleteAccount.ts:6-7,33` |
| §8 | What the app lock hides, and what stays open | `expo/content/appLock.ts:49-75`; personal cards: `Private` in `expo/features/AppLock.tsx`, used for example at `expo/app/(tabs)/today/index.tsx:652-684` |
| §9 | Not for PHI; identifier check can miss | v1 text (`docs/privacy-policy.html`); `ops/THREAT-MODEL.md` T1; `expo/utils/deidentify.ts:7-9` |
| §10 | Not a substitute for judgment | v1 text, kept (`docs/privacy-policy.html`) |
| §11 | Not for under 17 | v1 text (`docs/privacy-policy.html:145`). See §2 |
| §12 | Changes update the date | v1 text, unchanged |
| §13 | Contact by email | D-69 (owner, 15 December 2026) |

## 2. Claims the repository cannot support

1. **Anthropic's handling "under its commercial terms" and zero data retention.** The agreement is not in the
   repository. The retention sentence rests on the owner's phone confirmation (D-67); written confirmation is not
   recorded there.
2. **Supabase records IP addresses and request details in its service logs.** Platform behavior; log retention
   and database backups were not checked. Kept because leaving it out would understate what is recorded.
3. **The server emails the code.** Supabase Auth sends it. gas-dev uses the owner's custom sender, a Gmail account
   (`ops/LEDGER.md` C-32; GAS2-SMTP-1), so Google handles that email there. gas-prod was not read, so the draft says
   "an email service" and names none. Whether the sender's mailbox keeps copies of the emails was not checked.
4. **No microphone access.** True for `expo/app.json` and the JS code; run 144's prebuild showed no microphone text.
   That iOS keyboard dictation converts speech before Gas sees it is iOS behavior.
5. **Phone backups leave Gas's storage out.** Shown by the library code and by the mark on simulator folders. Not tested
   by backing up and restoring an iPhone. After Erase, the library deletes the folder and makes it again without the
   mark until Gas is next launched (`RNCAsyncStorage.mm:510-518,859-877`; `expo/services/account.ts:192`).
6. **ACGME's sign-in in phone backups.** Nothing in Gas sets this; whether iOS backs up the web view's cookies is not
   known, so the draft does not mention it.
7. **What an uninstall leaves.** iOS behavior; not tested.
8. **Not directed at under 17.** Reused from v1. The App Store age rating is set in App Store Connect.
9. **"Gas does not sell or rent any data" and "Gas does not use those logs".** Owner commitments; code can only show
   the absence of such code.
10. **What Supabase Auth keeps.** Read in Supabase's public source on 23 December 2026
    (https://github.com/supabase/auth, branch `master`), not on gas-dev or gas-prod. `internal/models/sessions.go`: each
    session has times, `user_agent` and `ip`. `migrations/20220811173540_add_sessions_table.up.sql`: sessions go when the
    user is deleted. `internal/models/audit_log_entry.go`: each sign-in event is logged with the account ID and the email
    address, and also written to the table `auth.audit_log_entries` unless that is turned off. Nothing in Gas deletes
    that table's rows. **If it is on, email addresses stay in Gas's own database after an account is deleted, and the
    draft's §6 and §7 are not true.** Check Authentication, Audit Logs, "Write audit logs to the database" on gas-prod.
11. **Apple's own reports.** Apple can give developers crash reports and App Store usage figures from people who share
    analytics with developers. That is outside the App and the repository; the draft speaks only of what the App does.

Left out of the draft on purpose: the Siri inbox (no
Siri source is wired in this build, `expo/services/siriBridge.ts:18-19`), and a page per attending (U7.3, not built).

## 3. Deployed state (must match before the page goes live)

From the owner papers, not checked again on 23 December 2026: gas-dev has every migration of run 144, `delete-account`
v1 and `case-build` v12 (read 23 December 2026). The production build points at gas-prod (`expo/eas.json:50`), which
has none of Gas's migrations, functions or the Anthropic key (GAS2-PROD-2). The page is not
true for App Store users until gas-prod has them and `cron.job` there holds `gas-purge-delinked-usage`.

## 4. Other texts that do not match (not changed here)

- L-23's old finding, that the stores are in iCloud and computer backups: `ops/THREAT-MODEL.md:80` (and T18, `:40`, "exclusion from phone backups" open), the L-23 ledger row.
  Decision D-152 (31 December 2026) puts the cases into iPhone backups after all: the draft page and this paper must follow it (rows C-19, S-962).
- The AI consent says the text is sent "as you accepted it on the review screen" (`expo/content/aiConsent.ts:55`). Only
  Paste a plan has that screen. It also says "Never the original text", but text with nothing to remove is sent as
  written, and it does not name the setup names that are sent.
- The privacy text in the app says "Device backups and shared exports may retain data"
  (`expo/app/(tabs)/today/about.tsx:502`); the storage folder is marked to stay out of backups (§1).
- `ops/APPSTORE-LISTING.md` and `ops/release/APP-REVIEW-NOTES.md` were not checked against this draft.
