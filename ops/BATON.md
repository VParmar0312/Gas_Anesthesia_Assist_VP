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
| Held by | Nobody (run 123 finished) |
| Updated | 2026-12-12 |
| Branch | codex/face-id-123 from main 16eaf82 |
| Last pushed commit | git log -1 origin/codex/face-id-123 |
| Last reviewed commit | 16eaf82 |
| Starting checks | 980 tests, 15 browser tests, 8 helper tests, clean web export, 43 moderate audit findings. |
| Row in hand | none |
| Next step | B-15 sheets with Y-11b. Device review 246 first, then 240–245. J-K01 for the next sourced primer. See 3.0 plan inbox. |
| Uncommitted intentions | none |
| Owner items waiting | Build TestFlight and check Face ID on iPhone. Verify prior gas-dev deployment separately. J-K33a and X-10 remain owner choices. |
| Do not touch | gas-prod; `apps.acgme.org`; the bundle ID; v1 content without a cited Corrections row |

## Hand-over note

- Reviewed 543a38f..16eaf82. B-14a fixes the Face ID loop. Only a real background exit starts the timeout.
- React replay with simulated iOS events passed for success, cancellation and manual retry. Check 246 still needs an iPhone.
- 988 unit tests and 15 browser tests passed. Exported web and iOS bundles. No deployment or Apple upload.
