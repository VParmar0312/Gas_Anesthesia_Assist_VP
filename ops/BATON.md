# Baton: the run in hand

One screen, overwritten before every push. It says what the last model was doing when it stopped, so that the next one goes on from there.
After a switch of model run `python3 scripts/pickup.py` (`ops/guides/MULTI-MODEL.md`). The fuller record is `ops/HANDOFF.md`.

- Only the lead changes this file, in the same commit as the work it describes, before the push.
- No secret, no patient detail, no chat text: rows, files, commits, the next step.
- "Last reviewed commit" moves only after the incoming model has read the diff since it (X-05).

| Field | Value |
|---|---|
| Held by | Codex on the Mac, K1 typed text and privacy, recovery in progress |
| Updated | 1 January 2027, evening |
| Branch | claude/craft-k1-lead: papers, sheets, native cover, phone backups, update rule and their review fixes. Not in it: origin/claude/craft-k1 (4b750f4b: K1 units 1 and 2 joined, not passed) and origin/claude/craft-k2 (522560f6: K2, mostly built; its `ops/audits/craft-k2/README.md` is newer than the copy here) |
| Last pushed commit | the parent of the commit that holds this line, on claude/craft-k1-lead. origin/main is at e7eed67e |
| Last reviewed commit | 735f7d73. An independent reader found S-1003 and inconsistent Expo instructions. Both fixes were reviewed before this push. |
| Starting checks | 735f7d73 passed both engines, 13 of 13 each, 5,056 unit and 208 browser tests. S-1003 passed 5,057 unit tests. Repeat both gates. See `ops/HANDOFF.md` section 3. |
| Row in hand | T-K1.1 ages and weights. Import retry S-654 and second review S-1003 are on the lead. Ages still fail S-996 and S-1001 in isolation. The overnight navigation fixture now starts the case on its own day (S-1002). No age draft is approved. Read `ops/audits/craft-k1/recovery.md` for the exact worktrees, patches and holds. |
| Next step | (1) Repair and independently verify each unit before applying it to this branch. Order is ages, names, techniques with the long paste, page weights, two patients. A trial in k1-last joined the first four with no conflict. (2) S-815, the age side of S-984, the rest of the long paste (S-986) and the mark (S-963). (3) One simulator look on the final build. (4) Gates on both engines, the whole diff read, `main`. (5) The tag `build-a` (T-C3.P); the owner makes Build A. Then K2: it starts by merging `main` into claude/craft-k2 |
| Uncommitted intentions | The originals and the frozen k1-old are untouched. Private backup and trial checkout under `scratch/ultracode/nx.noindex/rev/restart.SUIG6nhy/`. The backup inventory lists every dirty worktree. |
| Owner items waiting | Phone is iPhone 17 Pro, iOS 27.4. Sign out of Expo after builds and updates. Test server updates and paid checks on hold (D-165, D-166). Build A phone review is item 1 in `ops/FOR-REVIEW.md`. |
| Do not touch | gas-prod; the live ACGME site; the bundle ID; v1 content without a cited line in `ops/CORRECTIONS.md`; `ops/prompts/CRAFT-PROGRAM.md` (its checksum is in D-123) |

## Builds and their runtime strings

An update reaches only a build with the same string. The strings live in `expo/tests/runtime-version.test.ts`: append an entry, never edit one.

- `2.0.0-n0`: Build 0 (C0a, 24 Dec 2026). `expo-updates` added. Nothing is ever published for it. No record says that it was made.
- `2.0.0-n1`: C1.0, 25 Dec 2026. Build A's native modules. No record says that a build was made with it.
- `2.0.0-n2`: C3.1, 29 Dec 2026. The same modules, the engine no longer counted. Build 1.1.16 (commit e7eed67e, 31 Dec 2026) has it.
- `2.0.0-n3`: K1, 31 Dec 2026. Native cover, phone backups, the update rule. Never built.
- `2.0.0-n4`: K1, 31 Dec 2026. The cover stands ready beforehand. In the code now, for Build A.

A session prepares an update with `python3 scripts/testflight.py update` on `main`; only the owner publishes it (`ops/guides/TESTFLIGHT-LOOP.md`).
