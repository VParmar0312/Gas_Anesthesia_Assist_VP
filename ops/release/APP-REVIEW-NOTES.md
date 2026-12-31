# The App Store release of Gas 2.0: notes, listing, candidate, recovery

Bundle `app.rork.anesthassist-medical-suite`, App Store ID 6759681611. Everything one needs at Submit for Review except the drafts in `ops/drafts/`
(policy, privacy label, listing text) and the open security steps in `ops/release/SECURITY-PRIVACY-CHECKLIST.md`. The steps in order:
`ops/prompts/ULTRACODE-PROGRAM.md` section 8. The Notes text was checked against commit cc94f33c on 23 December 2026: read it again at the release.
Only the owner uploads, submits or releases.

## 1. Before you submit

Where the Notes go: App Store Connect, Gas, the 2.0 version page, App Review Information, **Notes**: everything inside the box below, unchanged. It is
3,978 characters; the limit is 4,000. "Sign-in required" stays off. For the review of suggestions and Delete account the reviewer needs an
account and must be able to read its mailbox:

- User name: **[OWNER FILLS: reviewer test email address]**
- Password: **[OWNER FILLS: how the reviewer reads the code, e.g. the password of that mailbox]**

No session invents this account. Without one, delete the last sentence of "HOW TO REVIEW" and expect Apple to ask (5.1.1(v)). The Support and
Privacy fields on the App Information page are the two addresses at the end of the Notes.

| What must be true first | Row |
|---|---|
| **The privacy page is the 2.0 text.** The live one is v1.0.0 and says data "never leaves your device". Copy `ops/drafts/privacy-policy-2.0.html` over `docs/privacy-policy.html`, set the date | C-19 |
| **gas-prod works** (`ops/guides/GAS-PROD-SETUP.md`), or sign-in, suggestions and Delete account fail for the reviewer | L-27 |
| The sign-in email carries a code, on gas-prod too; one sign-in done on a phone | C-06a, C-32 |
| Delete account tried on a phone with a throwaway address (phone pack, step 12) | C-08 |
| **The build chosen is a production build** with updates off (phone pack, item 463) | L-34 |
| Filing on the live ACGME site has run only on the mock site. The listing leaves filing out until a consenting resident has filed a real case; decide the same for the ACGME part of the Notes | row D-31 |
| The AI card says the text goes "as you accepted it on the review screen"; a case's plan form has no such screen. Change the card or the form (question 9 of `ops/FOR-REVIEW.md`) | S-549 |
| "Anthropic keeps no copy (zero data retention)": confirmed by phone, not yet in writing (D-67). If it does not arrive, change this line and `expo/content/aiConsent.ts` together | C-24 |
| The stronger AI model is measured (D-160, unit C5.8) and the Notes still say what is sent | T-C5.8 |
| Phone backups hold the cases once S-962 is built (D-152). Then the policy says so, and guideline 5.1.3(ii), no personal health information in iCloud, rests on D-07: no field for a patient identifier | S-962, L-23 |
| The guidelines are read again on the day. On 16 December 2026: 1.4.1, 5.1.1(v) and 5.1.2(i) met, 4.8 not applicable; to mend 2.3.7 (listing), 5.1.2 (label), 5.1.1(i) (policy link). 5.2.2 (ACGME) is with the owner, materials prepared (D-92) | L-11 |
| Dose for a typed weight stays off (S-098). Guideline 1.4.2 wants dose calculators from an approved source; a store build cannot turn it on. Settle that before it is ever turned on | D-109 |

## 2. Notes text (paste this)

```text
Gas: Anesthesia Companion 2.0. Notes for App Review

WHO IT IS FOR
Reference, checklists and case logging for anesthesia students, residents and anesthesiologists. Not for patients. Free: no purchases, ads, analytics or tracking.

CLINICAL CONTENT (1.4.1, 1.4.2)
Gas gives reference information; the clinician decides. Drug entries, crisis protocols and reference pages link to the labels (DailyMed), guidelines (ASA, ASRA, MHAUS, AHA and others) and textbooks they rest on. Calculators show formula and inputs. Weight-based doses are arithmetic on the weight the clinician enters, with the mg/kg shown: reference values, not orders. Version 1.0.0 on the App Store already had weight-based doses. About tells users to check every number against the patient and their institution's policy.

NO PATIENT DATA
No screen has a field for a patient name, record number or birth date. Cases, the log and notes are kept on the phone, not on Gas's server. They leave it when the user exports, prints or copies them, files a case or allows AI suggestions (cleaned plan text). Gas looks for identifiers on the device and removes those it finds. Paste a plan shows what it removed before a case is made or anything is sent; a case's plan form shows it after Save. The check can miss one; the server checks again and refuses text in which it finds one. A half-typed note is kept on the phone as a cleaned copy, to reopen that day.

AI SUGGESTIONS (5.1.2(i))
Optional. Gas can ask Anthropic's Claude API to suggest case-log fields and checklist items from the cleaned plan, which can include attending names the user saved. Nothing goes to the AI until the user taps "Allow suggestions" on a card that says what is sent, where and what is kept (Plan > Paste a plan, enter text, tap Suggestions). It needs an account and can be stopped in Preferences. AI-made items are marked "Suggested" on the case. Gas's server keeps no copy of the text, only usage records (time, model, size, cost) for the spending limit; Anthropic keeps no copy (zero data retention). Gas records no audio.

ACCOUNT (5.1.1(v))
Optional; everything except AI suggestions works without it. Sign-in uses a one-time code emailed to the address entered; there is no password. To delete: Today > Preferences, backups & about > You > Account; once signed in, Delete account. This deletes the sign-in account and profile on the server, with a choice to erase Gas's data on the phone too. Usage records are unlinked, then deleted after midnight UTC.

ACGME CASE LOG TAB
Gas shows ACGME's own website in a tab. The resident signs in there; Gas does not read the password and keeps the session on the phone. The first time, the resident opens ACGME's case form and points Gas to it. Gas fills the form and submits only when the resident taps Submit in Gas under a match card, or Submit all, which files the ready cases in turn and stops at one that does not match. It marks a case filed only after finding it on the resident's ACGME case list. Gas is not affiliated with ACGME. Without an ACGME account, the tab shows ACGME's sign-in page.

REMINDERS, BACKUP, CALENDAR
Two local notifications, off until turned on: cases ready to file and cases to log. They show a count, no case details. No push. "Back up Gas" makes one unencrypted file and opens the share sheet. If the user connects a calendar link (Log > More > Rotation schedule), the phone reads it directly.

HOW TO REVIEW
No sign-in needed for: Today; OR (crisis cards and tools); Library (drugs, calculators, references); Log; Plan > Paste a plan with made-up text. If the device has a passcode, personal screens (Log, Paste a plan, Account) may ask for Face ID or the passcode. For AI suggestions and Delete account, sign in with the review address in Sign-In Information.

Support: https://vparmar0312.github.io/Gas_Anesthesia_Assist_VP/support.html
Privacy: https://vparmar0312.github.io/Gas_Anesthesia_Assist_VP/privacy-policy.html
Contact: apeironresearch01@gmail.com
```

## 3. Evidence for each statement

Paths are from the repository root; `…/about.tsx` is `expo/app/(tabs)/today/about.tsx`. Lines are at cc94f33c.

| Notes statement | Source in the repository |
|---|---|
| Audience; not for patients | `…/about.tsx:750-753`; privacy draft §11 |
| Free; no purchases, ads, analytics or tracking | D-03; `expo/package.json` dependencies (no analytics, ads or crash SDK); `ops/drafts/privacy-policy-2.0.html` §4-5 |
| Reference, the clinician decides; judgment reminder in About | `expo/content/judgment.ts:6-7` (L-09), shown at `…/about.tsx:754`; D-05; `ops/REGULATORY.md` §1 (1.4.1) and §3 |
| Sources: labels, guidelines with year, textbooks by edition and chapter | `expo/content/sources.ts` (each source has title, version, URL or textbook citation, scope, checked date); `expo/content/validate.ts:14-50` (orphan citations and incomplete source records fail `npm run content:check`); `expo/content/crisisV1Sources.ts` (each v1 crisis protocol's sources); `expo/content/drugs.ts` (`source` per drug) |
| Calculators show formula and inputs | `expo/content/validate.ts:58-60` ("missing tool scope/formula" fails the check); v1 calculators: `expo/app/appstore/calculators.tsx:220-226`; `ops/REGULATORY.md` §3 rule 1 |
| Weight-based dose arithmetic on the entered weight, mg/kg shown; 1.0.0 had such doses | D-12, D-14; `expo/app/appstore/pediatric.tsx:171-202` (mg/kg shown beside each dose); `ops/REGULATORY.md` §2 dose row (1.4.2) |
| No field for patient identifiers | D-07; privacy draft §4 |
| Kept on the phone; leaves by export, print, copy, filing or AI suggestions | `expo/services/data.ts:491-521`; `expo/services/export.ts:8-38`; `expo/features/ExportCases.tsx:102` (print); `expo/features/case/CasePlanNote.tsx:36` and `expo/features/filing/CopyFields.tsx:105` (copy); `expo/content/ai/caseBuildCall.ts:91-95`; `…/about.tsx:498-514` |
| On-device identifier removal; Paste a plan shows it before a case is made or anything is sent | `expo/utils/deidentify.ts:982,1163`; `expo/features/capture/CaptureSheet.tsx:441-449` (the first tap stops while something was removed), `:641-646` ("Looks right"), `:870-909` (what was removed); test `identifiers-s498.test.ts` |
| A case's plan form shows it after Save | `expo/app/case-plan.tsx:301-333` (cleaned on Save, sent if allowed, then "Removed on this phone") |
| The check can miss one | S-460; `ops/THREAT-MODEL.md` T1 and T22 |
| Server checks again and refuses | `supabase/functions/_shared/request.ts:149-152` (422 "identifiers found"). gas-dev runs an older copy of the rules (GAS2-S6-5) |
| Half-typed note: a cleaned copy, for that day | S-346; `expo/services/captureNote.ts:1-8,43-54`; test `capture-note-s5-1.test.ts`. This copy is written before anyone has reviewed it. After midnight it is removed when Gas next opens |
| AI: Plan > Paste a plan > Suggestions; Anthropic's Claude API; "Allow suggestions" card with what is sent, where, what is kept | `expo/app/(tabs)/plan/index.tsx:281-284`; `CaptureSheet.tsx:821-830,673-686`; `expo/features/AiAsk.tsx:29-50`; `expo/content/aiConsent.ts:47-61` |
| Needs an account; withdraw in Preferences | `expo/services/caseBuild.ts:33-40`; `AiAsk.tsx:58-66`; `aiConsent.ts:163` `withdraw`; `expo/features/AiConsent.tsx:49-55` ("Stop sending"), shown at `…/about.tsx:497`; also `CaptureSheet.tsx:687-695` |
| "Suggested" marker on the case | D-51; `expo/content/caseWorkspace.ts:1648-1660` (a field keeps it until it is changed or undone); `expo/components/flow/model.ts:14`, `expo/features/case/CaseSuggestions.tsx:48-62` |
| Attending names the user saved can be in the text | `expo/content/ai/caseBuildCall.ts:57-81`; `supabase/functions/_shared/request.ts:151,184` |
| Server keeps only usage records (up to three for one suggestion, `supabase/functions/_shared/attempts.ts:15-18`); Anthropic zero data retention | `aiConsent.ts:47-48`; `supabase/migrations/20261209190000_profiles_ai_usage.sql:15-26` (no text column); D-67 |
| Gas records no audio | D-82; `expo/content/dictation.ts` `DICTATION_ENABLED`; `plan/index.tsx:297-303`; privacy draft §3 (no microphone access) |
| Account optional; emailed one-time code; no password | `expo/content/account.ts:1-6,29-32`; `expo/app/account.tsx:171` ("Optional. Everything on this phone works without it."), `:178-181` |
| Delete account path and effect; the choice to erase the phone | `expo/app/(tabs)/today/index.tsx:694-698` → `…/about.tsx:272,408-417` → `account.tsx:91-163`; `expo/content/account.ts:101-118`; `supabase/functions/_shared/deleteAccount.ts:27-41`; tests `delete-account-server.test.ts`, `account-delete.test.ts` |
| Usage records unlinked, then deleted after midnight UTC | `expo/content/account.ts:104-105`; `supabase/migrations/20261215120000_ai_usage_kept_on_account_delete.sql`; `supabase/migrations/20261216100000_purge_delinked_usage.sql:16-18,33` (needs the scheduled job on gas-prod) |
| ACGME tab: ACGME's own site; password not read; session on the phone | D-13; `expo/features/filing/AcgmeTab.tsx:1-8` (top-level navigation only on *.acgme.org); `expo/content/acgme/fillScript.ts:209` (every script stops on a page with a password field); test `filing-safety.test.ts:74` |
| The first time, the resident points Gas to the form | `fillScript.ts:23-31` (no form address ships in the app); `expo/app/file/[id].tsx:885-899`; `expo/content/acgme/learnedSite.ts:91-114`; test `filing-safety.test.ts:89` |
| Submit only on the resident's tap under a match card; Submit all files the ready cases, whose match cards the resident need not see one by one | D-13, D-39, D-72; `expo/content/acgme/submitGate.ts:1-6`; `expo/content/acgme/filingRun.ts:7-9,53-64` |
| Filed only after the case is found on the ACGME case list | `file/[id].tsx:8,994-1000` |
| Two optional local reminders, off until turned on, counts only, no push | `expo/content/acgme/filingReminder.ts:39-41,81-85`; `expo/content/shiftReminder.ts:2-5,46-51`; `expo/features/FilingReminder.tsx:55-96,250-258,303-311`; `expo/app.config.ts:19-20,42`; tests `shift-reminder-s099.test.ts:101,107`, `filing-reminder.test.ts` |
| Backup: one unencrypted file through the share sheet | `expo/services/backup.ts:47-48,157-163`; `…/about.tsx:532-545` |
| Calendar link read by the phone directly | `expo/services/scheduleFeedCore.ts:6-10,139`; `expo/features/schedule/ConnectSchedule.tsx:28-88`; `expo/app/(tabs)/log/index.tsx:161-164` |
| Face ID or passcode before Log, Paste a plan and Account | B-14; `expo/content/appLock.ts:16,55-69`; test `app-lock.test.ts:19` |
| Support and contact | `docs/support.html:108`; D-69 |

Not in the Notes on purpose: Gas 2.0 withholds nothing from 1.0.0 (D-12), so there is no "withheld outputs" list;
`ops/REGULATORY.md` §3 rule 5 predates D-12. Six library entries have an empty sources list
(`infusion`, `dilution`, `ventilation`, `dose-volume`, `percent`, `units`), all unit arithmetic
(`expo/tests/library-sources.test.ts:19`); the three clinical pages that had none (`hemorrhage`, `pediatric`,
`cardiac-labs`) cite textbook chapters since L-10a (run 142).

Also not in the Notes, for the owner to know: the feedback form (on GitHub) and source links open in the browser
(`expo/content/feedback.ts:91-100`; `expo/components/ui/CitationPanel.tsx:27,72`); a request for suggestions that could not
be sent waits on the phone and is tried again (`expo/content/caseWorkspace.ts:1662-1664`); "Already on ACGME" marks a case
by the resident's word (S-351); "Use ACGME's spelling" changes a field on ACGME's form after one tap and never submits
(S-360); totals from ACGME are typed by the resident and never read from or sent to ACGME (S-354).

## 4. The listing

The live page as read on 16 December 2026 (v1.0.0): Education, free, 16+, 34.4 MB, iOS 15.1, English, 5.0 from 2 ratings. New text:
`ops/drafts/appstore-listing-2.0.md`. What must change:

1. **Privacy label (L-13).** It says "Data Not Collected". 2.0 sends an email address and an account id at sign-in, and usage records for suggestions
   (`ops/drafts/app-privacy-label-2.0.md`).
2. **Description.** It calls the app "AnesthAssist" and says nothing about filing, suggestions (optional, cleaned text, account), the case page, Today or
   Plan. Check "80+ drugs" and "15+ protocols" before keeping them.
3. **Privacy policy link:** the page of section 1, once it is the 2.0 text.
4. **Support address:** not on the public page; look in App Store Connect (L-14).
5. **Accessibility labels:** none declared. Declare only what was checked on a phone (S-013).
6. **Screenshots:** all v1. New sets from the release build.
7. **iOS:** 2.0 needs 16.4, so phones on 15.1 to 16.3 keep v1.0.0. Apple shows this by itself.
8. **Copyright line** "© Medical Design Collective Inc." while the seller is Viren Parmar: the owner confirms the holder.

## 5. The candidate and the last working version

Write both down privately before anyone gets the build. Counts and invented fixtures only: no case text, no credentials, no real screenshots.

| Record | Candidate | Last working version |
|---|---|---|
| Commit, build number, app version, EAS build id | | |
| Channel, bundle ID, profile and server, read on the phone (About Gas) | | |
| Function commit, deployed version, prompt version, migrations applied | | |
| Stored formats read and written; backup tried; iOS of the test phone | | |
| Upgrade and cold start result; the owner's go or hold, with the time in UTC | | |

- Run the checks of `ops/HANDOFF.md` section 3 on this exact commit. Try an invented week after upgrading in place from the previous signed version,
  and apart from that on a clean install. Never delete the only copy of a log.
- Include: a save cut short, an old edit, a start without network, the lock, a refused permission, midnight, a filing left half way.
- The `.dev` app cannot prove an upgrade. A changed candidate repeats the checks it touches. A green test is never permission to release.

## 6. If it goes wrong

**Stop at once for:** private text exposed; a case missing, doubled or edited in the wrong place; a submission nobody is sure of; a clinical number
shown or computed wrongly; a crisis page that does not open; a crash at start; no way to recover on the phone. Write down the first bad build, the last
good one, the shortest way to show the fault with invented data, and tell the owner.

| Failure | First | Before going on |
|---|---|---|
| Stored cases or the move from an old version | Keep the installation as it is, stop writing, never reset first; copies stay on the phone | Shown again with invented data; case by case the same in every store after a restart |
| ACGME, unsure whether it went | No more submits. The resident looks at the case list first; a timeout proves nothing | Exactly one row with that label and date; retry only the status on the phone |
| A clinical number | Name the screens and versions; an attending and D-52 | A cited Corrections line if it changed, and tests of the sum and the display |
| Server | Keep the offline paths; find the exact function and schema pair; the owner decides | The function tried with both app versions; migrations only added; never roll back user data to roll back code |
| The app | Keep the last good test build; a small fix on a branch from the known commit | The upgrade and the touched flows again; the signed build checked |

**Recover forward.** Taking a commit back does not remove an app from phones. Send a corrected build with a higher build number on the same record; for the public
app the owner can pause a phased release. An older TestFlight build only on data you can lose, after proving that it reads the new format. An update over
the air repairs no native or stored-data change. Never rewrite `main`, never reuse a build number. Gas keeps a previous copy of each stored key, not one
picture of everything: do not restore a single key by hand, it can bring back a duplicate or erase the only proof of an earlier submission. Close it when the owner has
recorded the versions, the check, what is still limited and the date, and a test holds the fault.
