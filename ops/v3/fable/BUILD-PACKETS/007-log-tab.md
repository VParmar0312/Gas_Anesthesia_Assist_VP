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
