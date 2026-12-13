# Baton: the run in hand

**Read this first after a model switch** (`ops/guides/MULTI-MODEL.md`). One screen, overwritten (not appended) before
every push. It says what the last model was doing at the moment it stopped, so the next model continues instead of
re-reading the 400-line handoff. The handoff (`ops/HANDOFF.md`) stays the full record; this file is only the live edge.

Rules (AGENTS.md Part 1, "Two models in turn"):
- Update it in the same commit as the work it describes, before `git push`. If a session ends without warning, the
  last pushed baton is still true up to the last pushed commit.
- Never put a secret, a patient detail or chat text here. Plain facts: rows, files, commits, next step.
- "Last reviewed commit" moves only after the incoming model has read the diff since it (X-05).

| Field | Value |
|---|---|
| Held by | Claude, run 136 (13 Dec 2026), branch claude/eloquent-fermat-pbed1y |
| Updated | 2026-12-13 UTC, run 136 |
| Branch | claude/eloquent-fermat-pbed1y → main (fast-forward only) |
| Last pushed commit | git log -1 origin/claude/eloquent-fermat-pbed1y after fetching the branch |
| Last reviewed commit | 0c4a91c (run 136 pickup: docs only, nothing to fix) |
| Starting checks | 1,186 tests, 17 mock e2e, export, 17 journeys OK, zero STOP (run 136, S-007 unit 4). |
| Row in hand | S-007 Log tab (packet 007). Done: count line (cab94ba), tally and To finish chips (e93248e), Cases · Progress segments and ⋯ menu (this commit; /log fold 12 controls, worse than 9). Written, uncommitted: day wrap-up (features/log/wrapUp.ts, WrapUp.tsx, tests/wrap-up.test.ts, haptics row). |
| Next step | S-007 (record controls against 7, D-61), then K-34/K-35 calendar screens, then packet 029 core if GAS2-CL-1 stays (a). K-39 waits on the owner's icon art. |
| Uncommitted intentions | Wire WrapUp into the Cases segment; trim the fold (× N as one cycling control, Same as last as secondary); then swipe (Y-11c, first Reanimated import: measure bundle), perf with 1,000 cases. |
| Owner items waiting | GAS2-CL-1, GAS2-ICON-3, TestFlight check 287 on a build from main, icon candidates (D-64), checks 284–286 and outstanding 246–283, gas-dev prompt 12d, GAS2-S004-1/2, GAS2-S005-1, J-K33a, X-10, Y-16 and X-14. Defaults in OWNER-REVIEW. |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

- Run 135 (Claude) reviewed Codex's 74ae0d7 (docs only). S-006 rebuilt Today on `features/today/todayView.ts`.
  Repeat last stays on Today below search; templates moved to Log with press-and-hold. Keep the B-20d gate on
  "No case yet". CaseCard is now named by its visible text (S-043).
- Surface budgets count the 5 tab-bar buttons (GAS2-S006-1). Do not change the counting or raise a budget.
- S-002 needs an iPhone. S-004 and S-005 remain open for device checks and owner choices.
- No live tests from cloud. Use only synthetic data. No production access or build upload.
