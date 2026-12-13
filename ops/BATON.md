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
| Held by | Codex, run 131 |
| Updated | 2026-12-13 UTC |
| Branch | codex/gas-v2-131 from 2c7c0a1 |
| Last pushed commit | git log -1 origin/codex/gas-v2-131 |
| Last reviewed commit | b5cdf27 (Claude run 128). Codex continuing from 2c7c0a1. |
| Starting checks | 1061/1061 tests, 15/15 mock browser tests, 8/8 helper tests, audit 9 moderate in cloud |
| Row in hand | D-31g history and weekly review regression passed. Pending case accessible as Confirm even with a missing attending. |
| Next step | Record release checks and prepare handoff. B-15 and Y-11b on iPhone remain next. |
| Uncommitted intentions | none |
| Owner items waiting | Signed build checks 276–280 plus 246–275 if skipped. Verify gas-dev prompt case-build-2026-12-12d. J-K33a, X-10, Y-16 and X-14 retain their defaults. |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

- See [run 130](audits/run-130.md) and [run 129](audits/run-129.md) for verification, failures and recovery.
  No clinical edits, live portal use, deployments, native dependency changes or build uploads.
- The editor replay types in both orders, injects failed writes and repeats shortcuts without a reload.
  Start a case and Quick Log share explicit heights. Native detents remain open. Check the keyboard,
  focus, VoiceOver, switching apps, Face ID and returning from Crisis. All three modal surfaces check cover.
  Atlas exports have a local [metadata check](design/IMAGE-POLICY.md). Consent and pixel review remain manual.
- 2b3c107 fixes the day boundary after af40a57. Run the overnight replay in HANDOFF §3. Fresh log
  actions take the current local day. Do not move a selected service date when the displayed label changes.
- Recheck earlier board to Plan, Trash, repeated interruptions and filing resume.
  Only a matching list read confirms filing. If acknowledgement may have preceded a failed local write, check the
  actual list before any retry. The browser covers mock forms and local UI. It cannot verify a native session.
- [Preparation](evals/accuracy.md) has four low scores and two evidence gaps. E-23a needs matching deployment evidence.
  X-13 needs the Mac audit. L-27 and faculty review remain open for public launch.
- Keep [the offline welcome study](design/welcome-study.html) and [five ranked V3 proposals](v3/ROADMAP.md) outside
  the shipped experience pending owner review. V2 remains first. Do not redo J-K01 or E-19.
