# Packet 009 · v1 screens in the new shell; one entry per concept

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class or Codex. Chrome-only change guarded by an existing parity test. |

## Goal
The five v1 App Store screens use the Flowline frame and components; the app no longer shows '(v1)' or two entries for one concept.

## Why
01 §7 #10, R10.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- expo/app/appstore/* (6 routes)
- expo/tests/appstore-parity.test.ts
- expo/content/appstore/* (read-only)
- ops/v3/fable/04-DESIGN-SYSTEM.md §3, §5.10
- expo/app/(tabs)/or/tools and the OR tab's crisis chips

## Spec
Frame, header, typography roles and number chips only. One Tools list and one crisis entry; the v1 crisis list and calculators stay reachable by the same routes and from the unified lists. Remove '(v1)' from labels. Nothing in `content/appstore` changes.

## Files to create or change
- expo/app/appstore/*.tsx
- expo/app/(tabs)/or/tools.tsx (or its feature file)
- expo/tests/routes test (every v1 route still resolves)

## Acceptance tests and evidence required
- `appstore-parity.test.ts` unchanged and green; content hash of `content/appstore` identical.
- Crisis MH reachable in 2 taps from the same 19 screens (flow audit).
- Text styles on v1 screens ≤ 7 (was 10–11); contrast 0 under 4.5:1.
- Every v1 output still reachable (list old path → new path in the row).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-12 (binding: nothing withheld, no value changed)
- D-05 (no wording made more directive)
- D-14
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
