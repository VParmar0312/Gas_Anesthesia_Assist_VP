# Packet 006 · Today: capture bar, hero case card, filing strip, pace

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | S (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Composition from existing components. |

## Goal
Today answers 'what is next' with one primary and the next case as the hero.

## Why
01 §7 #7; 03 §4.1.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/04-DESIGN-SYSTEM.md §6.1
- ops/v3/fable/03-VISION-AND-IA.md §4
- expo/app/(tabs)/today/index.tsx
- expo/components/flow/CaseCard.tsx
- scripts/flow-audit.js

## Spec
Layout of 04 §6.1. Remove the tagline, template shortcut buttons and the quick-link list from Today (each remains reachable: templates in Log, links via search and Library). Filing strip without explanatory text. Pace ring and week bars link to Log · Progress and Weekly review. Empty state: one line, pointing at the capture bar.

## Files to create or change
- expo/app/(tabs)/today/index.tsx
- expo/features/today/* (view-model `todayView`)
- expo/tests/today-view.test.ts
- scripts/flow-audit.js, scripts/surface-budget.js (Today enforced)

## Acceptance tests and evidence required
- ≤ 7 controls and ≤ 40 words above the fold at 375×667 (was 11 and 65).
- Flow budgets still met: next case 1 tap; routine log ≤ 2 taps (state the path); crisis 2 taps.
- Every destination previously linked from Today is reachable in ≤ 2 taps (list them in the row).
- AX5 emulation: the capture bar is above the fold.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-12 (v1 functions stay reachable)
- D-55
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
