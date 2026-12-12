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
| Held by | Nobody (run 122 finished) |
| Updated | 2026-12-12 |
| Branch | codex/testflight-122 from main 543a38f |
| Last pushed commit | git log -1 origin/codex/testflight-122 |
| Last reviewed commit | 543a38f |
| Starting checks | 980 tests, 15 browser tests, 5 helper tests, clean web export, 43 moderate audit findings. |
| Row in hand | none |
| Next step | B-15 sheets with Y-11b. Device review 240–245. J-K01 for the next sourced primer. See 3.0 plan inbox. |
| Uncommitted intentions | none |
| Owner items waiting | Verify gas-dev deploy and complete signed TestFlight build. J-K33a and X-10 remain owner choices. |
| Do not touch | gas-prod; `apps.acgme.org`; the bundle ID; v1 content without a cited Corrections row |

## Hand-over note

- Reviewed 908ccad..543a38f. X-12 reproduces two generated Supabase files blocking a build.
- Real Git checkout tests with simulated external commands. Eight checks pass. No cloud deployment or submission.
- A shallow clone at 543a38f fast-forwarded with both files present. Real npm ci and all 980 app tests passed before mock EAS. Same app as 543a38f.
