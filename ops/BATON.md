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
| Held by | Nobody: the 120th run ended cleanly (Claude Code) |
| Updated | 2026-12-11 |
| Branch | `claude/kind-galileo-r1lt00` (from `main` 123bd0c) |
| Last pushed commit | see `git log -1 origin/claude/kind-galileo-r1lt00` (the commit that changed this file) |
| Last reviewed commit | 123bd0c (the next model reviews everything the 120th run pushed after it) |
| Starting checks | matched HANDOFF §3 at start of the 120th run: 964/964 tests, `npm ci` exit 0 |
| Row in hand | none |
| Next step | J-K01 procedure primers (Jaffe 6e, one per procedure group); act on the owner's X-10 choice when given |
| Uncommitted intentions | none |
| Owner items waiting | redeploy `case-build` from the repository root (TESTFLIGHT-LOOP step 3); J-K33a choice A/B; X-10 choice A/B |
| Do not touch | gas-prod; `apps.acgme.org`; the bundle ID; v1 content without a cited Corrections row |

## Hand-over note (free text, at most 10 lines)

- The 120th run moved the per-run history out of `ops/HANDOFF.md` into `ops/RUNLOG.md` (X-09).
- It ended with every check in HANDOFF §3 matching (970 tests) and `main` fast-forwarded.
