# App Store review notes, Gas 2.0 (ledger row L-10)

**Written:** 16 December 2026, against commit 6f86040. **Brought up to date:** 23 December 2026, against commit
cc94f33c. **App:** Gas: Anesthesia Companion, bundle
`app.rork.anesthassist-medical-suite`, App Store ID 6759681611.

## For the owner: where this goes and what to do first

1. **Where:** App Store Connect → Apps → Gas: Anesthesia Companion → the 2.0 version page → App Review Information →
   **Notes**. Paste everything inside the box in "Notes text" below, unchanged. It is 3,978 characters (App Store
   Connect allows 4,000), counted with Python `len()` on the text between the fences.
2. **Sign-In Information (same section):** Gas does not require sign-in, so "Sign-in required" can stay off. The Notes
   point the reviewer to a review address for the two things that need an account (AI suggestions and Delete account).
   Sign-in is a one-time code sent by email, so the reviewer must be able to read that mailbox. Fill:
   - User name: **[OWNER FILLS: reviewer test email address]**
   - Password: **[OWNER FILLS: how the reviewer reads the code, e.g. the password of that mailbox]**
   No session invents this account. If you give no review account, delete the last sentence of "HOW TO REVIEW" before
   pasting, and expect App Review to ask for one (5.1.1(v) deletion is behind sign-in).
3. **Before you submit** (each is an existing row or owner item, not new work):
   - **Privacy page (C-19, review F1, release blocker).** The live
     https://vparmar0312.github.io/Gas_Anesthesia_Assist_VP/privacy-policy.html is still the v1.0.0 text
     (`docs/privacy-policy.html:105` "Last updated: February 25, 2026"; `docs/privacy-policy.html:127` "never leaves your
     device"). The Notes describe 2.0 (email sign-in, AI, server usage records). Copy `ops/drafts/privacy-policy-2.0.html` over `docs/privacy-policy.html` first, or the
     Notes and the policy disagree.
   - **gas-prod (GAS2-PROD-2, L-27).** The production build profile points at gas-prod (`expo/eas.json`
     build.production), which has no migrations, functions or Anthropic key yet. Until it does, sign-in, AI suggestions
     and Delete account fail in the build the reviewer gets, and the review account cannot work.
   - **Sign-in email carries a code (GAS2-SMTP-1, GAS2-34).** The Notes say the email holds a one-time code. On gas-dev
     the sender and the code templates are set since 18 Dec 2026 (`ops/guides/SIGN-IN-SETUP.md`, Status); one sign-in on
     a phone is still to do (C-06a). gas-prod's email template has not been read: check that it sends the code, not only
     a link.
   - **Delete account on a device (C-08, TESTFLIGHT-REVIEW item 334).** Built, deployed to gas-dev (delete-account v1,
     smoke test GET 405 and bad token 401, `ops/HANDOFF.md`), not yet tried end to end with a throwaway account.
   - **Filing on the live ACGME site (D-31, GAS2-L17-1).** Filing has run only on the mock site. The Notes describe what
     the code does. The listing draft keeps filing out until a consenting resident has filed a real case; decide the same
     for the ACGME section of the Notes.
   - **What the AI consent card says.** It says the text goes "as you accepted it on the review screen"
     (`expo/content/aiConsent.ts:55`). A case's plan form has no review screen: Save cleans the notes, sends them and then
     says what was removed (`expo/app/case-plan.tsx:301-333`). The Notes say so. Change the card's words or add the step.
   - **Zero data retention.** The Notes repeat the consent text's line "Anthropic keeps no copy (zero data
     retention)" (`expo/content/aiConsent.ts:37-39,48`). D-67: Anthropic confirmed by phone on 14 Dec 2026; the written
     confirmation is still to come. If it does not arrive, change the line here and in the consent text together.
4. **Support and Privacy URL fields** on the App Information page: the same two URLs as at the end of the Notes.

## Notes text (paste this)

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

## Evidence for each statement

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
