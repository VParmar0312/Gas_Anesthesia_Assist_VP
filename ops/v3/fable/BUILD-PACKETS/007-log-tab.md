# Packet 007 · Log tab: To finish queue, Log sheet with count line, toast, Progress, tally, day wrap-up

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Specified; mostly presentation of existing data. |

## Goal
Logging rewards and orients: the resident sees what counts before saving, what moved after, what is owed, and where they stand.

## Why
01 §7 #8; Capnolog matrix rows 1–3, 7, 8 (02 §1); features F02, F09, F16 (06).

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/04-DESIGN-SYSTEM.md §5.6, §6.4
- ops/v3/fable/06-FEATURES.md mini-specs 2–4
- expo/app/(tabs)/log/index.tsx, expo/features/QuickLog.tsx
- expo/content/acgme/caseModel.ts (`minimumsCountedBy`), rules.v1 progress code
- expo/app/weekly-review.tsx

## Spec
Segments Cases · Progress. Cases: Log a case (primary), Repeat last (secondary, with × N stepper, cap 10), To finish (missing field as a chip, answered in place), Ready to file, Filed. Log sheet per 04 §5.6 with the count line. Toast with the number moving, File now, Undo. Progress: deficits first, pace. Day wrap-up sheet from the filing strip. Swipe actions on history rows (Repeat, Delete with Undo; Y-11c). Migration notice becomes a dismissible one-time banner; import, export, rotations move to a ⋯ menu.

## Files to create or change
- expo/app/(tabs)/log/index.tsx
- expo/features/log/* (view-models `logView`, `progressView`, `wrapUp`)
- expo/features/QuickLog.tsx → expo/components/flow/QuickLogSheet.tsx
- expo/tests/log-view.test.ts, tally.test.ts, wrap-up.test.ts

## Acceptance tests and evidence required
- ≤ 7 controls, ≤ 40 words above the fold (was 8 and 76); exactly one filled button.
- Repeat last 2 taps / 1 hold unchanged; × 3 creates 3 cases with distinct ids in 3 taps; Undo removes the batch.
- A To-finish row with one missing field is completed in 1 tap without opening the case.
- Count line and toast shown on every log path; counts labelled as Gas's log until read back.
- 3 synthetic cases with 1 question each → all logged in ≤ 5 taps through wrap-up.
- Perf: Log with 1,000 cases first content within 10% of 1,315 ms (scripts/perf-check.js).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-13, D-49
- D-02a open: CSE count shows 'to confirm'
- D-17 blocked: no national averages yet
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.

## Status (run 136, 13 Dec 2026)
In progress, five units built: count line and toast (cab94ba), Repeat last × N tally and one-tap To finish chips
(e93248e), Cases · Progress segments and ⋯ menu (3397887), day wrap-up and a lighter fold (798d57b).

| Acceptance test | Result |
|---|---|
| ≤ 7 controls, ≤ 40 words above the fold; one filled button | Missed / missed / met: 11 controls, 75 words, 1 filled (was 8, 76, 2) |
| Repeat last 2 taps; × 3 in 3 taps, distinct IDs; Undo removes the batch | Met: Same as last → Save; × × Log; tests/tally.test.ts |
| To-finish row with one missing field completed in 1 tap | Met: tests/to-finish.test.ts; chips only from ACGME values or names used before |
| Count line and toast on every log path; labelled Gas's log | Met for every path that writes the ACGME log (run 144): Quick Log save, hold-to-log, tally, Today's Repeat last hold, day wrap-up, the case page's Log button and its log sheet, and the Siri inbox (features/log/useCountLine.ts). The detailed form writes the older v1 log, which has no ACGME counts to move |
| 3 cases with 1 question each logged in ≤ 5 taps through wrap-up | Met: 5 taps (Wrap up today, 3 answers, Log all); tests/wrap-up.test.ts counts the 4 in the sheet |
| Perf with 1,000 cases within 10% of 1,315 ms | Met: 1,213 ms (1,334 ms at 0c4a91c on the same machine) |

Not built: swipe actions (Y-11c), the Log sheet layout of 04 §5.6 (`QuickLogSheet`), the one-time migration banner.
Run 144: the one-time migration banner is built (features/log/OlderLog.tsx, olderLogModel.ts; "Not now" hides it, the
offer moves behind ⋯). /log at 375×667 with 12 older cases: words above the fold 76 → 60, filled buttons on screen
2 → 1, controls on screen 55 → 56 (the "Not now" button).

## Issues found
- The control target cannot be met while the tab bar is counted (D-61): 5 tab buttons plus Cases and Progress are 7
  before any logging action. Recorded as measured; no budget changed.
- F16 asks that an age band or ASA that varies be asked per case ("same for all?"). The tally copies the last case
  whole; a varying field is edited on the case afterwards. Not decided; OWNER-REVIEW GAS2-S007-1.
