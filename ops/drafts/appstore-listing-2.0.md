# App Store listing for Gas 2.0 (draft, L-17a)

Drafted 16 December 2026 (run 144) from the code and the ledger; not yet entered in App Store Connect. Replaces the
v1.0.0 copy recorded in `ops/release/APP-REVIEW-NOTES.md` section 4. Character counts are checked against App Store Connect's limits
(name and subtitle 30, promotional text 170, keywords 100, description 4,000). Each claim has its evidence below; a
claim that a phone check could still overturn is marked.

## Name (25 / 30)

Gas: Anesthesia Companion

## Subtitle (27 / 30)

Prepare, log and file cases

## Promotional text (151 / 170)

Gas 2.0: prepare a case from one line, log it in a few taps, and file it to ACGME from inside the app. Free, no ads, and your cases stay on your phone.

## Keywords (99 / 100)

anesthesia,ACGME,case log,resident,CRNA,anesthesiology,drug dose,nerve block,crisis,MAC,PONV,airway

## Description (2340 / 4,000)

```text
EDUCATIONAL USE ONLY: NOT MEDICAL ADVICE
Gas is a companion for anesthesia residents and students. It does not replace your supervising anesthesiologist, your institution's protocols or the product label, and it is not for making real-time decisions about a patient.

PREPARE A CASE
• Start from one line ("0730 TKA spinal"): Gas matches it to one of 457 case setups and builds a checklist for the room, the drugs and the questions to ask.
• A row of the calculators that fit the case, filled with what the case already says.
• Optional calendar link: paste your OR schedule's link and Today shows tomorrow's cases.

LOG IN A FEW TAPS
• ACGME fields, templates for routine cases, Repeat last, and a day wrap-up for the cases you did today.
• After each save Gas shows which minimums it counted toward ("Epidural 12 → 13 of 40").
• Progress against the ACGME minimums counts only cases that are complete enough to file.

FILE TO ACGME FROM INSIDE GAS (iPhone)
• You sign in to the ACGME Case Log yourself, in a tab inside Gas. Gas fills the entry form, shows you a match card, and submits only when you tap Submit.
• A case is marked filed only after Gas finds it on your ACGME case list.
• Batch filing: Submit all files your ready cases one by one and stops at the first that does not read back.

REFERENCE, WITH SOURCES
• 67 drug monographs, each dose with its source named underneath (FDA label, textbook or guideline).
• 32 regional anesthesia block pages with credited images, a block selector by surgery and a pre-block checklist.
• 59 calculators and tools, including age-adjusted MAC, Apfel PONV risk, STOP-Bang, ARISCAT, RCRI, vasoactive drips, local anesthetic maxima, allowable blood loss and opioid conversion.
• Crisis references within two taps of every screen.

OPTIONAL AI SUGGESTIONS
• With a free account, Gas can suggest fields and checklist items from a plan you paste or dictate. Patient identifiers are removed on your phone first, you see what will be sent, and every suggestion is marked "Suggested" until you accept it.

PRIVATE BY DESIGN
• No field for a patient identifier. Your cases stay on this phone.
• Face ID lock on by default. No ads, no tracking, no paywall.

Gas is an independent educational project. It is not affiliated with or endorsed by the ACGME, any hospital, medical board or regulatory agency.
```

## What's New in 2.0 (421 / 4,000)

```text
Gas 2.0 is a new app around the case.
• Today, Plan, OR, Log and Library tabs.
• Start a case from one line and get its checklist and tools.
• Log in a few taps and see what each case counts toward.
• File to ACGME from inside Gas, with read-back confirmation.
• Every drug dose names its source; values checked against current FDA labels.
• Optional AI suggestions with a free account, de-identified on your phone first.
```

## Evidence for each claim

| Claim | Evidence |
|---|---|
| 457 case setups | `expo/content/caseSetups.ts` (457 entries; catalog `setup-` pages 457, run 144 count) |
| Start from one line; checklist; tool row | S-004 (case page), S-030 tool row, W-03 first detail; `scripts/review-journeys.js` Planner |
| Calendar link, tomorrow's cases on Today | K-34 and K-35 done (D-62); K-31 feed formats on real services still blocked, so name no service |
| ACGME fields, templates, Repeat last, wrap-up | S-007 (Log tab), W-09, F09 wrap-up; journeys Logger 1–3 |
| Count line after each save | S-007 run 144 (`expo/features/log/useCountLine.ts`), all 8 log paths |
| Progress counts only fileable cases | D-88 (R-2026-12a) |
| File inside Gas; Submit only on the resident's tap; filed only after read-back | D-13, D-22, D-31; `expo/app/file/[id].tsx`; e2e `filing*.e2e.ts` on the mock ACGME pages. **Not yet done on the live ACGME site (D-31, D-73):** keep this section out of the listing until a consenting resident has filed one real case, or reword it as "designed to" |
| Submit all, stops at the first that does not read back | D-72, S-058 |
| 67 drug monographs with a source under each dose | `expo/content/appstore/drugs.v1.ts` (67), V-D52u (run 144: every check but pancuronium and nitrous oxide names a dose source) |
| 32 block pages, credited images, selector, pre-block checklist | catalog `block-` pages (32); D-10 image credits; tools "Block selection by surgery", "Pre-block checklist and block note" |
| 59 calculators and tools, the ones named | catalog `tool` pages (59, run 144); each named tool is in that list |
| Crisis within two taps of every screen | flow-audit "crisis 2 from every listed screen" (S-006, 26 of 26 flows within budget) |
| AI suggestions need a free account; de-identified on the phone; shown before sending; marked Suggested | D-57, E-33i, E-04 review screen, C-28 marker, D-21 allowance |
| No patient identifier field; cases stay on the phone | D-07; what leaves the phone: `ops/drafts/app-privacy-label-2.0.md`. **Check the words again:** iPhone backups will hold the cases (D-152) |
| Face ID lock on by default | B-14 |
| No ads, no tracking, no paywall | D-03; `ops/drafts/app-privacy-label-2.0.md` (no tracking) |
| Not affiliated with ACGME | Product fact; the ACGME name is used only to say what the app files to |

## Screenshots: five, taken from the signed candidate

The first three must work without the description.

| # | Words above it | Screen |
|---|---|---|
| 1 | Plan tomorrow's cases | Plan, Tomorrow chosen, one checklist partly done |
| 2 | Pick up where you left off | OR with the same procedure, its checklist and the crisis shortcut |
| 3 | Log once. See what's left. | Today, one unfinished case and its missing fields |
| 4 | Keep references close | Library search and a page with its sources |
| 5 | Review your week | Weekly totals, resident role |

Invented cases with dates that agree. Never a patient detail, a real staff name, another company's sign-in screen, an implied endorsement, or a
feature the build does not have.

## Not claimed, on purpose

- Siri: the in-app inbox exists (B-29k); the native shortcuts are planned for unit C11.3. Claim them only if the submitted build has them.
- Counts the live listing used and 2.0 does not support: "80+ drugs" (67 monographs) and "15+ crisis protocols" (13).
- Any accuracy figure for the AI suggestions (L-15 re-measures on the release model).

## Open for the owner

- Whether to describe live ACGME filing before D-31's supervised real filing.
- Keywords: "CRNA" is included because the drug and crisis reference serves them too; drop it if the listing should
  speak to physicians only.
