# Packet 025 · Encrypted local store, sign-in, account deletion

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | L (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class. Security-sensitive; follow the Supabase and security skills. |

## Goal
Case data is encrypted at rest; a resident can sign in (Apple and email code) and delete the account in the app.

## Why
07 A2, A12; C-05, C-08, C-09, C-26.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/adr/ADR-003-backend-accounts.md
- ops/THREAT-MODEL.md
- expo/services/supabase*.ts, account.ts

## Spec
Backup-first migration to an encrypted database under the repository (dependency proposal). Sign in with Apple whenever any third-party sign-in exists (D-08).

## Files to create or change
- expo/data/*
- supabase/migrations/*

## Acceptance tests and evidence required
- Restore 1,000 synthetic cases twice with identical hashes.
- Deletion removes server rows (policy test) and local data.
- A V2-readable export exists until verified.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07, D-08, D-15
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
