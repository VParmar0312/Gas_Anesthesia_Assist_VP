# Packet 024 · Content packs built from the typed sources

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Build tooling with a hash guard. |

## Goal
Clinical content ships as versioned JSON packs loaded on demand; the typed sources stay the place it is authored and checked.

## Why
07 A5.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/07-ARCHITECTURE.md A5
- expo/scripts/content-check.ts
- expo/content/caseSetupIndex.ts (shape only)

## Spec
A build step emits packs per kind with ids and a content version; the app loads a pack when its kind is first needed. Measure device cold start before and after.

## Files to create or change
- expo/scripts/build-packs.ts
- expo/content-packs/
- loader

## Acceptance tests and evidence required
- Content hash identical before and after (no text change).
- Cold start on device improves or stays within 2%; JS common chunk shrinks (report bytes).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-12
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
