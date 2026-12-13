# Packet 018 · 'Text my attending' draft and handoff card

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | S (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Templates over the case record. |

## Goal
From a case: a plan message to copy, and a read-aloud handoff outline that is never stored.

## Why
06 F11, F15.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/06-FEATURES.md mini-specs 8, 9
- the existing PACU card content (J-K26) for the outline order

## Spec
Template first, no model. The draft uses case fields only. The handoff card writes nothing to storage.

## Files to create or change
- expo/features/case/draftMessage.ts, HandoffCard.tsx
- tests

## Acceptance tests and evidence required
- Draft for a golden case contains every stated field and no removed span.
- Handoff: no storage write (test).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07
- D-05 (reference outline, not instructions)
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
