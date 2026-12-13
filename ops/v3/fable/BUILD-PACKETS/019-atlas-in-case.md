# Packet 019 · Atlas inside the case (study, then integration)

| | |
|---|---|
| **Phase** | 3.0-1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class. Study design and image rights need judgment. |

## Goal
From a case, the block for this surgery is reachable in two taps with a capped LA maximum pre-filled, and Back returns to the same place.

## Why
D-58 first priority; ops/v3/ROADMAP.md theme 2; 06 F06.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/ROADMAP.md §2 and the Atlas row of its table
- ops/design/IMAGE-POLICY.md
- ops/audits/atlas.tsv
- expo/content/regional.ts, blockImages.ts

## Spec
Run the study exactly as ROADMAP §2 describes before producing assets. Then: Blocks section links, block page per 04 §6.6, 'Add block to case'.

## Files to create or change
- expo/features/case/blocks.ts
- expo/app/library/[id].tsx (block variant)
- ops/audits/ (study record)

## Acceptance tests and evidence required
- Study numbers recorded (time, errors, orientation, focus return).
- Case → scan in 2 taps; return restores scroll position (test).
- Every image has source, licence, hash, orientation.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-10, D-40, D-41
- D-05
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
