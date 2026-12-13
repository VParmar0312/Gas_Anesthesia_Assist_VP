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
| Held by | Codex, run 134 |
| Updated | 2026-12-13 UTC, run 134 |
| Branch | codex/gas-v2-134 → main (fast-forward only) |
| Last pushed commit | git log -1 origin/codex/gas-v2-134 after fetching the branch |
| Last reviewed commit | 308f52b |
| Starting checks | 1,149 tests, 17 mock e2e, export, 17 journeys OK, zero STOP. End audit in ops/audits/run-134.md. 638/914 done. |
| Row in hand | Stopped per owner rule. S-004 and S-005 missed consecutive packet targets. S-006 untouched. |
| Next step | Next session S-004 via S-037. S-002 needs iPhone. Check S-041 OR overage and S-042 Board warning. Owner choices in OWNER-REVIEW. |
| Uncommitted intentions | None |
| Owner items waiting | Checks 284–286 and outstanding 246–283, gas-dev prompt 12d, GAS2-S004-1/2, GAS2-S005-1, J-K33a, X-10, Y-16 and X-14. Defaults in OWNER-REVIEW. |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

- [Run 134 measurements and failures](audits/run-134.md). See HANDOFF §3 for the full checks.
  Search the journey output for STOP. A stopped journey can exit 0 (S-029).
- S-002 still needs an iPhone. S-003 is on main at 0ec55f6. Keep the old detailed paste and board
  tools under More options. Retain review on removed identifiers, the date and the destination.
- S-004 at 54d0f66 and db5b4ff. Open `features/case/CasePage.tsx` and `caseView.ts` in expo.
  Stages and depth never change the draft. Keep Full by default. The item author decides whether
  a checkbox is shown. Dismissals apply only to suggestions on the same case. Never tune on the
  age, section or tool holdouts. Track S-028, S-030 and S-037.
- S-005. Keep Done on multi-select until GAS2-S005-1 is decided. `services/workspaceLog.ts`
  checks the queued write for missing fields. Explicit Finish later permits an incomplete entry.
  Do not touch filing. A pending submission requires list read-back before any new attempt.
- D-59 and D-60 resolved the intake. PLAN §5 orders the packets. Keep V3 proposals outside the app.
  No live tests from cloud. Use only synthetic data. No production access or build upload.
