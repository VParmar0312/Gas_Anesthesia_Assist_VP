# Packet 026 · Sync engine, private vault and the de-identified copy

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | L (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class. Conflict handling on a legal record of training. |

## Goal
Two devices on one account converge without silent loss; private text is end-to-end encrypted; the program copy is de-identified and on by default.

## Why
C-03, C-04, C-10–C-13; ROADMAP theme 4; D-04.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/adr/ADR-003-backend-accounts.md
- ops/v3/ROADMAP.md §4
- ops/v3/fable/07-ARCHITECTURE.md §4

## Spec
Per-record sync with tombstones; conflicts on ACGME fields are shown, never auto-resolved; row-level-security tests; opt-out and purge of the de-identified copy verified.

## Files to create or change
- expo/data/sync/*
- supabase/migrations/*, policies

## Acceptance tests and evidence required
- Interrupted restore, conflicting edits and tombstones in both orders pass (ROADMAP §4).
- Zero cross-user reads in policy tests.
- No automatic submission in any replay.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-04, D-07, D-13
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
