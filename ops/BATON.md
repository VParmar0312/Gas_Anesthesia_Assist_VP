# Baton: the run in hand

One screen, overwritten before every push. It says what the last model was doing when it stopped, so that the next one goes on from there.
After a switch of model run `python3 scripts/pickup.py` (`ops/guides/MULTI-MODEL.md`). The fuller record is `ops/HANDOFF.md`.

- Only the lead changes this file, in the same commit as the work it describes, before the push.
- No secret, no patient detail, no chat text: rows, files, commits, the next step.
- "Last reviewed commit" moves only after the incoming model has read the diff since it (X-05).

| Field | Value |
|---|---|
| Held by | Codex on the Mac, K1 typed text and privacy. Recovery round stopped after the second independent review and context compaction (craft section 4.7). |
| Updated | 2 January 2027 |
| Branch | claude/craft-k1-lead: papers, sheets, native cover, phone backups, update rule and their review fixes. Not in it: origin/claude/craft-k1 (4b750f4b: K1 units 1 and 2 joined, not passed) and origin/claude/craft-k2 (522560f6: K2, mostly built; its `ops/audits/craft-k2/README.md` is newer than the copy here) |
| Last pushed commit | the parent of the commit that holds this line, on claude/craft-k1-lead. origin/main is at e7eed67e |
| Last reviewed commit | 3b434e32. Independent review led to S-1026 to S-1030. Later 51ace723 names Read as → Note in the replay. S-1029 compared 51 K1 frames with 42 matching C0b routes. |
| Starting checks | 578a029f passed GitHub and both engines (13/13 each, 5,057 unit tests and 208 browser tests). 48 extra commands passed across the first run and targeted reruns. Clean 91e5eff6 passed de-identification 252/252 and local TestFlight preflight. New case replay fails 37/297 on lead. See HANDOFF section 3. |
| Row in hand | T-K1.1 blocked. Do not apply v23. It passed 5,141 tests, then failed independent review. It fails 81/297 checks in the new replay. The blind set is unused. Read “Second review” in `ops/audits/craft-k1/recovery.md`. |
| Next step | S-1021, split record labels. Reproduce on the lead with `node ops/audits/craft-k1/kit/case-replay.cjs`. Repair separately from the rejected patch. Verify masking, stored ages, calculator inputs and outgoing text. Continue S-1022 to S-1025 and S-996. S-460 goes with names (S-1020, S-1017, S-1019). Then techniques, long pastes, edits, two patients and remaining K1 rows. Include S-987, S-988, S-990 and S-991 moved from C1 into K1.6. Recheck on simulators and both engines. Only after combined review move main and prepare build-a (T-C3.P). The owner makes Build A. Bring main into K2 after K1. |
| Uncommitted intentions | Preserve all 24 original worktrees in backup/worktrees, 14 dirty in backup/index.json. R is `scratch/ultracode/nx.noindex/rev/restart.SUIG6nhy`. Keep R/backup, R/ages and R/ages-v4.patch private. Use R/resume/verify-recovery.py to check both previews, the backup and R/resume/ages-v23.patch. Current viewer in R/resume/screens-5077dd98/preview/index.html. Never upload the backup. See the list below and the Build A inventory in recovery.md. |
| Owner items waiting | Phone is iPhone 17 Pro, iOS 27.4. Sign out of Expo after builds and updates. Test server updates and paid checks on hold (D-165, D-166). No decision due. The preview uses older C3 clips and K1 recovery screens. Questions 1 and 2 in `ops/FOR-REVIEW.md` are for L1, after Build A. |
| Do not touch | gas-prod; the live ACGME site; the bundle ID; v1 content without a cited line in `ops/CORRECTIONS.md`; `ops/prompts/CRAFT-PROGRAM.md` (its checksum is in D-123) |

## Interrupted work to preserve

The root holds the lead. In `scratch/ultracode/wt/`, keep k1-join (ages), k1-names (names),
k1-words (techniques), k1-speed (long pastes), k1-page (case edits), k1-two (two patients).
Earlier trials are k1-n, k1-n2, k1-w, k1-last. Never touch k1-old. Keep k1-cover, k1-native, k1-mend
(privacy), k1-sheet, k1-pull (navigation), k1-update (updates), k1-sim (mock), c3-6c, c3-7a (sheets and C3),
k2-b (filing) and papers (review). The timing baseline is in `scratch/ultracode/nx.noindex/rev/speed2-base`.

## Builds and their runtime strings

An update reaches only a build with the same string. The strings live in `expo/tests/runtime-version.test.ts`: append an entry, never edit one.

- `2.0.0-n0`: Build 0 (C0a, 24 Dec 2026). `expo-updates` added. Nothing is ever published for it. No record says that it was made.
- `2.0.0-n1`: C1.0, 25 Dec 2026. Build A's native modules. No record says that a build was made with it.
- `2.0.0-n2`: C3.1, 29 Dec 2026. The same modules, the engine no longer counted. Build 1.1.16 (commit e7eed67e, 31 Dec 2026) has it.
- `2.0.0-n3`: K1, 31 Dec 2026. Native cover, phone backups, the update rule. Never built.
- `2.0.0-n4`: K1, 31 Dec 2026. The cover stands ready beforehand. In the code now, for Build A.

A session prepares an update with `python3 scripts/testflight.py update` on `main`; only the owner publishes it (`ops/guides/TESTFLIGHT-LOOP.md`).
