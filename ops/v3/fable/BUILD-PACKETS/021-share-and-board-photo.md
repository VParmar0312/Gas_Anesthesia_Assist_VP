# Packet 021 · Share to Gas and board photo

| | |
|---|---|
| **Phase** | 3.0-1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Native share extension and on-device text recognition. |

## Goal
Text shared from another app, or a photo of the OR board, lands in Capture.

## Why
06 F12, F30; K-28.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/05-CASE-FLOW-SPEC.md §2.1
- expo/features/capture/*

## Spec
Share extension passes text to Capture through the App Group; the photo is read on the device and discarded; both go through the de-identifier before anything is kept.

## Files to create or change
- native extension + config plugin
- expo/features/capture/ocr.ts

## Acceptance tests and evidence required
- Messages → Share → Gas → case in ≤ 3 taps on a device.
- The image is never written to storage or sent (test).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
