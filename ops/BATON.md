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
| Held by | Nobody (run 121 finished) |
| Updated | 2026-12-12 |
| Branch | codex/gas-121 from main 908ccad |
| Last pushed commit | git log -1 origin/codex/gas-121 |
| Last reviewed commit | 908ccad |
| Starting checks | 970 tests expected. Local generated Expo router types caused one lint warning (B-06k). |
| Row in hand | none |
| Next step | B-15 sheets with Y-11. Device review 240–245. J-K01 for the next sourced primer. See 3.0 plan inbox. |
| Uncommitted intentions | none |
| Owner items waiting | gas-dev deploy and signed TestFlight check. J-K33a and X-10 remain owner choices. |
| Do not touch | gas-prod; `apps.acgme.org`; the bundle ID; v1 content without a cited Corrections row |

## Hand-over note

- Reviewed 123bd0c..908ccad. The airway additions are intact. See ops/LEDGER.md and ops/guides/TESTFLIGHT-LOOP.md.
- 980/980 tests, 15 mock browser tests, 24/24 flows when run alone. Check native timing, lock and reminders on device. No live deploy or upload.
