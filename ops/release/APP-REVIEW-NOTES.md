# App Store review notes, Gas 2.0 (ledger row L-10)

**Written:** 16 December 2026, against commit 6f86040. **App:** Gas: Anesthesia Companion, bundle
`app.rork.anesthassist-medical-suite`, App Store ID 6759681611.

## For the owner: where this goes and what to do first

1. **Where:** App Store Connect → Apps → Gas: Anesthesia Companion → the 2.0 version page → App Review Information →
   **Notes**. Paste everything inside the box in "Notes text" below, unchanged. It is 3,162 characters (App Store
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
     https://vparmar0312.github.io/Gas_Anesthesia_Assist_VP/privacy-policy.html is still the v1.0.0 text (`docs/privacy-policy.html:105`
     "Last updated: February 25, 2026"; `:127` "never leaves your device"). The Notes describe 2.0 (email sign-in, AI,
     server usage records). Copy `ops/drafts/privacy-policy-2.0.html` over `docs/privacy-policy.html` first, or the
     Notes and the policy disagree.
   - **gas-prod (GAS2-PROD-2, L-27).** The production build profile points at gas-prod (`expo/eas.json`
     build.production), which has no migrations, functions or Anthropic key yet. Until it does, sign-in, AI suggestions
     and Delete account fail in the build the reviewer gets, and the review account cannot work.
   - **Sign-in email carries a code (GAS2-SMTP-1, GAS2-34).** The Notes say the email holds a one-time code; check that
     gas-prod's email template sends the code, not only a link.
   - **Delete account on a device (C-08, TESTFLIGHT-REVIEW item 334).** Built, deployed to gas-dev (delete-account v1,
     smoke test GET 405 and bad token 401, `ops/HANDOFF.md`), not yet tried end to end with a throwaway account.
   - **Zero data retention.** The Notes repeat the consent text's line "Anthropic keeps no copy (zero data
     retention)" (`expo/content/aiConsent.ts:37-39,48`). D-67: Anthropic confirmed by phone on 14 Dec 2026; the written
     confirmation is still to come. If it does not arrive, change the line here and in the consent text together.
4. **Support and Privacy URL fields** on the App Information page: the same two URLs as at the end of the Notes.

## Notes text (paste this)

```text
Gas: Anesthesia Companion 2.0. Notes for App Review

WHO IT IS FOR
A reference, checklist and case-logging app for anesthesia students, residents and anesthesiologists. Not for patients. About says: "For trained anesthesia professionals." Free: no purchases, ads, analytics or tracking.

CLINICAL CONTENT (1.4.1, 1.4.2)
Gas gives reference information; the clinician decides. Drug entries, crisis protocols and reference pages are linked to the labels (DailyMed), guidelines (ASA, ASRA, MHAUS, AHA and others, with year) and textbooks (edition and chapter) they rest on. Calculators show formula and inputs. Dose figures are arithmetic on the weight the clinician enters, with the formula shown: reference values, not orders. Weight-based doses were already in version 1.0.0 on the App Store; 2.0 keeps them and adds cited content. About reminds users that every number supports their own judgment and their institution's policy.

NO PATIENT DATA
No screen has a field for a patient name, record number or birth date. Cases, the log and notes stay on the phone. When a plan is pasted, Gas removes identifiers on the device and shows what it removed before anything is kept or sent; the server checks again and refuses text that still holds one.

AI SUGGESTIONS (5.1.2(i))
Optional. In Plan > Paste a plan, Gas can ask Anthropic's Claude API to fill case-log fields and a checklist from the cleaned plan. Nothing is sent until the user taps "Allow suggestions" on a card that says what is sent, where it goes and what is kept. It needs an account and can be withdrawn in Preferences. AI-made items are marked "Suggested" until accepted. Gas's server keeps no copy of the text, only a usage record (time, model, size, cost) for the spending limit; Anthropic keeps no copy (zero data retention). There is no dictation or audio.

ACCOUNT (5.1.1(v))
Optional; everything except AI suggestions works without it. Sign-in uses a one-time code emailed to the address entered; there is no password. To delete: Today > Preferences, backups & about > You > Account; once signed in, Delete account. This deletes the sign-in account and profile on the server.

ACGME CASE LOG TAB
Residents log their cases with the ACGME. Gas shows ACGME's own website in a tab. The resident signs in on ACGME's page; Gas never sees the password and the session stays on the phone. Gas fills ACGME's case form and submits only when the resident taps Submit in Gas after checking a match card (or Submit all for cases already checked), then reads the page back to confirm. Gas is not affiliated with ACGME. Filing needs the resident's own ACGME account; without one, the tab shows ACGME's sign-in page.

HOW TO REVIEW
No sign-in needed for: Today; OR (crisis cards and tools); Library (drugs, calculators, references); Log; Plan > Paste a plan with any made-up text (identifier removal runs offline). For AI suggestions and Delete account, sign in with the review address in Sign-In Information.

Support: https://vparmar0312.github.io/Gas_Anesthesia_Assist_VP/support.html
Privacy: https://vparmar0312.github.io/Gas_Anesthesia_Assist_VP/privacy-policy.html
Contact: apeironresearch01@gmail.com
```

## Evidence for each statement

| Notes statement | Source in the repository |
|---|---|
| Audience; not for patients; "For trained anesthesia professionals." | `expo/app/(tabs)/today/about.tsx:488-491`; privacy draft §11 |
| Free; no purchases, ads, analytics or tracking | D-03; `expo/package.json` dependencies (no analytics, ads or crash SDK); `ops/drafts/privacy-policy-2.0.html` §4-5 |
| Reference, the clinician decides; judgment reminder in About | `expo/content/judgment.ts` (L-09), shown at `about.tsx:492`; D-05; `ops/REGULATORY.md` §1 (1.4.1) and §3 |
| Sources: labels, guidelines with year, textbooks by edition and chapter | `expo/content/sources.ts` (each source has title, version, URL or textbook citation, scope, checked date); `expo/content/validate.ts:14-49` (orphan citations and incomplete source records fail `npm run content:check`); `expo/content/crisisV1Sources.ts` (each v1 crisis protocol's sources); `expo/content/drugs.ts` (`source`, DailyMed `url` per drug) |
| Calculators show formula and inputs | `expo/content/validate.ts:60` ("missing tool scope/formula" fails the check); `ops/REGULATORY.md` §3 rule 1 |
| Dose arithmetic on clinician-entered weight, formula shown; doses were in 1.0.0 | D-12, D-14; `expo/app/appstore/pediatric.tsx:142-151` (mg/kg shown beside each dose); `ops/REGULATORY.md` §2 dose row (1.4.2) |
| No field for patient identifiers; data stays on the phone | D-07; privacy draft §2 and §4 |
| On-device identifier removal shown before keeping or sending; server refuses | `expo/utils/deidentify.ts:619,738`; `expo/features/DeidReview.tsx`; `supabase/functions/_shared/request.ts:119-120` (422 "identifiers found") |
| AI: Plan > Paste a plan; Anthropic's Claude API; "Allow suggestions" card with what is sent, where, what is kept | `expo/app/(tabs)/plan.tsx:168-172`; `expo/app/paste-plan.tsx:210`; `expo/features/AiAsk.tsx:28-46`; `expo/content/aiConsent.ts:47-61` |
| Needs an account; withdraw in Preferences | `AiAsk.tsx:49-66`; `aiConsent.ts:163` `withdraw`; `about.tsx:229-233` (AiConsent under "Privacy & suggestions") |
| "Suggested" marker | D-51; `expo/components/flow/model.ts`, `expo/features/case/CasePage.tsx` |
| Server keeps only a usage record; Anthropic zero data retention | `aiConsent.ts:47-48`; `supabase/migrations/20261209190000_profiles_ai_usage.sql:15-26` (no text column); D-67 |
| No dictation or audio in 2.0 | D-82; `expo/content/dictation.ts` `DICTATION_ENABLED`; `plan.tsx:173-174`; privacy draft §3 (no microphone access) |
| Account optional; emailed one-time code; no password | `expo/content/account.ts:1-6,29-32`; `expo/app/account.tsx:170-171` ("Optional. Everything on this phone works without it.") |
| Delete account path and effect | `today/index.tsx:533-535` → `about.tsx:87,173-177` → `expo/app/account.tsx:93`; `expo/content/account.ts:101-118`; `supabase/functions/_shared/deleteAccount.ts:26-40` |
| ACGME tab: ACGME's own site; password never seen; session on the phone | D-13; `expo/features/filing/AcgmeTab.tsx:1-31` (top-level navigation only on *.acgme.org) |
| Submit only on the resident's tap after a match card; Submit all for checked cases; read-back | D-13, D-39, D-72; `expo/content/acgme/submitGate.ts:1-6` |
| Support and contact | `docs/support.html:108`; D-69 |

Not in the Notes on purpose: Gas 2.0 withholds nothing from 1.0.0 (D-12), so there is no "withheld outputs" list;
`ops/REGULATORY.md` §3 rule 5 predates D-12. Six of the 664 library entries have an empty sources list
(`infusion`, `dilution`, `ventilation`, `dose-volume`, `percent`, `units`), all unit arithmetic; the three clinical
pages that had none (`hemorrhage`, `pediatric`, `cardiac-labs`) cite textbook chapters since L-10a (run 142;
`expo/tests/library-sources.test.ts`).
