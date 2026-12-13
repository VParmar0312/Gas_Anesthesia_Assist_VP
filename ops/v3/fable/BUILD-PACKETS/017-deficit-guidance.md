# Packet 017 · Deficit guidance and graduation forecast

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | S (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Presentation of existing rules. |

## Goal
Each deficit says which rotations and case types fill it and marks board lines that would count; a forecast shows when minimums complete at the current pace.

## Why
06 F08, F20.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- expo/content/acgme/rules.v1.json and progress code
- expo/content/rotations.ts
- ops/ACGME-RULES.md

## Spec
Deficit-first list with 'How to get these'; forecast from the trailing 8 weeks, labelled an estimate.

## Files to create or change
- expo/features/log/guidance.ts
- tests

## Acceptance tests and evidence required
- A synthetic log short on two categories shows both with ≥ 1 matching setup each.
- Forecast math unit-tested.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- Counting rules cite ACGME (existing explainer)
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
