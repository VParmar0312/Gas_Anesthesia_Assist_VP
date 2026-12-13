# Packet 016 · Patient-aware dose arithmetic on the case

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class + clinician review. Clinical-adjacent; must hold D-05 and D-14 exactly. |

## Goal
On a case with a weight, a dose chip can show the arithmetic for this patient with formula, weight basis and source.

## Why
06 F03.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/06-FEATURES.md mini-spec 7
- expo/content/tools.ts (body-weight helper G-03), drug content types
- ops/REGULATORY.md
- studio-hq standards/CLINICAL-CONTENT.md

## Spec
Reference arithmetic only, on Gas's tested functions; per-kg figure and product both shown; no rounding advice; nothing added to crisis pages; v1 values untouched; pediatric outputs follow existing gating decisions. The weight-basis map per drug class needs a cited source per row and goes on the attending review list before release. Ships behind a flag.

## Files to create or change
- expo/features/library/doseFor.ts
- tests with hand-checked fixtures

## Acceptance tests and evidence required
- Unit test per formula with a hand-checked fixture and a cited source.
- Every computed value shows its basis one tap away.
- Flag default off until the review is recorded.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-05, D-12, D-14, D-30, D-52
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
