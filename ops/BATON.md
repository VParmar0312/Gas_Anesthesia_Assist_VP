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
| Held by | nobody (Claude Code ended run 124) |
| Updated | 2026-12-12 |
| Branch | `claude/kind-galileo-r1lt00`; `main` fast-forwarded to it at the end of run 124 |
| Last pushed commit | git log -1 origin/claude/kind-galileo-r1lt00 |
| Last reviewed commit | 1f743ec (B-14a reviewed in run 124: sound; findings L-30, X-13) |
| Starting checks | 992/992 tests after run 124 work (988 at pick-up), 15/15 browser tests, 8/8 helper tests; npm audit 9 moderate in the cloud (HANDOFF said 43 from the Mac, X-13) |
| Row in hand | none |
| Next step | B-15 component library with Y-11b (PLAN §5 next row); X-13 on the next Mac run |
| Uncommitted intentions | none |
| Owner items waiting | Build TestFlight; checks 246 (Face ID), 247 (procedure at a glance), 248 (optional, spare phone). Verify prior gas-dev deployment separately. J-K33a and X-10 remain owner choices. |
| Do not touch | gas-prod; `apps.acgme.org`; the bundle ID; v1 content without a cited Corrections row |

## Hand-over note

- Run 124 (Claude) picked up from Codex run 123. Review of 1f743ec: the lock session logic and tests are sound;
  L-30 records the fail-closed edge when the capability query throws. X-13: the audit count differs by machine.
- J-K01 turned out to be covered by the 457 Phase M setups (Jaffe 6e, original words): duration stated in 416,
  blood loss in 388, position in all 457. E-19 shows that primer on the case page behind a tap (B-40 holds).
- L-30 done: no-passcode phones drop the lock even if the capability query threw. Ledger 551/806.
