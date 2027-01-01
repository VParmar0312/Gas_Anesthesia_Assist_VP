# Baton: the run in hand

One screen, overwritten before every push. It says what the last model was doing when it stopped, so that the next one goes on from there.
After a switch of model run `python3 scripts/pickup.py` (`ops/guides/MULTI-MODEL.md`). The fuller record is `ops/HANDOFF.md`.

- Only the lead changes this file, in the same commit as the work it describes, before the push.
- No secret, no patient detail, no chat text: rows, files, commits, the next step.
- "Last reviewed commit" moves only after the incoming model has read the diff since it (X-05).

| Field | Value |
|---|---|
| Held by | Claude on the Mac: craft session K1 (typed text and privacy), in hand |
| Updated | 2027-01-01, morning, during K1 |
| Branch | claude/craft-k1-lead: papers, sheets, native cover, phone backups, update rule and their review fixes. Not in it: origin/claude/craft-k1 (4b750f4b: K1 units 1 and 2 joined, not passed) and origin/claude/craft-k2 (522560f6: K2, mostly built; its `ops/audits/craft-k2/README.md` is newer than the copy here) |
| Last pushed commit | the parent of the commit that holds this line, on claude/craft-k1-lead. origin/main is at e7eed67e |
| Last reviewed commit | c05be962. Each unit of C3 was read by one or two who did not build it (the rulings: `ops/design/FLOWLINE-2.md` section 13) |
| Starting checks | `ops/HANDOFF.md` section 3 has the numbers of e7eed67e. No gate has run on the lead branch yet; its full check at 671e3d19: 5,046 of 5,046 unit and 208 of 208 browser tests, typecheck, lint and content 0 |
| Row in hand | Four units, each in its own worktree with a builder and two readers: ages (T-K1.1, wt/k1-join), names (T-K1.2, wt/k1-names), techniques (S-461, S-433, S-468, wt/k1-words), page weights (S-760, S-811, S-812, wt/k1-page). The long paste (S-903) is checked and waits in wt/k1-speed. None is in this branch yet. S-940 and S-951 are closed |
| Next step | (1) Ages, then names, then the other two and the long paste, one commit each. (2) S-984 and S-909, the attending rows, rooms, devices, the sentence rows, S-910, S-783, in that order; then two patients (S-985), S-815 and the mark (S-963). (3) One simulator look on the final build. (4) Gates on both engines, the whole diff read, `main`. (5) The tag `build-a` (T-C3.P); the owner makes Build A. Then K2: it starts by merging `main` into claude/craft-k2 |
| Uncommitted intentions | Typed text, in this Mac's worktree `scratch/ultracode/wt/k1-join` (ages, with an earlier names draft). k1-n and k1-w also hold uncommitted files: look before you remove one. k1-old is the frozen old code for comparisons: never edit it |
| Owner items waiting | `ops/FOR-REVIEW.md` |
| Do not touch | gas-prod; the live ACGME site; the bundle ID; v1 content without a cited line in `ops/CORRECTIONS.md`; `ops/prompts/CRAFT-PROGRAM.md` (its checksum is in D-123) |

## Builds and their runtime strings

An update reaches only a build with the same string. The strings live in `expo/tests/runtime-version.test.ts`: append an entry, never edit one.

- `2.0.0-n0`: Build 0 (C0a, 24 Dec 2026). `expo-updates` added. Nothing is ever published for it. No record says that it was made.
- `2.0.0-n1`: C1.0, 25 Dec 2026. Build A's native modules. No record says that a build was made with it.
- `2.0.0-n2`: C3.1, 29 Dec 2026. The same modules, the engine no longer counted. Build 1.1.16 (commit e7eed67e, 31 Dec 2026) has it.
- `2.0.0-n3`: K1, 31 Dec 2026. Native cover, phone backups, the update rule. Never built.
- `2.0.0-n4`: K1, 31 Dec 2026. The cover stands ready beforehand. In the code now, for Build A.

A session prepares an update with `python3 scripts/testflight.py update` on `main`; only the owner publishes it (`ops/guides/TESTFLIGHT-LOOP.md`).
