# Baton: the run in hand

One screen, overwritten before every push. It says what the last model was doing when it stopped, so that the next one goes on from there.
After a switch of model run `python3 scripts/pickup.py` (`ops/guides/MULTI-MODEL.md`). The fuller record is `ops/HANDOFF.md`.

- Only the lead changes this file, in the same commit as the work it describes, before the push.
- No secret, no patient detail, no chat text: rows, files, commits, the next step.
- "Last reviewed commit" moves only after the incoming model has read the diff since it (X-05).

| Field | Value |
|---|---|
| Held by | Claude on the Mac: craft session K1 (typed text and privacy), in hand |
| Updated | 2026-12-31, afternoon, during K1's work on the papers (S-964) |
| Branch | claude/craft-k1-lead: papers only so far. Not in it: origin/claude/craft-k1 (4b750f4b: K1 units 1 and 2 joined, not passed, two tests red by the join) and origin/claude/craft-k2 (522560f6: K2, mostly built; its `ops/audits/craft-k2/README.md` is on that branch, the copy here is older) |
| Last pushed commit | 04f099c6 on claude/craft-k1-lead. origin/main is at e7eed67e; every commit after it is papers only |
| Last reviewed commit | c05be962. Each unit of C3 was read by one or two who did not build it (the rulings: `ops/design/FLOWLINE-2.md` section 13) |
| Starting checks | `ops/HANDOFF.md` section 3: 4,925 of 4,925 unit tests, 208 of 208 browser tests, gate GREEN 13 of 13 at e7eed67e |
| Row in hand | S-964 (the papers); the owner's notes placed in K1 (S-934, S-940, S-948, S-951, S-962, S-963); T-K1.1 (ages and weights), T-K1.2 to T-K1.5 (names). What stops the T-K1 units: `numbers-open.md` and `names-open.md` in `ops/audits/craft-k1`; the measuring kit is in `kit/` there |
| Next step | (1) Mend the two lists, one unit at a time; somebody who did not build it reads each, with lines of their own. (2) The native cover in the app switcher (S-834, S-891; D-151, D-153), the update rule (D-150), cases in phone backups (S-962, D-152). (3) S-903, a long paste that freezes. (4) S-821 on a Release build. (5) Simulator, gates, `main`. (6) The tag `build-a` (T-C3.P); the owner makes Build A. Then K2: it starts by merging `main` (with K1) into claude/craft-k2 and goes on there. Still to build in K2: S-822, S-519 (answered: D-157), S-524, S-747 (decided: the copy that was sent stays) and what is left of S-657 and S-666 |
| Uncommitted intentions | Builder work, not committed and not in any gate yet, in this Mac's worktrees under `scratch/ultracode/wt`: k1-native (cover), k1-sheet (typed sheets), k1-update (update rule). k1-n, k1-w and k1-join also hold uncommitted files: look before you remove one. k1-old is the frozen old code for comparisons: never edit it |
| Owner items waiting | `ops/FOR-REVIEW.md` |
| Do not touch | gas-prod; the live ACGME site; the bundle ID; v1 content without a cited line in `ops/CORRECTIONS.md`; `ops/prompts/CRAFT-PROGRAM.md` (its checksum is in D-123) |

## Builds and their runtime strings

An update reaches only a build with the same string. The strings live in `expo/tests/runtime-version.test.ts`: append an entry, never edit one.

- `2.0.0-n0`: Build 0 (C0a, 24 Dec 2026). `expo-updates` added. Nothing is ever published for it. No record says that it was made.
- `2.0.0-n1`: C1.0, 25 Dec 2026. Build A's native modules. No record says that a build was made with it.
- `2.0.0-n2`: C3.1, 29 Dec 2026. The same modules, the engine no longer counted. In the code now, for Build A.

A session prepares an update with `python3 scripts/testflight.py update` on `main`; only the owner publishes it (`ops/guides/TESTFLIGHT-LOOP.md`).
