# Gas 3.0 roadmap

**Second intake, 13 December 2026 (run 133, Z-04).** Plan F is [the final review's master plan](PLAN-INBOX/2026-12-13-claude-fable-master.md)
(detail in [`fable/09-MASTER-PLAN.md`](fable/09-MASTER-PLAN.md)). The owner approved its 2.0 finish line (D-59); that work is ledger
Phase S and is built first. The table below merges both plans for what follows 2.0. Where Plan C and Plan F agree, both are named:
agreement between two models is evidence. Nothing in this table is approved yet; each approval is a new decision.

| Order | Stage | Theme | Outcome | Size | Depends on | From | Approved |
|---|---|---|---|---|---|---|---|
| 0 | 2.0 | Finish 2.0 on one case flow; trust and release | Note → case in 3 taps; prepared case → logged in 2 taps + 1 per missing field; every tab root within its surface budget; one supervised live filing; TestFlight and App Store | L (about 32 sessions) | owner device and ACGME items | F T1, T2 | **Yes, D-59** |
| 1 | 2.x | One identity for a case: repository, envelope, model task registry | 50-case replay with a failure after every write: 0 duplicate logs, 0 detached tasks | M–L | 2.0 shipped | F T3, C T1 (rank 1 below) | |
| 2 | 2.x | Resident depth: attending card, patient-aware arithmetic, deficit guidance, hand-offs | A preference saved after case 1 appears on case 2; each deficit names what fills it | M | order 1; clinician review for the arithmetic | F T4 | |
| 3 | 2.x | Accounts, encrypted store, sync | Restore 1,000 synthetic cases twice with identical hashes; zero cross-user reads | L | order 1; GAS2-FR2, GAS2-FR6 | F T5, C T3 (rank 4 below) | |
| 4 | 3.0-1 | Gas outside the app and the atlas in the case | Case → scan in 2 taps and back; widget, share sheet, Live Activity, on-device dictation | L | order 1; P-06; GAS2-FR6 | F T6, C T4 and T2 (ranks 2, 3 below) | |
| 5 | 3.0-2 | Learning from logged cases | See fable/09 §3.4 | L | 3.0-1 | F T7 | |
| 6 | 3.0-3 | Shared knowledge and guideline watch | See fable/09 §3.5 | L | order 3 | F T7, C T5 (rank 5 below) | |
| 7 | 3.0-4 | Program side | Zero cross-program reads or private fields in exports | L | 3.0-3 | F T7, C T5 | |

Open ledger rows are tagged with their stage (`python3 scripts/finish_line.py`). The first pass follows unchanged.

---

First pass, 12 December 2026. D-58 sets the sequence. The approval column records a separate implementation decision. [Plan C](PLAN-INBOX/2026-12-12-codex-companion.md) is the only submission. [V2 baseline](STATE-OF-2.0.md) covers the V2 implementation through run 131.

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

Keep native Siri delivery in B-29 and site verification in D-31. Replay one interrupted delivery twice, then repeat intentionally with a new identifier. Show missing fields, ready, submitted, changed and verified cases from existing records. Reuse the [V2 tap receipt](../../expo/services/filingAttempt.ts) and D-13 list confirmation. The [mock restart](../../expo/tests/e2e/filing-safety.e2e.ts) loses the reply after a single submission. Extend that test to a stale backup and two devices before enabling any shared queue. Treat uncertain delivery as a list check, never as a command to send. Confirm zero extra submissions on replay. Compare field corrections against a fresh synthetic set before tuning.

## 4. Restore before reuse

V2 sync and deletion work stays in C. Test interrupted restore, conflicting edits and tombstones in both orders, revoked devices and lost keys. Require independent key recovery review before real data. Preview selected tasks locally. Exclude private text and patient characteristics. Verify D-04 opt-out and purge independently.

## 5. Test isolation before sharing

Leave program setup to F and I. Exercise program changes, stale caches, removal, sharing preview and revocation. Suppress small cells and test inference across overlapping filters. Compare aggregates with synthetic source counts.

## What to carry into the first prototype

Runs 129 and 130 established the following V2 baseline. Keep the original fixtures unchanged as regression tests. Make new synthetic cases for the proposed studies and record the expected answers before running them. Recheck every affected path in airplane mode.

| Proposal | V2 evidence | Next experiment and failure condition |
|---|---|---|
| Shift continuity | [50-case replay](../../expo/tests/shift-recovery.test.ts) preserves IDs, dates and checklist state across simulated write failures. [Board transfer](../../expo/tests/board-transfer.test.ts) recovers the handoff from board to Plan. | Use the [overnight replay](../../scripts/overnight-audit.js) as the baseline. Reschedule and undo across midnight with a time-zone change. Keep scheduled day separate from date of service. Interrupt each step on a phone. Stop on a duplicate label, lost tick, replaced service date or a task attached to the wrong case. |
| Atlas | [Image inventory](../audits/atlas.tsv) binds 80 local assets to hashes and credits. The [container check](../design/IMAGE-POLICY.md) runs before decoding. [Browser replay](../../scripts/shift-audit.js) exercises mirrored and plain views. Six plain scans are available. | A faculty member chooses the landmark in advance. Compare the same three blocks on the same phone using V2 and a standalone prototype. Record taps, completion time, orientation errors and whether VoiceOver returns to the original case. Bind each annotation to the exact image digest and orientation. Change the source image during the study and verify stale labels disappear. Any invented frame, lost orientation warning or missing credit fails the study. |
| Review queue | [Preparation report](../evals/accuracy.md), [pending requests](../../expo/tests/pending-build.test.ts) and [filing receipts](../../expo/tests/current-filings.test.ts) cover distinct parts of the journey. The [editor replay](../../scripts/editor-audit.js) distinguishes rapid duplicate taps from two intentional uses of the same shortcut. An explicit ASA shortcut still requires a tap. | Compare paste, dictation, board and repeat on fresh examples. Count wrong values separately from questions left open. Deliver the same intent twice around a lock interruption and a deliberate repeat once. Distinguish delivery ID from template ID. Cancel and reopen the plain tab to rule out stale intent replay. Expect exactly two local cases, no extra submit action and a visible pending state until list confirmation. |
| Recovery | [Trash recovery](../../expo/tests/trash.test.ts) covers both destination and source failure, stale actions and label conflicts on one device. | Restore 1,000 synthetic cases twice into a separate empty store. Compare counts and hashes for logs, preparations, filing receipts and deletions. Reject any silent conflict resolution or automatic submission. Keep the V2 store readable throughout. |
| Program tools | The existing private workflow and D-04 set boundaries. No multi-institution pilot has been performed. | Start with a local export allowlist and synthetic cohorts. Verify that changing programs and revoking access cannot expose another program's data through cached results or filters. Require explicit review before connecting any program. |

### Durable decisions for a prototype

- A workspace identifier, a Gas case label and an external case number serve different purposes. Link them explicitly. A repeated tap reuses its action identity. A deliberate repeat creates a new identity.
- A successful local write and confirmation by an external list are separate events. Preserve the submitted form fingerprint. Local edits can change what the screen reports without modifying that receipt.
- A queued suggestion belongs to one reviewed input. When the case is closed, the input changes or authorization is withdrawn, its result cannot update the new plan. A later retry must recheck eligibility.
- Keep notes, patient characteristics and plan text out of reusable templates and study records. Use synthetic case IDs and record observable outcomes only.

## Decision boundaries

No decision change proposed. Keep automatic submission, expanded image rights and new program data collection outside this plan. Simulations and personalized curricula remain deferred. The study precedes full atlas production because image rights and orientation need evidence first.
