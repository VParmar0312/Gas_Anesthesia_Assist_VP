# Packet 011 · Case repository, record envelope and consistency check

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class. Data safety; failure injection needs care. |

## Goal
Every change to a case goes through one repository; cross-key writes are atomic; records carry sync-ready metadata.

## Why
07 A1, A3; ops/v3/ROADMAP.md theme 1 (identity first).

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/07-ARCHITECTURE.md §2 A1–A3, §3
- ops/v3/ROADMAP.md §1 and 'Durable decisions'
- expo/services/store.ts, workspaceLog.ts, filingAttempt.ts, logTrash.ts
- expo/tests/shift-recovery.test.ts, board-transfer.test.ts, current-filings.test.ts, trash.test.ts

## Spec
`CaseRepository` facade (create, mutate, log, file-receipt, delete, restore) over the existing stores; writes that span keys use one multi-set; on load, a consistency check reports or repairs mismatches between workspace, log and receipts. Optional envelope fields `rev`, `deviceId`, `deletedAt`, `schema`. No storage engine change.

## Files to create or change
- expo/data/caseRepository.ts (new)
- call sites in services and features (replace direct store updates for case data)
- expo/tests/case-repository.test.ts (failure injected after each write)

## Acceptance tests and evidence required
- 50-case replay with a failure injected after every write: 0 duplicate logs, 0 detached tasks, 0 lost ticks.
- A V2 backup round-trips; an older build can still read the stores (envelope fields optional).
- Filing safety e2e green; no automatic resubmission in any replay.
- Launch time and Log first content within 5% of before.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-13 (receipts and read-back semantics unchanged)
- D-07
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
