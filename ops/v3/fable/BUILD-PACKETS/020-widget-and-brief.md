# Packet 020 · Tomorrow brief and Lock Screen widget

| | |
|---|---|
| **Phase** | 3.0-1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class after P-06. Native extension; follow the widgets skill. |

## Goal
An evening notification when cases exist and a widget with the next case and its progress.

## Why
06 F07; K-01.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/06-FEATURES.md mini-spec 12
- P-06 evaluation result
- ops/adr/ADR-004-build-release.md

## Spec
Needs an App Group and a widget extension (app.json change → TestFlight build; owner approves the dependency). Titles only; a setting hides them.

## Files to create or change
- native extension + config plugin
- expo/services/widgetBridge.ts

## Acceptance tests and evidence required
- Widget updates within 15 min of a change on a device.
- No note text, age or attending on the Lock Screen (test of the payload).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07
- Bundle ID unchanged
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
