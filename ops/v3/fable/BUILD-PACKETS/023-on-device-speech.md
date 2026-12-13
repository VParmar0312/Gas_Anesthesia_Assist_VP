# Packet 023 · One-tap on-device dictation and voice debrief

| | |
|---|---|
| **Phase** | 3.0-1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Module choice is a dependency proposal first. |

## Goal
The mic chip records and transcribes on the device; after a case, one spoken sentence can correct the log before filing.

## Why
W-08a, E-06a2; 06 F17, F29.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/05-CASE-FLOW-SPEC.md §2.1
- ops/design/SIRI.md
- expo/content/acgme/preChart.ts

## Spec
Propose the speech module to the owner (09 question 6) before adding it. Transcript → de-identifier → the same Capture path. Golden set of 30 spoken-style notes scored before release.

## Files to create or change
- expo/features/capture/speech.ts
- expo/tests + eval set

## Acceptance tests and evidence required
- Dictated synthetic note → case with the same field accuracy thresholds as paste.
- Audio never leaves the device and is not stored (test).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07, D-09
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
