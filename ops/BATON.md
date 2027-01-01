# Baton: the run in hand

One screen, overwritten before every push. It says what the last model was doing when it stopped, so that the next one goes on from there.
After a switch of model run `python3 scripts/pickup.py` (`ops/guides/MULTI-MODEL.md`). The fuller record is `ops/HANDOFF.md`.

- Only the lead changes this file, in the same commit as the work it describes, before the push.
- No secret, no patient detail, no chat text: rows, files, commits, the next step.
- "Last reviewed commit" moves only after the incoming model has read the diff since it (X-05).

| Field | Value |
|---|---|
| Held by | Claude on the Mac: craft session K1 (typed text and privacy), in hand |
| Updated | 2026-12-31, evening, during K1 |
| Branch | claude/craft-k1-lead: papers, sheets, native cover, phone backups, update rule and their review fixes. Not in it: origin/claude/craft-k1 (4b750f4b: K1 units 1 and 2 joined, not passed) and origin/claude/craft-k2 (522560f6: K2, mostly built; its `ops/audits/craft-k2/README.md` is newer than the copy here) |
| Last pushed commit | the parent of the commit that holds this line, on claude/craft-k1-lead. origin/main is at e7eed67e |
| Last reviewed commit | c05be962. Each unit of C3 was read by one or two who did not build it (the rulings: `ops/design/FLOWLINE-2.md` section 13) |
| Starting checks | `ops/HANDOFF.md` section 3 has the numbers of e7eed67e. No gate has run on the lead branch yet; the review fixes alone passed 5,037 of 5,037 unit and 208 of 208 browser tests |
| Row in hand | T-K1.1 (ages and weights), then T-K1.2 to T-K1.6 and S-903. What stops them: `numbers-open.md` and `names-open.md` in `ops/audits/craft-k1`; the measuring kit is in `kit/` there. S-951, S-940, S-891, S-834 wait for a second simulator look |
| Next step | (1) Mend the two lists, one unit at a time; somebody who did not build it reads each, with lines of their own. (2) The simulator run of 71504ea0 found two things, in hand in worktrees k1-pull (S-940: Start a case needs two pulls while the keyboard is up; then look again at S-951) and k1-cover (S-891, S-834: the switcher cover a few frames late; runtime n4); a last simulator look follows. (3) S-903, a long paste that freezes. (4) Gates on both engines, the whole diff read, `main`. (5) The tag `build-a` (T-C3.P); the owner makes Build A. Then K2: it starts by merging `main` into claude/craft-k2 and goes on there |
| Uncommitted intentions | Typed text, in this Mac's worktree `scratch/ultracode/wt/k1-join` (ages, with an earlier names draft). k1-n and k1-w also hold uncommitted files: look before you remove one. k1-old is the frozen old code for comparisons: never edit it |
| Owner items waiting | `ops/FOR-REVIEW.md` |
| Do not touch | gas-prod; the live ACGME site; the bundle ID; v1 content without a cited line in `ops/CORRECTIONS.md`; `ops/prompts/CRAFT-PROGRAM.md` (its checksum is in D-123) |

## Builds and their runtime strings

An update reaches only a build with the same string. The strings live in `expo/tests/runtime-version.test.ts`: append an entry, never edit one.

- `2.0.0-n0`: Build 0 (C0a, 24 Dec 2026). `expo-updates` added. Nothing is ever published for it. No record says that it was made.
- `2.0.0-n1`: C1.0, 25 Dec 2026. Build A's native modules. No record says that a build was made with it.
- `2.0.0-n2`: C3.1, 29 Dec 2026. The same modules, the engine no longer counted. Build 1.1.16 (commit e7eed67e, 31 Dec 2026) has it.
- `2.0.0-n3`: K1, 31 Dec 2026. Native cover, phone backups, the update rule. In the code now, for Build A.

A session prepares an update with `python3 scripts/testflight.py update` on `main`; only the owner publishes it (`ops/guides/TESTFLIGHT-LOOP.md`).
