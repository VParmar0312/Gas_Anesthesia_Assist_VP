# Packet 014 · Device smoke tests and interruption checks

| | |
|---|---|
| **Phase** | 2.0 · Stage 2 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class or Codex on the owner's Mac. Tooling; needs the Mac and Simulator. |

## Goal
Six flows run on the iOS Simulator from one command; offline, background and kill behaviour is recorded.

## Why
07 A9; L-01, L-02, L-05, L-06, X-13.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/guides/TESTFLIGHT-LOOP.md
- expo/tests/e2e/* (mock ACGME pages)
- ops/v3/fable/07-ARCHITECTURE.md A9, A14

## Spec
Maestro flows: launch → Today; capture → case; log with one question; crisis in 2 taps; app lock; filing on the mock ACGME page. Record cold start on the Simulator and one device. Kill the app mid-log and mid-filing; confirm no inconsistent case and no resubmission.

## Files to create or change
- .maestro/*.yaml
- ops/guides/DEVICE-SMOKE.md
- ops/HANDOFF.md §3 (new numbers)

## Acceptance tests and evidence required
- 6/6 flows pass on the Simulator; command and output committed.
- Cold start number recorded with device and build.
- Kill tests: results written, any fault a new row.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-13 (never the live ACGME site from automation)
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
