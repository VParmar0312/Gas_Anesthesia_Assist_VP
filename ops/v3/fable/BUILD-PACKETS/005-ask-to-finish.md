# Packet 005 · Ask-to-finish logging: questions, then a confirmation card

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class after 002 and 004 exist. The logic is specified as invariants; the UI follows components already built. |

## Goal
Logging from a case asks only what is missing, as one-tap questions, then shows every ACGME field with its source and what the case counts toward.

## Why
01 §7 #2; brief item 3. Capnolog matrix rows 1, 2, 14 (02 §1).

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/05-CASE-FLOW-SPEC.md §6
- ops/v3/fable/04-DESIGN-SYSTEM.md §5.5–5.7, §6.4
- expo/content/caseWorkspace.ts (`CaseAsk`, `answerAsk`, `owed`, `askAllowed`)
- expo/content/acgme/caseModel.ts (`caseProblems`, `minimumsCountedBy`)
- expo/services/workspaceLog.ts (`saveToLog`)
- expo/content/logQuestions.ts and its test if run 133 added them (extend, do not duplicate)
- expo/app/file/[id].tsx (only to add the diff column to the shared card; do not change the filing protocol)

## Spec
`logQuestions(case, context)` with the five invariants of 05 §6.3. `QuestionSheet`: 1–3 questions as serial cards with auto-advance; ≥ 4 → the chip form (packet 007's Log sheet; until then, the existing Quick Log editor pre-filled). `LogConfirmCard` with provenance per field and the count line. 'Finish later' → To finish. 'Log' and 'Log and file now'. 'Just log it' on Capture enabled.

## Files to create or change
- expo/content/logQuestions.ts, expo/tests/log-questions.test.ts
- expo/components/flow/QuestionSheet.tsx, LogConfirmCard.tsx (+ catalogue entries)
- expo/features/case/LogStage.tsx
- expo/features/capture/* (enable 'Just log it')
- scripts/review-journeys.js

## Acceptance tests and evidence required
- Invariant tests pass (every owed field → exactly one question; none for filled fields; options ⊆ ACGME values; order; no identifier in any question).
- Prepared case → logged: 2 taps + 1 per question, 0 characters, 0 fields owed (was 13 taps, 27 characters, 2 owed).
- Pasted complete note → logged via 'Just log it' in ≤ 5 taps.
- No log entry is written while a required field is owed unless 'Finish later' was chosen (test).
- Count line equals `minimumsCountedBy(draft)` for 10 synthetic cases.
- Selection haptic on answer; none on crisis; visible counterpart for each (haptics test table updated).
- Filing e2e suite (17) unchanged and green.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- E-27 / D-22 (never guess an ACGME field)
- D-13, D-49 (the resident's tap is the Submit; filed only after read-back; no automatic retry)
- D-51
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
