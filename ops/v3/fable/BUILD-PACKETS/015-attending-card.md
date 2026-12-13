# Packet 015 · Attending card (private, on the device)

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Extends existing preference code. |

## Goal
Preferences saved for an attending become to-do items on the next case that names them; adding one takes one tap or one sentence.

## Why
06 F05; Capnolog matrix row 11.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/06-FEATURES.md mini-spec 6
- expo/content/attendingPrefs.ts, `addAttendingPrefs` in caseWorkspace.ts
- ops/adr/ADR-002-privacy-phi.md §4 (staff names)

## Spec
Route `/attending/:id`; post-log prompt 'Anything to remember about Dr ‹A›?'; identifier and tone check on each entry; local only.

## Files to create or change
- expo/app/attending/[id].tsx
- expo/features/attending/*
- tests

## Acceptance tests and evidence required
- A preference added after case 1 appears under 'Dr ‹A› prefers' on case 2.
- Entries pass the de-identifier; nothing leaves the phone (test).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07
- D-25
- Phase F sharing is out of scope
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
