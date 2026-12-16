# Competitive parity matrix: Gas 2.0

**Written:** 28 November 2026 (Phase 0, row 0.1). **Primary benchmark:** Capnolog. Every cell about another product
comes from that product's own page or store listing, opened on 28 November 2026 (sources at the end, numbered
[S1]–[S16]). Where a product's own pages disagree with each other, both are given.

**Two Gas baselines.** "Gas today" has two values, because `main` was restored on 28 Nov 2026 to the 25 Feb 2026
snapshot (`5ca7f5b`, the App Store v1.0.0 build), while the September refurbishment lives on
`backup/pre-appstore-rollback` (`f7e8916`, app in `expo/`). Written as **main** / **refurb**. Which one 2.0 builds on is
owner question GAS2-01 (`ops/OWNER-REVIEW.md`).

**Phase** is the Gas 2.0 ledger phase that closes the gap (`ops/PLAN.md`). "Beyond" marks rows where Gas 2.0 aims past
every product reviewed.

---

## 1. Logging a case

| Feature | Capnolog | Others | Gas today (main / refurb) | Gas 2.0 target | Phase |
|---|---|---|---|---|---|
| Routine case in two taps; partial case saved and finished later ("To finish") | Yes [S2][S3] | Anesto: say or type a case, "Log Case" [S11]; ACGME app: full form by hand [S10] | Full form / progressive form with validated facts | Two taps from a template or last case; partial cases with a "will count" indicator per ACGME category | D |
| Fields match ACGME's anesthesia form (Case ID, date, case year, age band of five, site, attending, life-threatening pathology, difficult airway, ASA 1–6 + E, anesthesia type, airway, procedure category, vascular access, monitoring, neuraxial and block sites; Procedures vs Pain body) | Yes; field guide read from the live form July 2026 [S6] | ACGME app is the form [S10] | No: free categories, "Total 600" counter / age in months, experience-specific minimums | Field model 1:1 with the ACGME form, versioned (`ACGME-RULES.md` §3) | D |
| Templates ("OB epidural", "C-section", "Cardiac CPB") and "same block again" | Yes [S3][S7] | Anesto: "copy it in one tap" [S11] | No / no | Templates, copy-last, same-block-again; program-shared templates (F) | D |
| Voice entry parsed on the phone | Yes, on-device speech and parse [S3][S8] | Anesto: text read by Anthropic Claude, voice by Groq, opt-in [S11] | No / no | On-device speech (iOS Speech framework) and on-device rules parse first; LLM parse only after de-identification and consent (E) | E |
| Home Screen log widget; Lock Screen note widget | Yes [S7] | Anesto: widget, Siri, Control Center, Action Button [S11] | No / no | Widget, Siri Shortcut "log my last case", Live Activity case timer: evaluated in Phase K | K |
| Rotation-aware form (block schedule of 13 blocks; form leads with the rotation's techniques; learns usual technique, site, attending after 3 cases) | Yes [S3][S7] | Follie tracks rotation [S13] | No / no | Same, plus calendar import (ICS) and rotation pace hints | D |
| Reminders to log | Yes, daily or weekly [S7] | — | No / no | End-of-shift reminder tied to the day's planned cases | D |
| Private complications and M&M / research / teaching tags, never sent to ACGME | Yes [S7] | Anesto: unintended events and outcomes [S11] | No / no | Same (catalog K48) | D |
| Private case note never exported | Yes [S2] | — | Free-text notes field (identifier risk) / notes with warning | Private note, on-device only, identifier check before save | D |
| Attendings, surgeons, rooms lists; "exact name the ACGME form expects" | Yes [S7] | — | No / no | Same; ACGME attending name mapping per site | D |
| Undo, recover deleted (30 days in Anesto) | Recover deleted [S7] | Anesto: undo, 30-day restore [S11] | Delete only / delete + undo | Undo and 30-day trash | D |

## 2. ACGME filing

| Feature | Capnolog | Others | Gas today (main / refurb) | Gas 2.0 target | Phase |
|---|---|---|---|---|---|
| ACGME's own page opened in-app, filled from the log | Yes, iPhone and Android, anesthesiology and neurosurgery [S4] | Anesto: fills the form [S11]; Case Log Helper (Chrome): fills a streamlined form [S14] | No / no | Yes, in an in-app web view (ADR-001) | D |
| Resident checks the filled form and presses Submit; app never presses Submit | Yes: "Capnolog never presses Submit" [S4] | **Anesto presses Submit itself** ("fills in the form, sends it") [S11]; Case Log Helper: "Fill and Submit" button [S14] | — | Resident presses Submit, every time (owner decision) | D |
| Field-by-field match card before Submit ("All 12 match", "1 to set", "1 to check", "Show me") | Yes [S4] | — | — | Same, plus read-back after fill of every field (ADR-001 §4) | D |
| Case marked filed only after ACGME has it | Yes [S4] | Anesto: "checks that it landed" [S11] | — | Filed only after read-back from ACGME's own list; the status is always true (ADR-001 §6) | D |
| Batch filing ("Filing 1 of 3", skip case) | Yes [S4] | DermLog extension: batch fill, user clicks Submit [S15] | — | Same | D |
| Sign in once on ACGME's page; session in the iPhone Keychain; no password stored by the app | Yes [S4][S16] | Anesto: sign in on ACGME's page, never sees the password [S11] | — | Same; ACGME's own session or iOS Keychain only (owner decision) | D |
| Import the resident's ACGME list and reconcile: "Needs resolution", "New from ACGME", "Already in your log" | Yes, read back on the phone [S4] | Anesto: imports ACGME totals only [S11][S12] | — | Same three states plus field-level diff; never edits or deletes an ACGME entry | D |
| Training-year mismatch warnings ("Fix my year" / "See the cases") | Yes [S7] | — | — | Same | D |
| Desktop browser extension paired by one-time code | **Retired**: help page says the extension is retired and there is no filing from a computer [S4]; Chrome listing v1.7.0 (15 Nov 2026) only shows a "moved to the app" notice [S15]; the App Store listing still mentions it [S16] | Case Log Helper v0.5 (Apr 2025, 548 users) [S14]; Anesto ACGME Case Log Sync (Chrome) [S15 related] | — | Optional; specified (ADR-001 §8), built only if residents ask for it after phone filing ships | D (spec) / K |
| Resident's own computer-use agent files from an exportable queue | No | No | — | Specified (ADR-001 §9); built only if the owner approves (GAS2-04) | D (spec) |
| Free filing | Free for residents and fellows in training, no case limit [S4][S5] (an older listing said 50 free filings, then $59.99/year; superseded) | Anesto: free for residents and fellows [S11] | — | Free (owner decision) | — |

## 3. Planning tonight, logging tomorrow

| Feature | Capnolog | Others | Gas today (main / refurb) | Gas 2.0 target | Phase |
|---|---|---|---|---|---|
| Paste tomorrow's OR board; one plan per case; one-tap log after the case; "Log all ready" | Yes [S3][S7] | Anesto: "Plan tomorrow tonight", cards with surgeon preferences [S11] | No / no | Same | D |
| Program console publishes the OR board to residents' phones | Yes (Program Console; board stored server-side with staff names, scanned for patient-shaped text) [S5][S8] | — | No / no | Program side (I) | I |
| Patient details in the plan kept in an encrypted block, erased on logging | Yes: history and diagnosis encrypted on the phone, erased when logged; free-text procedure kept [S7] | — | — | Stronger: no patient field at all; pasted text de-identified on device before it is kept (ADR-002) | E |
| "Apply my usual drugs" (five drug lines learned from past plans); "Use this patient's last anesthetic" | Yes [S3][S7] | — | — | Usual drugs, yes; prior-anesthetic copy only without identifiers | E |
| Paste-to-plan: structured extraction to ACGME draft, private log, to-do list, pre-filled calculators, risk scores, MS MAIDS checklist, 2–5 guidelines or papers with real links | No (planner, not extraction to calculators and literature) | Follie: on-device "Anesthetic plan generator" from 8 pages of patient data, 620 procedures [S13]; Follie Network answers questions [S13] | No / no | **Beyond**: the signature feature, with a 50-case synthetic golden set and per-field accuracy before release | E |
| Share a plan with a co-resident (end-to-end, keys verified in person) | Yes, "in development" for some parts [S7] | — | — | Evaluate after F (K) | K |

## 4. Progress against minimums

| Feature | Capnolog | Others | Gas today (main / refurb) | Gas 2.0 target | Phase |
|---|---|---|---|---|---|
| Every ACGME minimum, nested categories counted the ACGME way (<12 y ⊃ <3 y ⊃ <3 mo; cardiac ⊃ CPB) | Yes [S1][S6] | Anesto: yes [S12]; ACGME app: partly [S12] | **Wrong on main**: "Total Cases 600", "Difficult intubations 20", "Arterial lines 40", "ICU months 4" and other non-ACGME rows (`mocks/acgmeRequirements.ts`); refurb: experience-specific minimums, no 600 total | Exactly the 2026 PR 4.4.b–c minimums (`ACGME-RULES.md` §2), with the citation on screen | D |
| National average beside each minimum | Yes ("from the ACGME's published report") [S6][S7] | Anesto: no [S12] | No / no | Yes, once the ACGME national report is obtained and cited (row D-ACGME-national) | D |
| Pace and forecast to graduation; deficits sorted first; residency vs this year | Yes [S7] | Anesto: pace to graduate [S11] | No / no | Same, plus rotation-aware "what to ask for this block" | D |
| Edit a target the program sets differently, badged as differing | Yes [S7] | — | No / no | Same | D |
| Starting totals from a prior ACGME export | Yes [S7] | Anesto: one tap brings in ACGME totals [S11] | No / no | Yes, through reconciliation import | D |
| Fellowship minimums (cardiothoracic, pediatric, OB, critical care, regional, pain) | Yes, switches table [S7] | Anesto: cardiothoracic fellows, TEE log [S11] | No / no | Residency first; fellowship tables later (K) | K |

## 5. Your record

| Feature | Capnolog | Others | Gas today (main / refurb) | Gas 2.0 target | Phase |
|---|---|---|---|---|---|
| Import a case list (paste, CSV or PDF) with identifiers left out, every row shown, nothing dropped silently, duplicates skipped | Yes, read on the phone; "3 identifiers left out" [S3][S7] | No other app [S12] | No / JSON merge import | Same, using the ADR-002 de-identifier (shared with paste-to-plan) | D |
| CSV export; credentialing PDF for a date range | Yes [S7] | Anesto: residency log PDF free; attendings pay for credentialing PDF [S11] | No / CSV and JSON | CSV, JSON, credentialing PDF, all free | D |
| Encrypted backup in the user's own iCloud; new phone restore | Yes, end-to-end encrypted [S7][S8] | Anesto: automatic backup [S11] | No / raw export | Sync through the backend (C) plus an encrypted on-device export | C |
| Face ID app lock, on from day one | Yes [S7] | No [S12] | No / no | Same | B |
| Account: Sign in with Apple, Google, email code; delete account in-app | Yes [S7] | Follie: Apple/Google sign-in and sync [S13] | No accounts | Same (App Store 5.1.1(v), 4.8) | C |
| No patient identifiers collected | Yes: no name, MRN or birthday field [S2][S8]; MRN and case-ID fields masked to last four [S16] | Anesto: never asks for names or MRNs [S11]; ACGME app: "partly" per Capnolog [S12] | Free-text notes and date of case / no identifiers | Zero-PHI by design; no MRN field at all (ADR-002) | D |

## 6. Knowledge, calculators and reference

| Feature | Capnolog | Others | Gas today (main / refurb) | Gas 2.0 target | Phase |
|---|---|---|---|---|---|
| Clinical calculators | 124, filed by question; bands only where cited [S7] | Follie: 34 calculators, 276 drugs, 620 procedures, 1,373 comorbidities, 43 blocks [S13] | main: MAC, Apfel, drips, fluids, LA, antibiotics, unsourced / refurb: 10 scoped tools, 33 tests | Every formula shown with its source and a unit test; keypad or slider input (G) | G |
| Attending preference notes, dictated, linked to attending and case type | Yes [S3][S7] | Anesto: pref cards [S11] | No / personal institution notes | Notes plus the institution knowledge base (F) | F |
| Share templates and attending notes with the program, credited to the program, redacted and previewed | Yes [S7] | — | No / no | Same rules plus attending claim/correct/hide (F) | F |
| Drug reference | No | Follie: 276 agents [S13] | main: 67 with unsourced doses / refurb: 23 source-linked, 44 withheld | Source-linked library grown through review (J, K36) | J |
| Crisis protocols | No | Follie: weight-based dosing for ACLS, PALS, MH, anaphylaxis, LAST [S13] | main: 13 protocols / refurb: 7 workflows | Reference cards linked to the simulator; no time-critical directive (REGULATORY §3) | J |
| Regional atlas with labelled/unlabelled ultrasound | No | Follie: 43 blocks [S13] | No / no | **Beyond**: openly licensed or original images, toggle labels, LA max-dose check (H) | H |
| Board prep | Medical student notebook; board and ITE strategy guide [S7] | Follie Academy: 1,316 questions, $4.99/month for practitioners [S13] | No / no | Evaluate (K46) | K |

## 7. Program side

| Feature | Capnolog | Others | Gas today | Gas 2.0 target | Phase |
|---|---|---|---|---|---|
| Class grid of residents against minimums; activity by week; program questions on the case form | Yes, from residents' Capnolog logs, not from ACGME [S9] | MedHub, New Innovations (not reviewed) | No | Same, from the de-identified copy that syncs by default (owner decision) | I |
| Chase list with one reminder per rule and a reminder log | Yes [S9] | — | No | Yes | I |
| CCC meeting packet per resident (case progress, rotations, call, absences) | Yes [S9] | — | No | Yes (ranked in I) | I |
| Call, rotation year, OR week builder; audit trail | Yes [S9] | QGenda, Amion (not reviewed) | No | OR-board photo → rooms and cases → proposed resident placement that closes gaps; PD approves (I) | I |
| Assistant connection (MCP server; 25 tools: 18 read, 6 propose, 1 cancel; person applies) | Yes, mcp.capnolog.com [S9] | — | No | Evaluate for the program side (I); same "propose, a person applies" rule | I |
| Pricing | Program Console licensed; residents free [S5] | — | — | Free now; paid program side is a later option (owner decision; OWNER-REVIEW §E) | — |

## 8. ACGME's own Case Logs app (system of record)

From its App Store listing [S10]: 1.2 of 5 from 87 ratings (88 ratings, still 1.2 and still version 3.2 of 2 Feb 2022, on 16 Dec 2026, R-2026-12). Review themes, in the reviewers' words where short:
two-factor sign-in adds "10 whole minutes to log in" (9 Apr 2025); "doesn't work with Apple saved passwords", "signs
you out automatically every time", email verification on each sign-in, no text-message option (9 Apr 2025); the login
screen jumps out of the text field after v3.2 and the procedure search "has always been unusable" (3 Jan 2026). This is
the friction Gas removes: the resident signs in to ACGME's page once per session inside Gas, and logging itself never
needs ACGME.

## 9. Gaps Gas must close before it is at parity (summary)

1. ACGME-form-exact case model and correct minimums (main ships wrong ones).
2. In-app filing with match card, read-back, filed-only-when-confirmed, batch.
3. Reconciliation import of the resident's ACGME list.
4. Plan tonight / log tomorrow from a pasted OR board.
5. Templates, copy-last, rotation-aware defaults, reminders.
6. Case-list import with on-device de-identification.
7. Accounts, sync, backup, app lock, in-app account deletion.
8. Progress with pace, forecast and national averages.
9. Attending notes and program sharing.
10. Program console.

**Where Gas 2.0 goes beyond:** paste-to-plan with calculators, risk scores, MS MAIDS checklist and live literature,
measured on a golden set (E); the regional atlas (H); the institution knowledge base with attending claim and correct
(F); OR-board-photo assignment for program directors (I); and a sourced, tested calculator and knowledge layer (G, J).

## Sources (all opened 28 November 2026)

| # | Source | URL |
|---|---|---|
| S1 | Capnolog, ACGME case minimums for Anesthesiology | https://capnolog.com/acgme-case-minimums/anesthesiology/ |
| S2 | Capnolog, anesthesia page | https://capnolog.com/anesthesia/ |
| S3 | Capnolog, features | https://capnolog.com/features/ |
| S4 | Capnolog help, File ACGME cases from your phone (`/help/acgme-submit`) | https://capnolog.com/help/acgme-submit/ |
| S5 | Capnolog, pricing | https://capnolog.com/pricing/ |
| S6 | Capnolog help, How to enter an anesthesia case in the ACGME Case Log | https://capnolog.com/help/acgme-case-log-anesthesia-case-entry/ |
| S7 | Capnolog help pages: logging, templates-and-phrases, rotation-schedule, planning, patient-history-on-a-plan, progress, import-a-case-list, home-screen-widgets, log-reminder, complications, flag-a-case, attendings-and-names, sharing, co-residents, verify-a-co-resident, backup-and-new-phone, app-lock, sign-in-and-account, training-year, fix-or-delete-a-submitted-acgme-case, case-log-export-for-credentialing, clinical-calculators | https://capnolog.com/help/ |
| S8 | Capnolog, privacy policy | https://capnolog.com/privacy/ |
| S9 | Capnolog Programs pages: console overview, case log monitoring, chase list, CCC packet, assistant connection and its docs | https://capnolog.com/programs/ |
| S10 | ACGME Case Logs, App Store listing and reviews | https://apps.apple.com/us/app/acgme-case-logs/id1462667153 |
| S11 | Anesto, App Store listing | https://apps.apple.com/us/app/anesto-anesthesia-case-log/id6759203365 |
| S12 | Capnolog, anesthesia case log apps compared (Capnolog's own comparison; treat as the competitor's claims) | https://capnolog.com/compare/anesthesia-case-log-apps/ |
| S13 | Follie, App Store listing | https://apps.apple.com/us/app/follie-all-in-one-anesthesia/id6760919266 |
| S14 | ACGME Anesthesia Case Log Helper, Chrome Web Store | https://chromewebstore.google.com/detail/acgme-anesthesia-case-log/chdbgmefimnnadeopbecgfjeghchojhk |
| S15 | Capnolog extension, Chrome Web Store (and its "related" list: DermLog batch entry, Anesto sync) | https://chromewebstore.google.com/detail/capnolog-acgme-case-log-a/beopdopokebkcnncaenhahhbbkiidgoc |
| S16 | Capnolog, App Store listing | https://apps.apple.com/us/app/capnolog/id6781694116 |
| — | UNIRA (surgical, not anesthesia): AI case logging and op notes, "syncs easily with the ACGME portal" per a 2023 review; moving to a subscription | https://apps.apple.com/us/app/unira-ai-for-surgeons/id1573054600 |

**Not reviewed:** the Anesto Chrome extension page (it returned no text), Unira's own website, Follie's web app,
MedHub, New Innovations, QGenda and Amion. The Anesto store page was the only Anesto source.
