# Packet 013 · Largest text and device layout pass

| | |
|---|---|
| **Phase** | 2.0 · Stage 2 |
| **Size** | S (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class + the owner's iPhone. Checklist work; needs a device. |

## Goal
At the largest accessibility text size the first action is above the fold on Today, Plan, Log and the case page, and nothing truncates mid-word.

## Why
Z-02d, Y-02a, B-09; 04 §2.4, §8.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/04-DESIGN-SYSTEM.md §2.4, §8
- ops/review-pack/AUDIT.md item 1
- scripts/review-pack.js (AX5 emulation)
- ops/TESTFLIGHT-REVIEW.md (device rows)

## Spec
Header collapse at accessibility sizes, caps per role, word-boundary wrapping. Add `--ax5` to the surface-budget script. Owner checks the same five screens on an iPhone at AX5 and with VoiceOver; results go in ops/TESTFLIGHT-REVIEW.md.

## Files to create or change
- expo/components/flow/* (type roles)
- scripts/surface-budget.js

## Acceptance tests and evidence required
- AX5 emulation: an action above the fold on the four screens; 'Resident case log' never breaks mid-word.
- Owner's device check recorded (pass or the exact fault).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-45 (say this needs a TestFlight build)
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
