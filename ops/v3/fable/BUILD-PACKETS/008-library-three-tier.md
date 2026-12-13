# Packet 008 · Library pages on the three-tier pattern

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class or Gemini. Mechanical once the pattern exists; large surface, clear rules. |

## Goal
Drug, setup, block and card pages open on a glance line and number chips, sections collapsed, actions in the header, image first on block pages.

## Why
01 §7 #9; owner feedback 'walls of text'; M-12, Y-05a, W-14; 03 §5.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/03-VISION-AND-IA.md §5
- ops/v3/fable/04-DESIGN-SYSTEM.md §6.5, §6.6, §7
- expo/app/library/[id].tsx and the page renderers it uses
- expo/scripts/readability.ts
- expo/content (types of drug, setup, block pages only; do not edit clinical text)

## Spec
Header icons for favourite and note (no full-width buttons). Tier 1 from existing fields (summary, dose lines → `NumberChip`s). Tier 2: sections collapsed except the first; bullets from existing Quick view. Where a curated key point does not exist, derive tier 1 from structure (first sentence ≤ 12 words, numeric tokens as chips) with no rewording of clinical content. Block pages: image first with overlay toggles; credit line always visible (D-10). 'Add to case' when a case is open. J-NEURAXIAL: the existing anticoagulation table presented with this pattern. Extend `readability.ts` with tier budgets.

## Files to create or change
- expo/app/library/[id].tsx, expo/features/library/* (page parts)
- expo/scripts/readability.ts, expo/tests/readability-tiers.test.ts
- scripts/surface-budget.js (topic pages)

## Acceptance tests and evidence required
- First content at ≤ 160 px on drug and block pages at 375×667 (measure before; block image was ≈ 480 px).
- Tier budgets reported for all 663 pages: count over budget before and after; no clinical string changed (content hash test over drug, setup, checklist, block text).
- `appstore-parity.test.ts` and `content:check` green.
- Image credit and licence visible on every block image (existing atlas test green).
- Learner journeys re-measured (taps unchanged or fewer).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-12, D-44 (no content change; presentation only)
- D-10, D-40 (credits per image)
- D-52 ('sources differ' stays visible)
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
