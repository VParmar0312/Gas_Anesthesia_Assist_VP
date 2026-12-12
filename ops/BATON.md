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
| Held by | Nobody (Codex ended run 129) |
| Updated | 2026-12-12 UTC |
| Branch | `codex/gas-v2-129`, finished for fast-forward to `main` (D-33). Check both remote tips before pickup. |
| Last pushed commit | `git log -1 origin/main` after fetch |
| Last reviewed commit | b5cdf27 (Claude run 128, compared with ac45d19). Incoming model reviews b5cdf27..HEAD. |
| Starting checks | 1053/1053 tests, 15/15 mock browser tests, 8/8 helper tests, audit 9 moderate in cloud |
| Row in hand | None. Ledger 601/854. |
| Next step | B-15 Component library with Y-11b on iPhone. Check D-31 only with a consenting resident. |
| Uncommitted intentions | none |
| Owner items waiting | Signed build checks 265–275 plus 246–264 if skipped. Verify gas-dev prompt case-build-2026-12-12d. J-K33a, X-10, Y-16 and X-14 retain their defaults. |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

- Run 129 (Codex). See [the results and failure history](audits/run-129.md), [run log](RUNLOG.md) and [handoff](HANDOFF.md).
  No clinical edits, live portal use, backend changes, native dependency changes or build uploads.
- [GitHub verification](https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP/actions/runs/49020800207) passed on c8e347a including all-platform export. B-05 records the checkout runtime warning.
- Test synthetic Quick Log, earlier board to Plan, missing details, Trash, repeated interruptions and filing resume.
  Only a matching list read confirms filing. If acknowledgement may have preceded a failed local write, check the
  actual list before any retry. The browser covers mock forms and local UI. It cannot verify a native session.
- [Preparation](evals/accuracy.md) has four low scores and two evidence gaps. E-23a needs matching deployment evidence.
  X-13 needs the Mac audit. L-27 and faculty review remain open for public launch.
- Keep [the offline welcome study](design/welcome-study.html) and [five ranked V3 proposals](v3/ROADMAP.md) outside
  the shipped experience pending owner review. V2 remains first. Do not redo J-K01 or E-19.
