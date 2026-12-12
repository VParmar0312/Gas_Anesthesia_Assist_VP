# Gas 3.0 roadmap

First pass, 12 December 2026. D-58 sets the sequence. The approval column records a separate implementation decision. [Plan C](PLAN-INBOX/2026-12-12-codex-companion.md) is the only submission. [V2 baseline](STATE-OF-2.0.md) covers run 128.

| Rank | Theme | Outcome | Size | Depends on | From | Approved |
|---|---|---|---|---|---|---|
| 1 | One case across the shift | 50 rescheduled cases, zero duplicate logs or detached tasks after replay | L | W-22a, W-23, B-15 | C T1 | |
| 2 | Atlas inside a case | Reach a scan in two taps and return to the same preparation | M study, L production | T1, H-35, D-40/41 | C T4 | |
| 3 | One review queue | One draft per capture, at most two taps to repeat and save with defaults | M | T1, B-29, D-31 | C T2 | |
| 4 | Private recovery and reuse | Restore 1,000 synthetic cases with no silent loss, reuse a task in three taps | L | T1, C-10–13 | C T3 | |
| 5 | Program collaboration | Zero cross-program reads or private fields in exports across two test institutions | L | T3, F, I | C T5 | |

## 1. Establish identity first

Trace GasCase.id → draft.caseId → log caseId → filing key. Preserve external labels. Inject interruption after each write in services/workspaceLog.ts. Include legacy imports, collisions, trash and a restored backup. Require rollback to a V2-readable copy before switching formats. Reuse W-23 groups. Test postponement and undo across midnight with date of service held fixed. Check off tasks by case and task ID. Deliver suggestions out of order and prove a confirmed field survives. Compare launch and crisis reach with the same V2 build and device.

## 2. Study the atlas before producing assets

Run the study alongside queue design. Compare a paired interscalene view, labeled-only PENG and missing axillary still with V2. Record time and errors finding a faculty-selected landmark, orientation after rotation, zoom retention and VoiceOver return focus. H-29 and H-40 already flip and zoom. Extend their credited offline assets with normalized anchors and separately identified original positioning art. Require source, permitted use, hash, orientation and faculty checks before relying on new layers. Defer frame scrubbing until H-37.

## 3. Join existing capture paths

Keep native Siri delivery in B-29 and site verification in D-31. Replay one interrupted delivery twice, then repeat intentionally with a new identifier. Show missing fields, ready, submitted, changed and verified cases from existing records. Reuse D-13 read-back. Confirm zero extra submissions on replay. Compare field corrections against a fresh synthetic set before tuning.

## 4. Restore before reuse

V2 sync and deletion work stays in C. Test interrupted restore, conflicting edits and tombstones in both orders, revoked devices and lost keys. Require independent key recovery review before real data. Preview selected tasks locally. Exclude private text and patient characteristics. Verify D-04 opt-out and purge independently.

## 5. Test isolation before sharing

Leave program setup to F and I. Exercise program changes, stale caches, removal, sharing preview and revocation. Suppress small cells and test inference across overlapping filters. Compare aggregates with synthetic source counts.

## Decision boundaries

No decision change proposed. Keep automatic submission, expanded image rights and new program data collection outside this plan. Simulations and personalized curricula remain deferred. The study precedes full atlas production because image rights and orientation need evidence first.
