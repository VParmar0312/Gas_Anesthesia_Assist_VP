# Packet 022 · Live Activity for the case in the room

| | |
|---|---|
| **Phase** | 3.0-1 |
| **Size** | S (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Small native surface with a strict content rule. |

## Goal
Elapsed time and the next unchecked item on the Lock Screen and Dynamic Island.

## Why
06 F13; K-03.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- P-06 evaluation
- ops/REGULATORY.md

## Spec
A clock and a checklist line only. No dose, no redose prompt, no alarm.

## Files to create or change
- native extension
- expo/services/liveActivity.ts

## Acceptance tests and evidence required
- Starts from 'Start case', ends at log; payload contains no patient fact.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-05 (non-directive)
- D-07
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
