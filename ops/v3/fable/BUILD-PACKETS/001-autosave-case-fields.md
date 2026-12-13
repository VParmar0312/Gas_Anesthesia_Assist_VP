# Packet 001 · Auto-save typed fields on the case page

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | S (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class or Codex. Small, has a reproduction, one component. |

## Goal
A typed attending or site on the case page is kept without a per-field Save tap.

## Why
Severity 4 (01 §7 #1, ledger Z-02b): 'Case done · log it' with text still in the field logs the case with that field owed. Reproduced twice in run 132 (ops/review-pack/FLOWS.md, Planner finding 1).

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- expo/features/CaseWorkspace.tsx (the `TypedField` component and the 'Case done · log it' handler)
- expo/services/workspaceLog.ts
- expo/features/QuickLog.tsx (how Quick Log keeps typed values; copy that behaviour)
- scripts/review-journeys.js (Planner journey)

## Spec
05 §6.6 item 6. Save on blur, on Return, and before any primary action on the page runs. Remove the per-field Save buttons. Keep de-identification of typed text exactly as it is today.

## Files to create or change
- expo/features/CaseWorkspace.tsx
- expo/tests/ (new test: a pure helper that commits pending typed values before logging)
- scripts/review-journeys.js (Planner step 'ACGME fields': drop the two Save taps)

## Acceptance tests and evidence required
- Unit test: pending typed attending + 'log' → the logged draft has the attending.
- Planner journey: 13 → 11 taps and 'still owed' no longer lists Attending or Site when they were typed.
- `npm run check`, `npm run test:e2e`, web export green.
- Ledger: mark Z-02b done with the commit and the before/after tap counts.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07 (typed text is de-identified before it is kept)
- D-13
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
