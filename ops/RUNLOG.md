# Run log: Gas 2.0

**What this is:** the per-run history that used to sit in `ops/HANDOFF.md` §2, moved here verbatim on 11 Dec 2026
(120th run, X-09) so the handoff stays short enough to read on every model switch. Newest entries are near the top,
as they were. New runs add one entry at the top of "Runs" below; the handoff keeps only the current state.

## Runs

### Craft C3: motion and sheets; the first round of K1; K2 prepared • 27 to 31 Dec 2026 • Claude Opus 5.6 on the Mac
- Branch claude/craft-c3, f46c902f to the session-end commit. T-C3.R, T-C3.1 to T-C3.7 and T-C3.D closed; of T-C3.P the `build-a` tag is left, after K1.
- `main` moved after each unit: both gates green and a simulator run (iPhone SE and 17 Pro, iOS 26.2). Eighteen simulator runs. The last, r18, found
  that two fingers landing in one frame let a row act behind Crisis; four cures and three independent reads later 0 of 60.
- Of the first 38 gate runs of C3 nine were red, none by a fault of the app: tests that count on time (S-826).
- K1: crash texts, shared files and the speed of an import are in `main`; ages and weights, and names, are built and did not pass their last read (claude/craft-k1). K2 mostly built (claude/craft-k2).
- Tests 4,492 -> 4,925. S-888 (135 small findings) split into 13 rows; S-925 to S-933 opened.
- Not done: anything on a phone; iOS 18; the engine measurement; the `build-a` tag (after K1).

### Craft C2, rounds 4 and 5: bars, launch, signatures • 26 to 27 Dec 2026 • Claude on the Mac
- Branch claude/craft-c2, 49d747dc to the session-end commit. T-C2.6, T-C2.7, S-122, S-166, S-879, S-880 and S-883 closed; T-C2.5 stays in progress;
  S-873 to S-878, S-881, S-882 and S-884 opened.
- The system's bar items were built, passed their own reviews and a green gate, and were then switched off: checks on a Release build
  after that gate found Crisis under 3:1 after a change of light and dark. Two fixes each failed an independent re-check, the third its
  builder's own. The solid bar was then compared with a build of `main`, which showed one more fault of the branch (the
  tab bar, chosen label 1.1:1), mended in the same commit.
- The last check found the OR tab stuck on the crisis list. Counted on both builds it was older than C2 and as frequent on `main`
  (drug, Crisis, OR: 25 of 25 each); mended in febc7f05 (0 of 25), S-883.
- Tests 4,346 -> 4,492. Gate 13 of 13 at b5299271, 81dec41f and febc7f05. Three simulators, none on iOS 18. Nothing on a phone.

### Craft C2, round 3: controls, papercuts, notices and panels • 26 Dec 2026 • Claude Opus 5.6 on the Mac
- Branch claude/craft-c2, 6f3ce8fe to the round's records commit. T-C2.2, T-C2.3 and S-144 closed; S-871 and S-872 opened.
- Three builders in worktrees, a design critic and an adversarial reviewer for each, then two independent reads of the merged
  tree with a skeptic on every finding, and a reader of the last fix and these records. The first read found two must-fixes, the second none; four smaller faults of the first
  fix were mended. The simulators showed one more: the new third line on Today's case card put the foot of Crisis under
  the tab bar on an SE in glove mode (010eae80).
- Amber notices 109 on 144 clinical routes before and after; crisis pages 32 of 32 pictures identical to the byte.
- Tests 4,298 -> 4,346. Gate 13 of 13. Pictures on three simulators. Nothing on a phone.

### Craft C2, round 2: icons and state kit • 26 Dec 2026 • Claude Opus 5.6 on the Mac
- Branch claude/craft-c2, 5ae90114 to the round's records commit. T-C2.1, T-C2.4, S-130 and S-112 closed; S-870 opened.
- Two builders in worktrees, a design critic and an adversarial reviewer for each, then a reader of the whole diff, who found one
  must-fix (a message 1,667 pt tall with its cross off the screen) and, on a second read of the fix, two cases where a message
  still covered the Crisis row: 6 pt in glove mode at the largest text (0 now) and all of it on a 320 pt phone (0 now, except in
  glove mode at 1.24x and 1.35x text).
- Tests 4,257 -> 4,298. Gate 13 of 13. Pictures on three simulators. Nothing on a phone.

### S-807, S-808 and S-818: whose weight and age • 24 Dec 2026 • Claude Opus 5.6 on the Mac
- Branch claude/ultracode-s6, af4afe5d to f718a0eb. A relative's, a donor's or the next patient's numbers are left out on pages from an older Gas, on
  board cases and on a case's first line. A board case has its age now, so its calculators fill as those of a typed case do.
- Old code against new on 23,000 made-up pages: wrong weights 465 -> 50, right ones 2674 -> 3321 (board); wrong weights 645 -> 52, right ones 2285 -> 3311 (note added on an older Gas); wrong weights 894 -> 286, right ones 4229 -> 5288 (one pasted note).
- Three rounds of independent readers. The first two found faults in versions that had passed every test, one of them gate 13 of 13; `main` was held until
  they were mended. The last compared 519 ordinary inputs: a wrong number on 55 before, on 9 after, none of them new but an age one year off. New rows S-817, S-819, S-820 for older faults they found.
- Not looked at on a simulator or a phone.

### The iPhone Duo pass (S-247) • 23 Dec 2026 PST • Claude Opus 5.6 on the Mac
- Branch claude/ultracode-s6, eee651e9 to 43b6f6cb. Closed S-247, S-667 and S-668; S-669 and S-670 opened (faults of 3f18818c, severity 4,
  in no TestFlight build) and mended in part.
- Six independent agents read the layout, Back and 3f18818c; two more read the mends. The second read of the scroll fix found two small gaps
  (mended); the second read of the weight and name mends found them still wrong in older word orders, so both rules are to be replaced.
- Tests 3,800 -> 3,811. Gate scratch/ultracode/s247/gate2, 13 of 13. Not seen on a real iPhone Duo.

### UltraCode sessions 9 and 10 • 24 Dec 2026 • Claude Opus 5.6 on the Mac
- Same branch, claude/ultracode-s6, from 3d79914f. 84 rows closed, 94 added, 63 of those still open. Eleven units, each built in
  a worktree, read by another agent, mended, landed and tested again here.
- Large text on every tab; the ends of a case; filing corrections (S-495 to S-497, S-768); damaged records and restores; whose weight
  and age a line gives (S-690 to S-695, S-760, S-803 to S-806); identifiers in the plan form, own items and saved notes (S-700 to S-708,
  S-737, S-773, S-774, S-740, S-772); counts from lists that could not be read (S-734 to S-739, S-787 to S-790); drug pages and
  reversal pairs (S-721 and others); crisis pages and refused writes (S-725 to S-733).
- Clinical text changed: the cesarean set-up names glycopyrrolate 0.01 mg/kg, five adult set-ups the 5 mg maximum of neostigmine
  (Corrections table).
- Found late and mended: f3c96187 (this branch only, never on `main` or in a build) let a note about a parent change the case's
  weight. A read of the merged units found it (S-760); a second look at the mend found the same in a case's first line (S-803) and in a
  checklist line (S-804), and an independent read of that found it taking the patient's own weight away beside a nurse (7ca4bc34).
- Incidents: one builder deleted the folder `keep` in the session's shared scratch folder (contents unknown); one agent left an empty
  file and one ran checks outside the queue; a script that copied itself filled 5 GB and was removed. Nothing in the repository was touched.
- Tests 3,811 -> 4,131; e2e 208. Gate scratch/ultracode/s10/gateC, 13 of 13 at 7ca4bc34. Not seen: a real iPhone, VoiceOver, the live ACGME form.

### UltraCode sessions 6, 7 and 8, the close • 23 to 24 Dec 2026 UTC • Claude Opus 5.6 on the Mac
- D-122. Same branch, claude/ultracode-s6. 174 rows closed since 750681c9, 204 added, 72 of those still open.
- After the entry below: 7a and 7b finished (S-353 to S-356, S-360, S-095, S-096, S-471, U7.3 preferences by hand), a second bug bash
  (S-520 to S-584), U8.2 (S-548 to S-551), U8.1 on the simulator: 3 kill tests, the 7 smoke flows walked by hand, the update from
  the TestFlight build killed at four points, 58 of 58 cases (`ops/guides/DEVICE-SMOKE.md`).
- U7.5 to U7.8 not built. S-099 open (no real notification seen). S-247 open (needs the app-resizability skill).
- Found late and mended: S-648 (severity 4, calculators in the TestFlight build), S-651 (severity 4, a newborn's case took the
  mother's weight), S-655 (a case pressed once could be pressed again by Submit all after a backup or a reset).
- Independent reads: every app commit but the last, 3f18818c (two reviewers' mends, read by the lead only). The third and fourth reads still found faults in the lead's own repairs; each is in
  S-651 to S-656.
- Incidents, beside those below: a reviewer deleted a file named "a" in the shared scratch folder that it had not made (contents
  unknown); one reviewer's search printed ledger rows; four agents each ran one check outside the queue; one agent made and
  removed an empty /tmp/x. Nothing in the repository was touched by any of them.
- A new TestFlight build is wanted; expo-symbols and the dark splash (17 Dec) are native and not in the one on TestFlight (543a38f). Tests 2,767 -> 3,800; e2e -> 161. Gates scratch/ultracode/s6/gate/s8-reads (e0f0fbf4), s8-close (cb13b71c) and s8-end (the last app commit), 13 of 13 each.

### UltraCode sessions 6 and 7, and a start on 8, one sitting • 22 to 23 Dec 2026 PST • Claude Opus on the Mac
- D-122. Branch claude/ultracode-s6, aa3a9f9b to 6bac6ddd, 51 commits.
- 6a done: S-237, S-238, S-344 to S-349 (one record per case, ADR-007). 6b: S-343, S-240, S-245, S-350, S-460 part 1, S-351,
  S-470, S-352. 7a: S-243, S-246, S-239, S-097, S-467, S-241, S-242, S-244. 7b: S-357, S-361, S-098, S-358, S-359; S-099 stays
  open (no real notification seen). Session 8: the stranger review (U8.3) and its fixes S-486 to S-489, S-491 to S-493, S-497,
  S-498, S-499, S-500, S-513.
- Not started: S-353 to S-355, S-095, S-096, S-471, S-356, S-360, U7.3, U8.1 proof 2, U8.2.
- Kill test: 42 kills in the move to the new store and 3 kill points for the new write, 0 cases lost.
- The lead's own late fixes were read by someone else four times; each read found faults, fixed before `main` moved. The
  small changes after the last read (0477a3a0, 6bac6ddd) follow its own proposals and were checked with its scripts, not read
  again. What the reads leave is in S-505 to S-512 and S-514.
- Incidents: the S-348 builder made a stray commit (3ae90df4) in the main checkout and undid it with `git reset --keep`, never
  pushed; one reviewer read the ledger and handoff though told not to; one builder overwrote a scratch copy of a finished unit.
- Tests 2,767 -> 3,245; e2e -> 70. Gates scratch/ultracode/s6/gate/late (b9661beb) and final (6bac6ddd), 13 of 13 each.
- Owner items GAS2-S6-1 to S6-6; the ranked list is at the top of ops/OWNER-REVIEW.md.

### The four choices approved after session 5 • 22 Dec 2026 UTC • Claude Opus on the Mac
- D-121. S-436 (starters ask for ASA class and age), S-446 (three cards, then Show all). `case-build` deployed to gas-dev, 12 to 13.
- S-460 (names) is planned for session 6b, not built.
- Independent review: 4 findings, 3 fixed here, 1 is S-343 (6b). Seen on the iPhone 17 Pro simulator.
- Tests 2,693 -> 2,698. Gate scratch/ultracode/s5/gate/d121; browser checks scratch/ultracode/s5/end2.

### UltraCode session 5, second sitting • 22 Dec 2026 UTC • Claude Opus on the Mac
- Applied, in order: a9c85632 S-363 to S-365; 93879480 S-342; 70e103fd S-366 (D-120); 8c87f07a S-368; 99c71df0 S-256;
  b989f1c4 s5-g (S-263, S-268, S-270, S-299 to S-312, S-369); fd532b5f S-370; 5e2cbbff s5-h (S-272 to S-280, S-313 to
  S-320); e130fea4 S-207; cdadfe9c S-335, S-340; 0698b167 S-325, S-331, S-371; 3dd2d741 S-374; 39bfb8eb S-156;
  154cdf07 S-338, S-341; 740a054b S-400 to S-402, S-404 to S-408, S-422; 20d6e95e S-378 to S-380, S-384, S-390, S-398;
  95ab2a9e S-376, S-377, S-381, S-382, S-387 to S-389, S-391, S-393, S-399; 3f4e174e S-409 to S-418; 071c9570 S-445;
  44bb4676 S-448; d4b915d3 S-450 to S-453; 405e243b S-457; 1308c70c S-456; ae2fea0c S-455, S-458; 492bf6a7 S-454; 041809f3 import fixes after the simulator look.
- Second bug hunt: 55 confirmed findings, rows S-376 to S-425. Timed on Release builds: cold start and time to log (L-04,
  P-04). Native matrix scratch/ultracode/s5/native/end, 136 pictures.
- Independent review of the lead's own late changes: scratch/ultracode/s5/leadrev. It gave S-450 to S-458; looked at on the iPhone 17 Pro simulator on the final code: a typed line with a name and a hedged block, a skipped ASA question, To finish, the answer given on the case page, Delete and Undo, and the import of a list with names. That look gave two fixes (an imported "TKA for" with the name gone, cards with no space between them) and S-462.
- Tests 2,488 -> 2,693. Gate scratch/ultracode/s5/gate/close; closing browser checks scratch/ultracode/s5/end2.
- Owner items GAS2-S5-11 to S5-16; the ranked list is at the top of ops/OWNER-REVIEW.md.

### UltraCode session 5, first sitting • 22 Dec 2026 UTC (to about 05:30) • Claude Opus on the Mac
- D-117, same sitting as the session 4 END. U5.3, U5.4, U5.6 and U5.8 done on the simulator; U5.7 bug bash round 1: five
  personas, 62 reports, 62 confirmed (S-259 to S-320). One round only; the second was not run.
- Applied: 498a8624 S-249; e63a8d38 S-258; 65c49027 S-252 to S-254; f6ab0d28 S-326 to S-328; 06480a02 S-332, S-333;
  f56381bf S-156 (Pro only), S-337; daf118ce S-281 to S-298; 779a9be4 S-271 and U5.1, U5.2; d352c25f S-259 to S-262,
  S-264 to S-267, S-269.
- Built, not applied: s4-t1 (S-207), s5-g (S-263, S-268, S-270, S-299 to S-312) and s5-h (S-272 to S-280, S-313 to
  S-320); each has review findings open (BATON).
- 369b62dc S-339. perf-check on a quiet Mac: Log faster, Plan slower (S-342). Not run: U5.5 cold start and time-to-log on
  the Release build, the native matrix.
- Tests 2,397 -> 2,488. Gate scratch/ultracode/s5/gate/final; closing browser checks 31 of 31.
- After the sitting the owner approved all eight larger changes (D-118). Planned by four readers and a critic: rows S-343 to
  S-365, ops/design/APPROVED-CHANGES.md, sessions 6 and 7 split in two (GAS2-S5-7). No app code changed.

### UltraCode session 4 • 21 to 22 Dec 2026 UTC • Claude Opus on the Mac (two sittings)
- First sitting (D-115, D-116): U4.1 to U4.8 (S-085 to S-092), the mock ACGME guards, side rows and the first stranger
  review's fixes S-208 to S-215; paused before the END steps with main at df7d5988.
- Second sitting (D-117, from 02:31 UTC on 22 Dec): END checks at 96f2cc4d; closing stranger review and completeness critic
  (S-225 to S-235, phone item 416); an ideas round (S-237 to S-247, GAS2-S4-6 to S4-9). Fixed: a47f488b S-235, daee49ed
  S-216 and S-248, 98bc0dcf S-225/S-226, 5c14bad6 S-227/S-228, aa4d6412 S-229/S-230, e70517c4 S-219/S-220/S-222/S-224,
  40ebdd19 S-236/S-250, e55f45cb S-231, 3e122142 S-217/S-218/S-221/S-223.
- Tests 2,109 -> 2,397; flows 29 -> 43; e2e 21 and journeys 19 unchanged. Gate scratch/ultracode/s4/gate/close; native
  matrix scratch/ultracode/s4/native/end. S-207 moved to session 5.

### UltraCode session 3 • 19 to 21 Dec 2026 UTC • Claude Opus on the Mac (three sittings)
- First sitting (D-113, the owner's go with defaults): round 0, the leftovers of sessions 1 and 2 (9f1cc91 S-145,
  968f7ab S-159 with S-158 and S-132, db99397 S-160), the threat-model row T21 (6a987ee) and U3.1 the mock ACGME host
  (1b6852a). Stopped on the owner's word while offline (e67a4e9).
- Second sitting: U3.3 and U3.2 rebuilt and reviewed but not applied at the five-hour stop (9e8ad20; the held lists in
  ops/audits/ultracode-s3-held.md).
- Third sitting (D-114, "keep going until session 3 is done"): 716ee6c U3.2, 4d72c34 U3.4, fca9c24 U3.3, 1101282 U3.7,
  6ca4299 S-168 and S-169, c22f706 U3.5, 8c5676f S-171, 43b4a6f S-163, 6eb5778 U3.8, 0cde2b2 S-173/S-174/S-176,
  a346f7c U3.6, 6b5ed3c S-182, 85b252c S-178 to S-180.
- Tests 1,913 -> 2,109; e2e 17 -> 21; journeys 17 -> 19; flows 26 -> 29. END logs scratch/ultracode/s3/end3; native
  matrix scratch/ultracode/s3/native/end3 (SE and Pro; the Pro Max not compared, GAS2-S3-6). Rows S-161 to S-188;
  owner items GAS2-S3-1 to S3-6; phone items 404 to 408.

### UltraCode session 2, fourth sitting • 18 Dec 2026 23:30 UTC to 19 Dec 2026 • Claude Opus on the Mac
- On the owner's order: S-138, colour as one unit (S-077 with S-133), U2.8 rebuild (S-080), then the checkpoint package
  and the pause. START: 1,858 tests, no open feedback issues.
- 7ff7ecd and 2f0d98c S-138; eda4e3d U2.3c; 742d294 and 1e4a446 U2.8c; gates h4, h5b, h5d; native checks h4, h5b, h5c;
  main fast-forwarded at each gate. 422d884 the checkpoint gallery.
- Not applied as built: U2.8c's first patch (D-86 source lines; five review rounds), the inline number on iOS (fixed in
  1e4a446). Gate h5 failed on an environment fault (a stray `expo/node_modules/node_modules` link; lesson in HANDOFF §6).
- Tests 1,858 -> 1,913. END checks scratch/ultracode/s2/end4 (all exit 0; perf on a quiet machine closes S-078); stranger
  reviews of f06da50..787a049 (rows S-156 to S-160); native matrix on three devices compared with session 1. Paused for
  the owner, then session 3.

### UltraCode session 2, third sitting • 18 December 2026 22:01 to 23:00 UTC • Claude Fable on the Mac
- One hour on the owner's word. START: 1,848 tests on e711ef5, no open feedback issues.
- 43f0e14 S-117 and S-106 simulator checks, scripts/native-check.sh (S-140); 4b910c9 NATIVE_SHEET on (Y-11b);
  bf16c7e S-136; 47f11fc S-116 items 1 and 2; e54ada8 S-128; 0ba6e96 S-139 and S-124; d92d201 S-134 part;
  67d81bb S-135 part and S-125. Gate s2-hour3 and native check hour3, then main.
- Not applied: U2.3b (S-077; critic, rule 4, twice more). Found: S-138 bar text at the largest size on the SE.
- Tests 1,848 -> 1,858.

### UltraCode session 2 • 18 December 2026 UTC • Claude Opus on the Mac (program ops/prompts/ULTRACODE-PROGRAM.md)
- Continued on `claude/ultracode-s1` from session 1's resumed round 5 (U1.8 rebuilt and switched on, b881235). The app
  stopped from about 10:30 to 17:03 UTC; the owner said "continue" and then "keep going until the plan is done"; window
  to about 22:30 UTC.
- Applied (critic and review pass each): 1f24c10 U2.4; 98d7b56 U2.1; e6dc9cc gate, main; 3ab84c5 U2.5; 5b4c2bf U1.6c;
  fb50c1d gate and native check, main; 1a3bfcb U2.7b; 36e871c S-114; 446685f U2.6b (CaseCard conflict resolved with the
  builder's on-main patch); 0f840f3 S-129; 190b505 gate and native check, main; b5508d3 S-117; f73371f U2.2b
  (NATIVE_SHEET false).
- Not applied, rebuilt from their last patch with only the reviewer's fixes: U2.7 -> U2.7b, U1.6b -> U1.6c, U2.6 ->
  U2.6b, U2.2 -> U2.2b, U2.3 (twice; U2.3b stopped at the window's end, S-077). U2.8 blocked (S-080).
- Sheet spike 3fabfb0 (go; S-117 found). Stranger review and completeness critic of b881235..f06da50: records fixed in
  0c14993 (S-079, S-004, S-106 reopened; S-133 to S-140; TESTFLIGHT-REVIEW 393 rewritten, 397 to 400; GAS2-S2-5 to
  S2-8). OWNER-REVIEW c5fdc70: the asked-at-the-pause list and GAS2-S2-1 to S2-4.
- Tests 1,735 -> 1,848. END checks in scratch/ultracode/s2/end (numbers in HANDOFF §3).

### UltraCode session 1 • 18 December 2026 UTC • Claude Opus on the Mac (program ops/prompts/ULTRACODE-PROGRAM.md)
- Pickup from main 257700f on `claude/ultracode-s1`. START checks matched BATON (1,688 tests, e2e 17/17 after
  installing Chromium 1243, export, 17 journeys OK); test_testflight runs 9 tests (handoff said 8). No open `feedback`
  issues.
- Step 0: 3b78ede owner's export-compliance flag; da38a20 program and pointers; fce4943 `--port` on six scripts, X-13;
  d6d6cbc D-95 to D-111; 928de00 ledger table S-070 to S-102; f1a508b finish-line map; 1584f3b expo-symbols, dark
  splash, dev-client options; 3bcaff0 typed-routes cast; first native build (prebuild 45 s, build 201 s); shell spike
  (Y-11); ec50768 stranger review of d4214a1..257700f and runs 143-144, WIDGETS and RECAP memos; c74c089 baseline
  critique; 007f935 web baseline and boundary A.
- Rounds: 007c15c U1.1; 69e1179 U1.2; 1091099 U1.4; 7b8ccb1 U1.5; f686d7e U1.3; boundary B 782f0c5; ef92b9b U1.6 not
  applied (S-110, GAS2-U16-1); ef9ccf6 U1.7; 808a5ae and 2bdebf0 S-111; 860ce35 U1.8 not applied (Y-11 blocked), so the
  session stopped at the round 5 boundary (§4.7). D-112: owner allowed one more review cycle for U1.4 and U1.5.
- Reviews: mid-session stranger review of 257700f..a54f070 (12 findings: records fixed in d18540c, code in S-111); end
  stranger review of a54f070..860ce35 (8 findings: S-113, records fixed) and a completeness critic (17 gaps, closed
  in the end commit). 1,688 -> 1,735 tests. Owner items: GAS2-HQ-2 (urgent), GAS2-U16-1, and the
  running log ops/audits/ultracode-s1-needs-owner.md.

### Run 146 • 17 December 2026 UTC • Claude (milestone session: Y-05b batch 1)
- Pickup from main c4680b2 on `claude/y05b-lap-chole`. Claude held the baton last (run 145), so no pick-up review was
  due. Starting checks matched the handoff: 1,688 tests, export, e2e 17/17, 17 journeys OK. No open `feedback` issues
  (checked after the first commit, not before it: an order slip, nothing to act on). Environment: research.
- Textbooks by Drive file ID only: Jaffe 6e `1137_` (sections 7.5-7.7) and Barash 9e `3775_` (ch 43-46), kept in the
  scratchpad, never committed.
- Line audit before, setup-lap-chole only: 25 blocks, 11 checklist items over three lines (4, 5, 4, 5, 4, 6, 4, 6, 6, 5,
  4). Each re-read against its cited section; candidates measured in the rendered page (now `scripts/try-lines.js`).
- d4214a1: nine items reworded, nine Corrections rows; after 2 over three lines (both listed, GAS2-Y05B-1). Pins updated
  with notes; one test phrase ("check the tube after every change") kept by choosing wording that holds it.
- Stranger review of d4214a1: every drug, dose and number survives (1000 mg, 40 mg, 12-15 mm Hg, never above 15);
  conditions survive (if septic, for past severe PONV, if acutely ill). One mechanism dropped on purpose (carina rises
  with insufflation); the instruction and the endobronchial risk stay. Recorded in the Y-05b row.
### Run 145 • 16–17 December 2026 UTC • Claude (owner away, unattended loop)
- Pickup: Claude held the baton last (run 144), so no pick-up review was due. Starting checks matched the handoff:
  1,669 tests, 17/17 e2e, export, 17 journeys OK. No open `feedback` issues. Branch `claude/kind-davinci-8p5ff2`; main
  fast-forwarded with each push.
- Most open 2.0 rows wait on the iPhone, the owner, an attending or a signed build. Rows taken: Y-05a and S-004.
- 52aaec0 Y-05a unit 1: setup checklist items drew a bordered box inside the section's box; now flat rows (`Check
  flat`). Line audit, full export, 664 pages: checklist items over three lines 2,440 -> 1,841 of 11,499; Quick lines
  unchanged at 525 of 1,130. Target (0 over three lines, GAS2-32 b) missed; the rest needs rewording or hiding part of
  a line, owner question GAS2-Y05A-1 (default: nothing hidden).
- 27f4568 S-004 chips on single items: 123 setup items naming a Gas calculator hand-labelled first (92 linked, 31 not,
  `expo/tests/fixtures/item-tool-labels.json`), links authored in `expo/content/itemTools.ts`, chip opens the tool in
  the case's sheet. `scripts/item-tools-check.js expo/dist` 21/21. Review items 384, 385.
- Stranger review of both: the chip map was keyed by text, so a resident's own line with a setup line's words could
  borrow its chip; now keyed by item index, with a test. A source-pattern test (case-tools "draws the row") pins
  `tools: caseTools(c)` literally; kept the form instead of changing the test.
- 0fce184 M-12 labels (60 setups, seed 145, 30 tune and 30 held out) committed before any rule. 71ff4a1 the rule
  (`expo/content/setupGlance.ts`) and the page: tune 100%; blind held-out 1 position 21/22, duration 18/19 (missed
  95%), blood loss 19/19; a fix for the miss, then held-out 2 (18 unseen setups) position 14/14, duration 13/14 (missed
  again), blood loss 14/14. Page shows position and blood loss only (421 of 457 setups). Review of 71ff4a1: a decimal
  blood loss ("1.5 L") would have been cut to "1"; fixed with a test (none in today's text). Review items 384-386.
- M-12 duration rule revised ("or more", "Under", "Up to"), then a third blind set (25 setups never viewed this run):
  position 17/23, duration 16/17, blood loss 14/15, all below 95%. Position errors are all multi-approach setups, part
  rule and part a label convention that changed after the tune set. Glance taken off the page (`SHOWN` empty);
  GAS2-M12-1. Run stopped: second row in a row below target.
- End checks: 1,683 tests; 17/17 e2e; export; 17 journeys OK, 0 STOP; item-tools 21/21; a11y 28 routes axe 0, small
  targets 0; contrast 3,382 texts, 0 failures, min 5.42; flows 26/26; case-stage and states audits pass; surface
  budget 0 enforced failures.
- Owner answered GAS2-M12-1 (a), D-90. Position labels relabelled under the D-90 convention before the rule changed; rule
  abstains when the Positioning text names another position for another approach, stage or side. Blind set 4 (40 setups,
  position only, labelled first): precision 23/23, recall 23/27, targets met. Position chip back on 277 of 457 setup pages.
  The verbatim test's sanity count went from > 900 to > 850 values because D-90 drops about 100 positions; every value is
  still checked.
- Owner answered GAS2-Y05A-1 (c), D-91. Quick lines draw to three lines with a visible More, In-depth whole
  (`expo/features/QuickLine.tsx`, `scripts/quick-lines-check.js`): 525 → 0 over three visible lines outside drug pages;
  drug dose lines kept whole (GAS2-D91-1). Review: axe flagged the spoken name not containing "More" (WCAG 2.5.3); fixed.
  New row Y-05b for the checklist rewording batches. 1,688 tests.
- 18 Dec: sign-in templates written on gas-dev (the owner's SMTP sender was already saved); case-build v11 found to
  predate the de-identifier fixes (redeploy did not land); D-92 (considerations file), D-93 (final attending review).
- 18 Dec: D-94, studio-hq retired; knowledge, standards and the plugin marketplace copied into this repository and every live reference repointed.
- 18 Dec: case-build v12 deployed to gas-dev from the session (owner's go-ahead); deployed source identical to main.
- V-D52f1 looked at again: the midazolam and lorazepam labels give recovery and peak amnesia, not the duration and
  onset the pages list, so nothing changed.

### Run 144 • 16 December 2026 UTC • Claude
- Owner answered five items: accept all 19 corrections; AHA Part 9 PDF in Drive; case-build redeployed; calculator
  rulings to follow current guidelines; Progress to match what ACGME will show (D-88, D-89).
- bfffd48 R-2026-12a (D-88): Progress counts only cases that could be filed; a line under the heading names what is
  missing; QuickLog says a save counts once finished. c8b6c3c V-D52d/o (D-89): MAC-BAR 1.5 x MAC (sevoflurane 3.00%,
  desflurane 9.00%, isoflurane 1.73%), nitroglycerin printed range 0.5-5, sevoflurane MAC 2.0% kept, fasting schedule
  kept with Vetter 2024 beside it. f7b9eb6 V-D52j/f3: bicarbonate from the FDA label; the Drive copy of AHA Part 9 is a
  web print (no recommendation tables, no COR/LOE, no figures), so the numbered bicarbonate recommendation stays
  unverified on the page.
- 2c5569c V-D52t: naloxone pediatric line corrected (the label starts a neonate at 0.01 mg/kg; 0.1 mg/kg is its second
  dose in a child). de399df V-D52s: Gaba 3e Event 91 read from Drive, atropine 0.4-1 mg, so the v1 step stands; its
  pre-arrest epinephrine 10-100 mcg became row V-D52x and owner item GAS2-VD52-3.
- V-D52u label sweep, 15 of 44 drugs: e64d986 opioids (hydromorphone, alfentanil, remifentanil), c350d28 relaxants
  (rocuronium, cisatracurium, vecuronium; pancuronium has no US label), d4a010a vasoactives (phenylephrine, ephedrine,
  norepinephrine, nicardipine, labetalol), af9a73f/b33efe7 antiemetics (droperidol note corrected to the label's ECG
  requirement; ondansetron; promethazine).
- Rows V-D52v and V-D52w hold a subagent's read of the fentanyl, sufentanil and morphine labels, marked not verified in
  the main tree. Studio rules v2 propagated into studio-hq (the subagent decision D-85 was only in this repo's copy).
- V-D52u continued to 30 of 44 drugs: 964d090 volatiles (sevoflurane pediatric MAC bands and the real compound A rule;
  desflurane contraindicated for pediatric induction; isoflurane infant MAC 1.87%, not 1.6%; nitrous oxide has no
  clinical US label), 05acd66 sedatives (midazolam's milligram sedation ceiling and boxed warning; dexmedetomidine's
  pediatric load; lorazepam's smaller-of-the-two rule and nothing under 18; ketamine's 4-6 mg/kg IM kept),
  72d7989 vasoactives II (epinephrine 0.3 mg IM cap under 30 kg; vasopressin 0.01-0.07 and 0.03-0.1 units/min;
  dobutamine's atrial fibrillation and hypovolemia demoted to cautions; milrinone hypersensitivity only and children
  off-label; hydralazine's 20-40 mg usual dose; nitroglycerin's four added contraindications and tolerance;
  metoprolol IV thresholds and off-label rate control). 30 Corrections rows across the three units.
- 79776f1 E-03f, found while reading the dobutamine label: the de-identifier's date-of-birth cue matched any word
  starting with "dob", so a pasted plan lost "dobutamine" (and "borne" for "born"). Library false positives 82 -> 60
  spans, all 22 of the difference that one word; golden set unchanged (252/252, DOB 30/30, 0 false positives). The
  generated server copy was regenerated, so case-build wants a redeploy: owner item GAS2-C23-3.
- 83a5296 V-D52v/w: fentanyl, sufentanil and morphine labels re-read in the main tree after a worker restart; the
  subagent's findings held. Fentanyl and sufentanil bands are case totals, no v1 value changed; morphine's intrathecal
  line (DURAMORPH 0.2-1 mg once) and contraindications corrected.
- 3c97741 sign-in: the owner reported the email still has a link. gas-dev has no custom SMTP saved, so the templates
  cannot change (Supabase refused a session's API write, entitlement_required); guide Step 0 rewritten, C-32 blocked.
- 5ef73ee V-D52u: methadone (duration, contraindications, pediatric), idarucizumab (no contraindication), desmopressin
  (20 mcg maximum; hyponatremia contraindications incl. glucocorticoids), dantrolene (2.5 mg/kg stands). 6 rows.
- b8c8409 V-D52u last unit: scopolamine (3 rows), dexamethasone (1 row), calcium chloride and magnesium additive; the
  calcium arrest dose conflicts with label and AHA 2025, so V-D52y and GAS2-VD52-4. V-D52u done, all 44 drugs.
- add1c88 S-007: older-log notice now a one-time banner (/log 375x667 with 12 older cases: words above the fold
  76 -> 60, filled buttons on screen 2 -> 1). c684605 S-007: the count line on all 8 ACGME log paths (was 3).
- Unattended block on the owner's word: 3c97741 sign-in diagnosis; 5ef73ee, b8c8409 V-D52u done; 336c24e etomidate
  and methadone labels; b91741b S-007 fold; 2761f94 Y-03g; 794b6b2 L-17; 84404c8 L-17a; 6814a19 L-11; 7a7bbda
  L-07a; 4a56af6 L-07b; 61b4454, 6ab7785, c4b1256, 922c17e S-004 chips (result, in place, suggested).
- 6a3246e meperidine pediatric line (Demerol label). Stranger review of 7d88479..HEAD (independent agent): no high finding;
  ac874a5 E-03g (a month glued to the DOB cue slipped through E-03f), 742a735 the low findings (role gating, stored
  before-log, chip checks and rounding, out-of-range weight, older-log errors, stale Siri notice).
- Catalog hash 6f7955b62ffa1ad2 -> 3858a84fadf62cbe across thirteen commits, each with a JSON diff naming the pages.
  1,637 -> 1,669 tests; 748 -> 764 rows done (1,027 rows); review items 356-383; 48 Corrections rows this run.

### Run 143 • 16 December 2026 UTC • Claude (research environment)
- Owner approved the sugammadex values; asked for label, guideline and textbook values with a quiet citation (D-86).
- Research hosts added with the owner's approval: DailyMed, accessdata.fda.gov, GINA, WHO, AHA (AHA still 403).
- 9a632e6: 19 Corrections rows; citeLabel.ts source line on the v1 Drug reference and drug pages; catalog hash de751c9ae6ae345a -> 6f7955b62ffa1ad2 (JSON diff: 15 rx- pages only). Contrast audit 0 failures (light min 5.45, dark 6.67); a11y audit axe 0, small targets 0 on /appstore/references, /library/drug-18, /library/rx-esmolol.
- V-D52n done (WHO overweight >= 25; v1 kept; BMI test). Records commit: D-86, D-87, TESTFLIGHT-REVIEW 354-355, GAS2-VD52-2, GAS2-D86-1. 1,633 -> 1,636 tests; 739 -> 746 rows done.

### Run 142 • 16 December 2026 UTC • Claude (owner away, unattended loop)
- Pickup review of a72b586 and 70e1754: clean. P-09b 8c5915f (eval records and eval:compare), L-10a fa6add1 (sources
  on hemorrhage, pediatric, cardiac-labs; chapters read from Drive), R-2026-12 de1467a (monthly competitor read; rows
  R-2026-12a-c; K-31 blocked on hosts). Stranger review of the three: the pediatric sources showed only on a library
  page in-app navigation never opens (pediatric screen showed "no external source"); the mm7-ch21 scope put "L-10a" on
  screen; `--json <fixture>` was read as an output path. All three fixed in the review commit. Tests 1,595 -> 1,606.
- D-52 content rulings: V-D52d 8152e67 (textbook views on the v1 Local, MAC and Drip tabs; BMI split to V-D52n,
  blocked on a WHO source; sevoflurane MAC finding V-D52o), V-D52e 0bde7a7 (Fluids and Blood views), V-D52f split per
  item into f1-f9 and f2 58ea131 (sugammadex dose by depth, 1 Corrections row). Literature from PubMed abstracts and
  M&M 7e ch 14, 15, 51 and Barash 9e ch 17 read from Drive. Stranger review of the three: 0 important; module header and
  the Corrections hash fixed. Audits on /appstore/calculators and /library/drug-17: axe 0, contrast 0 failures (the
  contrast script reads the default calculator tab only; the new cards reuse audited styles). Tests 1,606 -> 1,617.
- V-D52f7 45060ba (cited 'Gas follows' notes for metoclopramide, flumazenil, naloxone), V-D52p 874f273 (textbook
  section titles keep their case and lose internal ids), V-D52f8 da48a38 (ketamine: ASRA 2018 ceilings, full text read;
  gabapentin: Verret 2020 meta-analysis). No v1 value changed. Stranger review of the three: 0 important; the gabapentin
  note said Barash "cites" Verret, which was not checked (Barash ch 55 not read here), so it now says Barash reports the
  same 281-trial result; 'v1' in ten user-facing check notes became row V-D52q. Audits on eight changed drug pages:
  axe 0, small targets 0, contrast 16/16 pass (min 5.56; Quick view only, the notes sit in In-depth and reuse its
  styles). Tests 1,617 -> 1,622.
- V-D52q 630476d ('v1' in ten drug notes became 'this page' or 'the app's earlier'), V-D52f1 00d4c03 (meperidine 25 mg
  for shivering, Kranke 2002; ketamine 4-6 mg/kg IM, Green 2009; midazolam premedication, Barash), V-D52f3 de03ea1
  (epinephrine IM per WAO 2020 full text; norepinephrine 6 mcg boluses, Onwochei 2017; vasopressin in arrest, two
  meta-analyses). No v1 value changed. Stranger review of the three: 0 findings; every 'this page' reference checked
  against the rendered page (one vasopressin sentence that pointed at text drug-14 does not show was caught before its
  commit). Audits on eight drug pages: axe 0, contrast 16/16 pass (min 5.43). Tests 1,622 -> 1,625.
- V-D52f6 28ed54e (sevoflurane compound A from Barash 9e ch 18, read from Drive), V-D52g 2ba8029 (craniotomy esmolol
  and hip epidural strength as checklist differences with adopted views; M&M ch 48 read), V-D52h f403594 (pediatric
  succinylcholine card on the v1 Pediatric screen, Meakin 1989, beside the D-30 rule; anticoagulation citation guard).
  Stranger review: 0 important; the pediatric card now names Meakin 1989 in its text. Audits: drug-20, both checklists
  and /appstore/pediatric axe 0, contrast 0 failures (default tab; the Drug Doses card reuses audited styles).
  Tests 1,625 -> 1,628.
- V-D52m marked blocked (no PEEP-in-PE or bronchospasm dose source outside the research environment) and V-D52i
  blocked (the caudal-as-Epidural default is built; only the program's practice remains, the owner's). V-D52f5 11dee5d
  (amiodarone half-life from three PubMed reviews), V-D52f2 138c304 (neostigmine 50 mcg/kg ceiling and vecuronium
  25-50 min from Barash 9e ch 21, read from Drive; Schaller 2010; ESAIC 2023), V-D52f1 c4e502b (etomidate adrenal
  suppression 12 h or more: Cochrane 2015, Cherfan 2012). No v1 value changed. Stranger review of the three: the
  amiodarone note said "single IV dose" where the source says "single dose", and the etomidate note called v1's 8 h
  "too short" from ICU data and left the mortality sentence without a subject; both reworded. Audits on rx-amiodarone,
  rx-vecuronium, drug-16 and drug-2: axe 0, small targets 0, contrast 0 failures (min 5.43). Tests 1,628 -> 1,631.
- V-D52f1 28dccbb (pediatric propofol: Hannallah 1991, Aun 1992) and a3cce33 (hydromorphone about 6 times morphine,
  Dinges 2022; methadone half-life 5-130 h, Eap 2002). Review of both: audits on rx-hydromorphone, rx-methadone and
  drug-1 axe 0, contrast 0 failures (min 5.43). Then a false claim found: the propofol note said "this page's 2.5-3.5
  mg/kg" and the ledger said drug-1's Pediatric context shows it, both from reading DrugDetail.tsx rather than the
  page; opened on the web export, the section shows the label text. Note reworded ("the app's earlier pediatric dose"),
  test guard added, ledger and TESTFLIGHT 352 corrected. The run stopped here under its own rule (a claim reported as
  verified that had not been run). Tests 1,631 -> 1,633.

### Run 141 • 16 December 2026 UTC • Claude
- K-35b c3c13a8, P-09 db9320c, S-010 (Account guard), P-09f, L-10/L-07 999ba9b, J-NEURAXIAL 28ce02f, S-030a/b 4ccf2cb,
  C-23 (escalation), E-12 (rule-id test), S-030d (board procedure words). Four subagents (C-23, L-10/L-07,
  J-NEURAXIAL, S-030a/b) built in scratch clones and delivered patches; the S-030 patch lowered a recall floor and was
  reworked to keep it. Stranger review 428a616..4ccf2cb + C-23 patch: 0 important, 4 minor (F1 meter, F3 Corrections,
  F4 past-history obesity fixed; F2 cost -> GAS2-C23-2). L-07b attempted: `npm audit fix` bumps Expo patch versions;
  reverted. Tests 1,569 -> 1,595.

### Run 140 • 16 December 2026 UTC • Claude
- S-030 5e68eb4, C-15 5fe6203, C-08c 9cd6679, D-85 abd3fc6, C-20a 40aec05, C-06a 449d4ba then aa0a1f8 (review fix),
  S-068 f0524e7, S-067b 121a2ff, K-35a a79cdf7 (worktree), C-23 428a616 (worktree), S-069 ba24f06, W-03e 57ef28a.
  Stranger reviews of 842ab12..abd3fc6 (no important findings) and abd3fc6..428a616 (C-06a torn reads, fixed).
  Tests 1,550 -> 1,568; pg check 43 -> 45 ok.

### Run 139 • 14 December 2026 UTC • Claude
- Fourth part (15 Dec): C-20 audit b6a21dd, S-034d fbec351, C-31a c493b59, C-08a 5e00c0e, C-19 draft 8d29d16, S-034e ed73374 and 3154af7, S-030 6ba9cd3 and 0d86482, C-19a 953d51e. Stranger review of b6a21dd..5e00c0e found the S-034d address regression; fixed in S-034e. 1,465 -> 1,489 tests.
- Third part (15 Dec): C-14 00daf0d, S-034c 0bce6dd, C-08 374f754 (in progress), S-046a a6a84c4, C-08b e1038a2 (stranger review fixes). Each built by a worktree agent and re-gated here: 1,441 -> 1,465 tests, e2e 17, journeys 17, 13 audits, a11y 0. pg-migration-check checks 6 and 7 added.

Owner away; unattended loop. GAS2-34 attempted at the owner's request: not possible from the session (no auth-config
tool; Management API token request declined); gas-dev unchanged. Starting checks matched (1,217 tests). Review of
7250bac, 53e4f7c, 3489a0c, bb43478: S-061 fixed (Back from Preferences on /or/tools). S-055 done (e3bc887), S-056
done with it; S-054 units 1 and 2 (Add to case from library, drug, tool, Labs, ABG, Anticoagulation pages). Review
of e3bc887, d89f8ac and unit 2: axe, contrast and small targets clean, light and dark. Checks: 1,230 tests.
S-059 done (32eaf51, ACGME notice on Progress folded: first screen 107 → 51 words). S-008 unit 1 (4acac99, content
hash over every clinical string, 8 parts) and unit 2 (favourite star in the page header: drug-1 favourite 2,408 → 22 px
from the top). Review of 32eaf51, 4acac99 and unit 2: axe 0, small targets 0, contrast 0 failures, light and dark.
Checks: 1,243 tests. TestFlight checks 297–300.
S-008 units 3–6: note icon in the header and block images first (15fb794; Pecs photo 608 → 358 px), drug pages open
on the dose (9bad61c; 326 → 231 px), tier budgets in npm run readability (566 of 663 pages over a budget), Quick
sections after the first closed to one line (words on open 20,807 → 11,588 over 124 pages). The 160 px target is
not reachable under the title block (GAS2-S008-1). Review of the three: clean, plus note-editor focus fixed. A gate run
caught an off-scale font size before commit. Checks: 1,255 tests. TestFlight checks 301–303.
S-054 units 3 and 4: a drug's dose line into the case notes, word for word (01892ef); a setup checklist in part to
My checklists and onto the open case (eeb0ee6). Review of the two plus the fix: axe 0, small targets 0, contrast 0
failures with a case open (drug page, setup page ticked and added, case notes), light and dark; one finding fixed (the
partial copy was a third filled button, now secondary) and one row added (S-062). Checks: 1,264 tests. TestFlight
checks 304, 305.
S-062 done (89d46ea). S-009 units 1 and 2 (d362348 one crisis list on the OR tab; typography roles on the v1 screens,
text styles ≤ 7 on all six). Review of the three: clean; the App Store crisis row now reads as a crisis row. Two gate
runs caught test failures before commit (a pinned 11 px exception). Checks: 1,267 tests. TestFlight checks 306–308.
S-009 done: one Tools list (86b2012; /or/tools links 59 → 55, each App Store screen once), the 04 §3 page frame on the
four v1 tool screens (684cf8c; title in the page, bar title on scroll; crisis screens unchanged), tabular figures on
v1 computed values (c1475b7; width spread 18.5 → 1.2 px). Review of the three, light and dark: axe 0, small targets 0,
contrast 0 failures; no findings. Checks: 1,270 tests. TestFlight checks 309, 310.
S-054 done: ABG worksheet values into the case notes (78f9c2f) and Add from the Library on the case page (bbc07fa).
S-008 unit 7 (c86b8f4): Quick section state remembered per page type. Review of the three, light and dark: clean
apart from one fix (the ABG line now leaves off values the worksheet refuses, such as FiO₂ 0.5). Checks: 1,283
tests. TestFlight checks 311–313.
S-008 unit 8 (d45bc60: durations, angles and sizes marked like doses, 78.3% → 84.1% of numbers); S-008 now blocked
on GAS2-S008-1 only. S-010 units 1 and 2 (6bf0296 feedback row in Preferences; f4a680e depth follows the training
answer). Review of the three: clean apart from one fix (the role in Preferences now moves the depth too). Checks:
1,292 tests. TestFlight checks 314–316.
S-010 units 3–5: main site at onboarding fills the first log's site (cbf897e); a welcome sample note on a clean
phone builds a case on the phone only (fb505c9; zero requests off localhost); a Feedback header item on development
and preview builds (00f1172; production keeps the Preferences row, GAS2-FB-1). A gate run caught the S-049 pattern
test before commit; the header was restructured instead of changing the test. Review of the three, light and dark
(Today with the card, Capture with the sample, Preferences with feedback open, Today after Not now): axe 0, small
targets 0, contrast 0 failures (light min 5.70, dark min 8.54); one fix (a phone with v1.0.0 cases logged no longer
counts as clean). Checks: 1,301 tests. TestFlight checks 317–319.
K-33 and K-34 done (68dc82d, 8fe673f): Connect your schedule on Log → Rotations, link in the Keychain only, read
again on open, on return, every 6 h and by pull; the whole flow tested against a local fixture server with a synthetic
token (never in the store, a message or the console). K-35 unit 1 (45c008d): the calendar's day line under Today's
date and "Tomorrow: …" on Plan, controls unchanged. Review of the three with a synthetic calendar seeded, light and
dark (Today, Plan, Rotations): axe 0, small targets 0, contrast 0 failures (light min 5.45, dark min 7.71); two fixes
(Disconnect now shows a failure; a declared size over 5 MB is refused before the body is read). Checks: 1,314 tests.
TestFlight checks 320, 321.
K-35 unit 2 (d83bf23): the calendar's service orders Log templates; its site fills a draft only when it is a site
already logged (D-09); K-35 now waits only on GAS2-CAL-3. S-021 done (f1e3e19): a fresh 2026 Q4 set of 30 synthetic
plans, hashed before its one scoring run (every field 30/30 but age band 29 and setup 28); the misses became S-063 and
S-064. S-020 blocked on GAS2-S020-1 (D-61). S-063 (b4b69c4): an implausible age gives no age band. Review of the three:
one fix (one limit, over 120 years, for the reader's two paths and the board). Checks: 1,321 tests.
S-064 (57cac9f): a procedure named without an approach offers every approach's page, open first. S-029 (51128c2):
a stopped review journey exits 1 and is named in the last line (--report-only for the review pack). S-027 (1f206ed):
"ask about", "discuss", "offer", "question of" or a question mark make a technique conditional; labelled set of 10,
3/10 → 10/10. Review of the three (rules-2026-12-15e): "asking for epidural" and "GA ETT extubate deep?" lost their
technique, so the ask hedge needs about/re/regarding and the question mark must sit within two words; "radical
prostatectomy" offered only the open page, so stacked approach prefixes are stripped; no "or …" or "open reduction"
bare terms; a review-journeys run that runs no journey exits 1. Every golden and held-out set unchanged. Checks: 1,323 tests.
S-045 (684f1df): Today's hero Next line is the first item to do, two lines (21 of 381 curated heroes showed a know
line; now 0). S-042 (75622f9): Capture names an unreadable case, board or log store before a write (damaged-storage
notices 10 → 14 routes). S-032 (08c215f): the line audit opens closed sections (13,077 → 13,532 of 13,540 measured; the
8 left are named and expected). Review of the three: the case page's section Next line now makes the same do-first
choice; the line audit goes back if a click leaves the page. TestFlight checks 322, 323. Checks: 1,325 tests.
The owner allowed subagents (15 Dec). E-06g (bd09bc1): a caudal is read as Epidural (ACGME-RULES §4 convention; plan
golden anesthesia 49 → 51). K-42 (7e0c270): built by a worktree subagent, reviewed and merged with an RDATE cap;
Outlook VTIMEZONE zones and WKST. A read-only subagent review of the calendar feature found a token leak through
feedHost, raw UIDs and titles in shift ids, names in titles, refresh races and an unenforced size cap (rows K-48 to
K-52). K-51 (2ab5a2a): built by a worktree subagent, each fix with a test that failed before. K-48, K-49, K-50
(ebc097c): host name only, order-based ids, names dropped from titles (0 of 11 synthetic names kept; the first rule
over-stripped two existing titles and was narrowed). K-52: a redirect onto http is refused. Review of these: K-42 and
K-51 were read in full before merging; E-06g checked against direction words, negation and hedges. A third subagent
(S-028 labels) stopped on the usage limit and left nothing. Checks: 1,348 tests. Process slip: K-52 (c9619d7) was pushed when the wait loop timed out, before journeys and the audits had finished; check, e2e and export had already passed, and the remaining steps then passed (journeys 17 OK, a11y 0 issues), so no failing commit went out. The wait now checks X.txt before any commit. Z-02e: on a clean phone at 375×667 the use question sat under the welcome card with 0 of 4 choices above the tab bar (604 px); now the welcome card shows alone (last action at 392 px), and after Not now the question's four choices end at 563 px with Skip in the title row. flow-audit, swipe-check and review-pack put the sample card away first. Owner asked (15 Dec) for more subagents. Worktree agents built S-028 (curated labels, held-out 94%/92%), C-28 and C-31, S-046 (checklists you own), S-041 (OR tab 21→18 controls; blocked on GAS2-S041-1) and S-034 (per-row staff choice on a board); each was read and gated here before its commit. A read-only stranger review of ebc097c..aa9fcf7 found two S-046 bugs (moving an item while editing another overwrites it; removing an item drops every empty phase) sent to the S-047 agent to fix, a spoken-label mismatch on the case stage Log button, and rows K-53 and C-31a. Lesson: agents share the scratchpad path, and one overwrote the gate script mid-run (bash reads scripts as it goes); the gate now lives in its own read-only folder and S-034 was re-gated. The stage row's Log button is now spoken "Log: case done" / "Log: open the case log" (WCAG 2.5.3); review-journeys and shift-audit taps follow the new name. scripts/shift-audit.js had been failing for several runs (not in the gate): it stored rules-2026-12-12, so the results sheet hid the measurement it waited for; it now reads the version and counts from resultDetails.ts and is in the gate. Then merged K-53 (in progress, phone check), S-034a, S-034b, the S-046 review fixes, S-047 and S-048; each re-gated in the main tree (last: 1,430 tests, 13 browser audits, 17 journeys, a11y 0). A worktree agent found that a symlinked node_modules makes expo export build the main checkout's app; agents now hard-link it. Session closed at the owner's checkpoint (substantial build; owner items GAS2-S041-1, GAS2-C31-1, GAS2-C28-1 open). 682/962.

### Run 138 • 14 December 2026 UTC • Claude

Owner away; unattended ledger loop. S-052 done (a1dab35, swipe on case items; web JS +2.6 KB, Today first content no
regression). Y-11c done (7c897a5, swipe on Log history rows; repeat=<caseId>). S-007 Log sheet layout (08dcdfe;
returning-user sheet: ASA hidden behind the footer → visible; count line pinned). Stranger review of the three: a11y
and contrast audits clean; doc comment fix and tests/log-sheet-order.test.ts. TestFlight checks 292, 293.
Then S-057 done (7250bac, Preferences in five folds; 13,450 → 667 px), S-049 done (53e4f7c, gear on every tab
root; Back returns to that tab), S-060 (3489a0c): the S-052 "Edit list" spoken name failed WCAG 2.5.3 and
scripts/case-stage-audit.js since 1fbd91f, unnoticed because the loop gate did not run it; fixed. S-056 in progress
(OR tab without a case 2,365 → 1,233 px; pin to Today left for S-055). The run stopped on the stop condition "pushed
with a failing check". Checks: 1,217 tests, 17 e2e, export, 17 journeys OK, 0 STOP, case-stage and flow audits PASS,
swipe-check 11/11. TestFlight checks 294–296.

### Run 137 • 13 December 2026 UTC • Claude

The owner's dictated walk-through became rows S-050 to S-059 plus a 3.0 plan-inbox file for the three AI levels
(59cd944). Built S-050 (969f378): a checklist section with a ticked item now collapses; its rail fill uses flex weights
instead of a percentage height (iPhone check 288). Built S-051 (43fe6f6): citations behind ⓘ. Built S-053 (6f6a314):
the case page's drug, reading, calculator and risk blocks collapse; the page is 4,769 → 3,024 px with Setup open.
Wrote `ops/guides/ACGME-FILING-WALKTHROUGH.md` (S-058). Sign-in failure traced to the gas-dev Magic Link template
(GAS2-34, owner step). Checks at 6f6a314: 1,195 tests, 17 e2e, export, 17 journeys OK, 0 STOP. A worker restart and
a usage pause interrupted the run; nothing was lost. Then S-052 (1fbd91f): Edit list, Edit, Delete with Undo and
hold-to-edit on case to-do items, ticked ones too; swipe not built. /case/{id} 13 controls 37 → 33 words. Checks:
1,200 tests, 17 e2e, export, 17 journeys OK, 0 STOP. iPhone check 291.

### Run 136 • 13 December 2026 UTC • Claude

Owner feedback on TestFlight build 543a38f, which turned out to be from run 121: the owner's Mac copy was 150 commits
behind and had local edits to app.json, package.json and package-lock.json that stopped `git pull`. The Face ID loop
was fixed in run 123 (B-14a); B-14b and check 287 confirm it on a build from main. Planned at the owner's request:
packet 029 (checklists you own, S-046 to S-048), S-049 (Preferences from every tab), K-43 (choose the app icon), K-44,
nine more icon styles, and `ops/guides/V2-TO-V3.md` (what is left for 2.0, what 3.0 holds, models). Questions
GAS2-CL-1 and GAS2-ICON-3. No app code changed (0d15350). S-007 not started.

Then packet 007 (S-007), five units: cab94ba count line ("In your Gas log: Epidural anesthesia 2 → 3 of 40", CSE to
confirm); e93248e Repeat last × N tally and one-tap To finish chips; 3397887 Cases · Progress segments and ⋯ menu
(fold 9 → 12 controls, recorded as worse); 798d57b day wrap-up and a lighter fold (11 controls, 75 words, 1 filled).
Perf, Log with 1,000 cases on the same machine: 1,334 ms before, 1,213 ms after. Checks at 798d57b: 1,190 tests,
17 e2e, export, 17 journeys OK, 0 STOP. New question GAS2-S007-1.

### Run 135 • 13 December 2026 UTC • Claude

Started at 74ae0d7 on `claude/eloquent-fermat-pbed1y`; reviewed Codex's last commit, no open feedback issues.
S-006 (5eaba0d) rebuilt Today around the next case: date title, capture bar, hero case card, filing strip, pace and
week cards, Repeat last with hold-to-log; template shortcuts moved to Log (press and hold logs at once), checklists
and room setup to Plan, Airway and recently opened to Library. Primaries 2 → 0; controls 11 → 11 and words 65 → 66
missed their targets of 7 and 40 because the budget counts the tab bar (GAS2-S006-1). S-043 named the case card by
its text. At the owner's request (f323c55) the calendar feed (QGenda, Amion, iCal; packet 027, K-31 to K-37) and a 3D
app icon (packet 028, K-38 to K-40) were planned with four owner questions. Review found S-044 and S-045. Stopped
before S-007, whose control target would miss for the same measurement reason. See [audit record](audits/run-135.md).
Continued after the owner answered (D-61 to D-65, b019f7f): icon model and prompts (`ops/design/icon/PROMPTS.md`),
S-044 (73adf81), K-32 calendar parser with labels written first (6d1fce8, 68d520e; held-out kind 49/50), K-33 parser
half. Review found K-42. Next: K-34 connect screen, K-35, S-007.

### Run 134 • 13 December 2026 UTC • Codex

Started at 25ae661. Reviewed the previous handoff through that commit. No open owner feedback.
S-002 waits on the phone. S-031 (e095e41) restored the board default checks after the log sheet
move. S-022 (8e6f7e1) kept age bands in 36/36 development and 19/19 held-out texts. S-003 (0ec55f6) now
routes all four inputs through Capture and keeps the extended workflows accessible. See
[checks, decisions and failed attempts](audits/run-134.md). No clinical content or native changes. Three-commit review through 0ec55f6 found two follow-ups, S-034 and S-035.

S-004 (54d0f66 and db5b4ff) consolidated the staged case page and OR body, stored per-case
dismissals and moved detail editors behind buttons. The small-screen case has 40 words, 12 controls
and one primary. Collapsed controls 54 → 24. The control, held-out placement and tool precision
targets were missed. S-005 (2d5ab8b) now requires the explicit Finish later action for an incomplete workspace
write, including mixed batches. No changes to the submission protocol. Three-commit review through 2d5ab8b caught an earlier
Today label mismatch on a new two-case replay (S-040). The default route sweep had zero findings.
S-040 (308f52b) matched the name to the search caption. The new populated Today and OR checks pass in both
themes. All seven populated states had zero axe violations, zero contrast failures in 938 samples.
Stop after two below-target packets. Do not start S-006. See the run audit for measurements.

End checks on 308f52b. 1,149 tests, 17 mock filing tests, web export, 17 journeys OK, zero STOP.
28 routes with zero axe violations, 132 clean screenshots and 26/26 budgeted flows. Seven screens
over their surface budgets. S-041 tracks the OR overage. S-042 tracks a missing storage warning
at Board entry. The performance rerun passed after port 8098 was free. Release review still lacks
approval and fixtures for 663 entries. Nine moderate audit advisories. Ledger 628/902 → 638/914,
114 open for 2.0. S-002 needs an iPhone. Next S-004 via S-037.

**Run 133, Claude Fable, 13 December UTC.** From 9e19313 (= main); reviewed 9b54c7a..9e19313 (review pack and two
scripts, no product code). Z-03, the final review, superseding `ops/prompts/FINAL-REVIEW.md` §3 with the owner's
prompt: wrote `ops/v3/fable/00-EXECUTIVE.md` and 01–09 (diagnosis, market, vision and IA, design system "Flowline",
case-flow spec, 50 features, architecture, a proposal sorting the 258 open rows, master plan), 26 build packets with
`BUILD-PACKETS/INDEX.md`, and the plan-inbox entry `ops/v3/PLAN-INBOX/2026-12-13-claude-fable-master.md`. Built two
pieces no screen uses yet: `expo/content/logQuestions.ts` (c1ca0af) and `roles()` plus the `orDim` palette in
`expo/constants/theme.ts` (9b55a33). Checks: 1067 → 1085 tests, e2e 17/17, web export builds. Cut: the HTML mockups.
Not run: helper tests, iOS JS export, npm audit, any device check, any model call. No subagents were used. No clinical
content, dependency, native config, deployment or build upload. One finding for intake: a pain case with an open ASA
question stays owed. Continued at the owner's word: packet 001 (Z-02b) built, typed attending and site save on
blur, on Return and before logging; Planner journey 13 → 11 taps; 1088 tests, e2e 17/17, web export builds. Ledger
623/879. Continued again: packet 002 (B-15, still in progress): nine Flowline components in `expo/components/flow`,
`content/flags.ts`, `scripts/surface-budget.js` and `review-pack.js --metrics-only`; 1099 tests; /catalogue axe 0,
small targets 0, contrast 0 failures. Then the owner approved GAS2-FR1 (D-59) and the
intake ran (Z-04 done): Phase S added (18 rows), 256 open rows tagged with their stage, `scripts/finish_line.py`,
PLAN §5 and ROADMAP updated. Then S-024 (pain-case ASA question) and S-025 (typed attending and site
refuse patient information); 1102 tests. Ledger 627/897. Then S-005 (in progress): the case page's "Case done · log
it" opens a log sheet (`expo/features/LogFlow.tsx`) that asks only for owed ACGME fields and shows the entry before
logging; Planner journey 11 taps with 2 fields owed → 15 taps with 0 owed; 1110 tests, e2e 17/17, web export builds,
/catalogue axe 0. Then "Just log it" on the paste screen (`plannedForLog`, opens the case on its log sheet) and the
`answerChosen` haptic: pasted note → logged in 10 taps, 18 characters, 0 owed (packet target 5 not met; needs S-003);
1112 tests. New row S-026 (a review journey reports OK without reaching the case page). Then the owner accepted the defaults of GAS2-FR2–6
(D-60). S-026 done (the journey now reaches the case page: 9 taps, 18 characters). S-002: primary buttons per screen
measured (Today, case page and Log show two); the row waits only on the iPhone look. New row S-027 (a plan line
"Ask about TAP block" is read as a block that was done). 1113 tests. Ledger 628/899. Then S-004, first step
(no screen changed): `expo/content/caseSections.ts` places every to-do item in one of ten fixed sections, marks it do
or know, and filters by depth; hand-labelled fixture of 200 + 50 items; agreement 92.5% / 96.5% on the tuning sample,
80% / 86% held out (target 90% not met; row S-028). 1121 tests. Ledger 628/900. Step 2: the case page draws its checklist in
those sections (`expo/features/CaseSections.tsx`): collapsed with progress and the next item, the first unfinished one
open; Watch-for items have no checkbox and are not counted in progress (lap chole 20, not 24); a suggested item has
Accept and Dismiss. Controls rendered on the lap chole case page 88 (packet 004’s figure) → 54. Review journey "Power user C" had
been stopping since the S-026 fix without my noticing (the script exits 0 on STOP); fixed. 1123 tests. Next: S-004
step 3 (tool row, depth control, stage switch, one primary action).

**Run 132, Claude, 13 December UTC.** From 9b54c7a (= main); reviewed b5cdf27..9b54c7a (5 test lines rewrapped, none
weakened). Z-02: built `ops/review-pack/` (README, INVENTORY, 151 screens and 2 contact sheets, FLOWS with timed
journeys, CASE-FLOW-TODAY, METRICS, AUDIT, DECISIONS-DIGEST, FEEDBACK, COMPETITORS, TEXTBOOK-DIGEST) with new scripts
`scripts/review-pack.js` and `scripts/review-journeys.js`; regenerated `ops/v3/STATE-OF-2.0.md`. Findings became
Z-02a–e. Checks matched HANDOFF §3 (1067/1067, 17/17 e2e, audit 9 moderate). Competitor App Store screenshots could not
be viewed (mzstatic.com refused by the proxy). No product code, clinical content, deployment or build upload.
Ledger 621/879. Next Z-03 (owner runs the Fable session); build order otherwise B-15.

**Run 131, Codex, 13 December UTC.** From 2c7c0a1, no new Claude work, open PR or feedback at pickup.
D-31f/g/h (ad7a424, 8562ff0 and 09d9cde) save a pending tap before the page action, recover from a lost
reply at the list check and reject ambiguous rows. One mock submission across restart. f312824 checks
accessible actions. D-31i shortens the pending labels at 375 px. D-28a records the
missing route from filing to reconciliation. Preserve D-31 for real iPhone verification. No clinical changes,
live portal access, deployment or build upload. See [verification](audits/run-131.md), [checks 281–283](TESTFLIGHT-REVIEW.md)
and the [V3 baseline](v3/STATE-OF-2.0.md). Ledger 620/874. Next B-15 with Y-11b on iPhone.

**Run 130, Codex, 12 December UTC.** From fe2e5dc, no new Claude work, open PR or feedback at pickup.
D-08b and W-03k fixed a name truncated during typing and two plans from a double tap. B-15b and Y-11b1–3
added the shared editor and original calendar banner. W-09b/c covers repeated Today actions and distinguishes the
month form. B-14b checks cover and route focus on all three modal surfaces. H-35b checks atlas exports for
metadata before accepting new hashes. No clinical edits, deployment, upload or live filing. See
[verification](audits/run-130.md) and [device checks 276–280](TESTFLIGHT-REVIEW.md).
Y-04c/d checks both shortcut heights and the first Crisis tap. After af40a57, D-08c and W-03l/m fixed
midnight date drift in active preparations and fresh log actions. Ledger 616/869. Next B-15 with Y-11b on iPhone.

**Run 129, Codex, 12 December UTC.** Reviewed Claude runs 124–128 through b5cdf27. No open feedback or PRs.
Quick Log saves, board transfer, checklist matching, unanswered fields, calendar days and Trash now have interruption
and recovery tests. Filing resumes at list confirmation and checks the reviewed form, original date and later edits.
The builder drops stale retries and reports available provenance. Atlas zoom keeps the layers and orientation.
Added the offline welcome study, V3 proposal intake, release recovery guide and accuracy report. No clinical corrections,
backend changes or uploads. [Verification and remaining gaps](audits/run-129.md). [TestFlight 265–275](TESTFLIGHT-REVIEW.md).
Ledger 601/854. Next B-15 with Y-11b.

**Run 128, Claude Code, 12 December UTC.** No commits by another model since run 127; starting checks matched (1012/1012); no feedback issues. V-D52 (the D-52 rulings) split into V-D52a–m. **V-D52a done** (0682cd4): drug checks for idarucizumab (RE-VERSE AD 5 g), TXA (CRASH-2 8 h infusion added to the dose), calcium for MH hyperkalemia (kept; Rosenberg 2015), lipid (bolus over 2–3 min, maximum 12 mL/kg kept). **V-D52b done** (3c67bf0): LAST ventilation goal and midazolam 0.5–1 mg increments (Gaba 3e). **V-D52c done** (20acd45): VAE monitor ranking (Gaba 3e numbers), needle decompression 4th–5th intercostal space anterior axillary line (Injury 2016 meta-analysis), high-spinal ephedrine 5–10 mg (Gaba); DAS 2015 3 + 1 attempts and the weight-based heparin nomogram (Raschke 1993 RCT) kept. **V-D52k done** (e86fe9d): extubation dexamethasone 0.5 mg/kg gets max 10 mg (Anene 1996 RCT); magnesium 2 g over 20 min kept (Cochrane 2014). **V-D52l done** (e6452c7): a collapsed Sources panel on all 13 v1 crisis screens. Nine Corrections rows. V-D52j and V-D52m need the research environment. End checks: 1015/1015, e2e 15/15, export 0, audit 9 moderate, eval:plans anesthesia 49/52 others 52/52, eval:deid 252/252, eval:board 42/42 and 41/41, readability 663 pages / 13540 blocks / glance 7.7, a11y 21 routes clean, helper tests OK, rules in sync. Ledger 567/822.

**Run 127, Claude Code, 12 December UTC.** No commits by another model since run 126; starting checks matched (1008/1008); no feedback issues. Cloud-buildable rows from the baton. **V-calc-b done**: the v1 blood volume card now reads "Under 1 yr: 80 (term neonate 85, premature 95) | Child: 75"; the arithmetic is unchanged, and men stay at 70 mL/kg (D-52: Barash 9e, Hilberath 2015; neonatal bands M&M 7e Table 51-5, Bauer 1993). **V-calc pediatric defibrillation and epinephrine done** (a429593): v1 2 → 4 J/kg and 0.01 mg/kg match the 2025 AHA/AAP PALS algorithm; the labels add epinephrine max 1 mg and later shocks up to 10 J/kg or the adult dose, shown and not applied (D-14). **M-03a done** (294546a): adult airway equipment page and cheat sheet from M&M 7e Tables 19-3 and 19-5 and ch 19 text, depth from Barash 9e ch 28. Three Corrections rows. 1012 tests, 15 browser tests, a11y 21 routes clean. 559 → 562 of 809.

**Run 126, Claude Code, 12 December UTC.** No commits by another model since run 125; starting checks matched (1000/1000); no feedback issues. Cloud-buildable rows from the baton. **J-K24a done** (daily sodium correction cap from Barash 9e ch 16 Table 16-17, after the 2014 European guideline). **J-K51 done**: antibiotic prophylaxis page from Stoelting 6e ch 41 (ASHP/IDSA/SIS/SHEA 2013 Tables 41.1–41.2) and Barash 9e ch 8, with a test that counts all 305 cefazolin doses in the case setups. **V-calc antibiotic done**: v1 calculator clindamycin 600 → 900 mg, gentamicin 1.5 → 5 mg/kg (2 Corrections rows). **J-K51a done**: 35 Jaffe pediatric cefazolin doses → 30 mg/kg, PEG and port-access mitral 1–2 g → 2 g (D-52; Himebauch 2016, De Cock 2017; 2 Corrections rows). **M-03a** 3 of 4: antibiotic and pediatric airway cheat sheets plus a pediatric airway page (M&M 7e Table 42-6). 1008 tests, 15 browser tests, a11y 21 routes clean. 555 → 559 of 809.

**Run 125, Claude Code, 12 December UTC.** No commits by another model since run 124; starting checks matched (992/992); no feedback issues. B-15's remaining part (sheets) needs a phone, so the run took unblocked Phase J textbook rows. **J-K26 done** (3606262): PACU page (handoff, arrival, airway, low saturation, blood pressure, confusion and slow waking, cold, ready to leave) from Barash 9e ch 54, Miller's Basics 8e ch 39 and M&M 7e ch 56, plus the modified Aldrete and PADS tools; case-build prompt `2026-12-12d`. **L-31 done** (cbe4234): the de-identifier read lower-case "miss" as a title ("the spinal may miss sacral roots" lost two clinical words); eval:deid 252/252 and board 42/42 unchanged. **J-K52 done** (b2642ce): temperature page from Ehrenwerth 2e ch 14 and MGH Equipment ch 19. **J-K24 done** (56c39fe): electrolyte disorder page from M&M 7e ch 49. New row J-K24a (daily sodium correction cap). 1000 tests, 15 browser tests, a11y 21 routes clean. No existing clinical wording changed. 551 → 555 of 808.

**Run 124, Claude Code, 12 December UTC.** Picked up from Codex run 123 (`ops/BATON.md`, `scripts/pickup.py`); reviewed 1f743ec (B-14a): sound, two findings became rows, L-30 (lock on a phone with no passcode when the capability query throws) and X-13 (audit counts differ by machine: 9 moderate here, 43 on the Mac). No open feedback issues. **E-19 done** (c4ae1bc): "Procedure at a glance" on the case page opens the matched Jaffe setup's procedure summary, positioning and section; loads on tap (B-40). **J-K01 closed as covered** by the 457 Phase M setups (duration stated in 416, blood loss in 388, position in 457); **M-05 done**. **L-30 done** (2a540d8): `passcode_not_set` or `not_enrolled` now drops the lock; every other failure stays locked. 992 tests, 15 browser tests, 8 helper tests, a11y 21 routes clean, plan eval unchanged. No clinical wording changed. 547 → 551 of 806.

**Run 123, Codex, 11 December New York / 12 December UTC.** Reviewed 543a38f..16eaf82. No open feedback issues. B-14a fixes the owner's Face ID loop. With simulated iOS events on the mounted React cover, three successes still left the old app locked with a fourth prompt. The new code unlocks on the first success, holds after cancellation and accepts a manual retry. Eight regression tests cover both event orders, concurrent requests, stale results, startup and all three timeouts. 988 tests and 15 mock browser tests passed. iOS and web exports succeeded. No clinical or server changes. The signed build and iPhone check 246 remain with the owner. 547/804 rows done.

**Run 122, Codex, 11 December New York / 12 December UTC.** Reviewed the changes from 908ccad to 543a38f. No open feedback issues. X-12 (80c4c48) fixes the owner's post-deploy failure. Reproduced both untracked metadata paths in a disposable clone. The old helper stopped before npm. A shallow clone at 543a38f with both files present fast-forwarded in zsh, ran real npm ci and npm run check, then reached mock EAS. Eight helper tests now cover the normal path and real changes, including edits made before upload. 980 app tests, 15 mock browser tests, web export and ledger check passed. Plan parsing still scored 49/52 for anesthesia and 52/52 on the other fields. npm audit still reports 43 moderate findings. No live deployment, signed build, new clinical content or application changes. Ledger 546/803. B-15 with Y-11b is next.

**Run 121, Codex, 11 December in New York / 12 December UTC.** Reviewed 123bd0c..908ccad. D-58 records single-writer handoffs. 545/802 rows done. X-11 adds a helper for the owner's Mac. B-32a/b cover personal search and long case history. W-22/a makes logging retryable and date-specific. W-23 and Y-23 bring original equipment art and checklist progress to Plan. W-24 respects student log mode. J-K07a separates the machine checks. J-K30e handles conflicting measurements. E-33j limits staff sent with a reviewed plan. No v1 content edits or external deployment. See [audit](audits/2026-12-12-run121.md), [release guide](design/RELEASE-2.md) and [3.0 intake proposal](v3/PLAN-INBOX/2026-12-12-codex-companion.md). Next B-15 sheets with Y-11 and J-K01 primers for sourced content.

**120th run (12 Dec; owner input: the `case-build` deploy failed from `expo/`, and a request to set the repository up for two coding models in turn and for 3.0 planning; no feedback issues; `main` 123bd0c at start):** starting checks matched (964/964). **X-01 done** (f0a5852): the deploy step starts at the repository root. **Phase X added and X-02–X-09 done** (e26d2b2): `GEMINI.md`, `ops/BATON.md`, `scripts/pickup.py`, `ops/guides/MULTI-MODEL.md`, `ops/v3/` with `scripts/state_brief.py`, the V3-PLAN and V3-INTAKE prompts, and the run history moved here from the handoff (644 → 398 lines). **J-K30b done** (9749982): airway assessment tool (Barash 9e ch 28 Tables 28-7, 28-8B), prefilled from the case; prompt `case-build-2026-12-12c`. **J-K30d done** (37465a0): Plans A–D as case checklist items. Ledger 520 → 532 of 789. No existing clinical wording changed.


Run `python3 scripts/ledger.py summary` for the live table. On 6 December 2026 (end of the sixty-eighth run): **358
of 589 rows done** (A 7/7, 0 8/8, B 31/62 with B-29b in progress, C 1/26, D 47/56 (D-33a blocked on GAS2-28), E 23/51 (E-06g blocked on TESTFLIGHT-REVIEW 108; E-06a2 on phase C), G 43/46, H 39/49 with
H-39 blocked on the owner, K 1/18, M 60/64 with M-05 and M-08 in progress, V 98/101; the rest not started).

**Branch:** `main` holds all work (D-33): fast-forwarded to `claude/zen-hamilton-kczdm1` at the end of the
sixty-eighth run, after the checks in §3 passed. Start new branches from `main`.

**Plugin set-up (7 Dec; studio-hq session, no app code changed):** Phase P (9 rows, plugin-assisted audits) added;
`ops/prompts/PLUGIN-AUDIT.md` (one-time plan session) and a revised `ops/NEXT-SESSION-PROMPT.md` (D-01–D-51, phases W,
Y, Z, P, feedback inbox, build advice, plugin use per row). P-01 is blocked on the owner adding the plugins (HQ-11).

**Plugins (7 Dec, plugin-audit session, branch `claude/exciting-clarke-4wp4ea`, plan only, no app code):** none of
the studio plugins were in the session (`ListPlugins` empty; no expo, Callstack, app-intents, widgets, swiftui-pro,
swift-concurrency-pro, supabase, DeepEval or Security Guidance skill), so no skill helped and none can be judged
unhelpful yet. P-01 stays blocked (HQ-11). Done without plugins: P-04 measured baseline and P-07 manual security pass
(`ops/audits/2026-12-07-plugin-audit.md`). New rows: B-37–B-42 (performance; before numbers in each row), L-18–L-26
(security; high: L-18 de-identifier name shapes, L-20 app lock before the persistent ACGME session). Review notes in
`ops/THREAT-MODEL.md` §5. Rerun `ops/prompts/PLUGIN-AUDIT.md` in a new session once the plugins show.

**117th run (11 Dec; no owner input (GAS2-36 default A taken: iOS 16.4), no feedback issues; `main` 8f592c0 at start; owner asleep, asked to keep working until the limit):** **B-10 done** (2040c51): roles and selected/checked/expanded states on the v1 screens and Gas 2.0 buttons (role-less controls 120 → 0, controls with a state 0 → 107, axe 0; TestFlight row 211). **B-06a done: Expo SDK 55 → 56 → 57 → 58** (cfe8e5f, 37a633a, f7a264c; React Native 0.88.2, React 19.3.0, expo-router 58, gesture-handler 3, webview 14; iOS deployment target 16.4; `overrides` pin react-native-reanimated 4.7.1 and react-native-worklets 0.13.0 because expo-router 56+ asks for reanimated "*"); native diff 57 → 58 adds the UIScene lifecycle (SceneDelegate.swift) and `UIViewControllerBasedStatusBarAppearance`; expo-notifications 58 shows notifications while the app is open unless told otherwise, so `features/FilingReminder.tsx` sets `FOREGROUND_NOTICE` (all false); `npm audit` 28 (6 high) → 9 moderate, 0 high. **B-06i done** (2be13c6): `expo/metro.config.js` answers gesture-handler's optional reanimated/worklets imports with `shims/notInstalled.js` (throws, as when not installed): iOS bytecode 9,725,981 → 8,651,694 bytes (SDK 55: 6,780,764), web JS 6,104,245 → 5,384,634. **B-06j added** (web Today first content slower on 58; bisect 55 1,161 / 56 1,238 / 57 1,435 / 58 1,677 ms medians; CPU profile shows no new hot function; open until a phone measurement, TestFlight row 212). **E-30 done** (aff8e34: "Before the case" at the top of each case: checklist, room setup, attending preferences, questions, risk scores, calculators and what the ACGME log still needs, each done or to do; TestFlight row 213). **E-33h done** (21c4d1f set first, 2c5c36f): Start the case keeps the case, then asks the case builder in the background; the text sent masks board-parser findings in the line as written before the plan de-identifier runs (the plan de-identifier alone sent "Petrov, Ilya [NAME]") and board-form ages over 89 ("94F"). first-detail-golden (24 lines): board rules 8/21 normal lines every field right, rules + case builder 17/21 (13 fields filled, all correct; $0.0080). **W-03c, W-03d, W-03f done** (649d34b, from E-33h's misses): "adductor canal catheter" is continuous; "C/S" finds the cesarean setup; setup matching takes the line's age band and a line with no age is an adult. Board rules alone 8/21 → 11/21 (tuned on that set; plans, held-out, board and de-id unchanged). **W-03e** (carotid endarterectomy category disagrees inside Gas) and **W-03g** (board-form ages over 89 in pasted plans) open. **B-20 done** (B-20a d868296, B-20b 09a1534, B-20c 0217ac5, B-20d b01552f): one storage notice for any of the 24 stores that cannot be read (before: 3 screens showed an error, Recovery covered 6 stores); empty messages wait for load and never show over unreadable data; "no longer saved" pages show the notice instead; the ACGME tab shows plain words and Try again offline instead of a blank page; `scripts/states-audit.js` (36 routes × clean/damaged, 0 page errors; record `ops/audits/2026-12-11-states-audit.md`). TestFlight rows 211–216. Tests 870 → 896. **Lessons:** (1) A Metro `{type:'empty'}` module looks installed: code that checks for an optional package with try/require then crashes on `undefined`; answer with a module that throws, as a missing package does, and match every request from inside the package (deep imports too). (2) Compare bundle sizes only between exports made the same way: `--source-maps` exports come out smaller. (3) The scratchpad SDK pin script set @expo/vector-icons to ^15.0.2; it must stay ^15.0.3. (4) Two de-identifiers in a row: run the one that finds whole spans (board names) on the original text first; once the other has rewritten part of a name, the first one's finding no longer matches. (5) `git checkout <file>` to undo a temporary edit also throws away the file's uncommitted work; commit first or use a copy. (6) A store that cannot be read must never look empty: gate every empty message on `loaded && !error`. **Later in the 117th run:** **W-03g done** (e7e56cd set first, 444f9ce, d00d1a5): board-form ages over 89 ("94F", "pt 91 M", "Age 97") removed from pasted plans, with a temperature guard ("Tmax 101 F" stays); set 1/20 → 20/20, 0 FP; other sets unchanged; the server copy was regenerated, so **case-build needs a redeploy** (with E-11a, L-19c). 444f9ce alone fails the E-33c sync test (fixed one commit later). **Y-02 done (web part)**: `scripts/style-inventory.js` (16 font sizes, 5 weights, 22 backgrounds, 16 radii, 28 paddings; record `ops/audits/2026-12-11-style-inventory.md`); it found react-navigation's light grey behind every screen in dark mode, fixed with a navigation theme from the palette (a184cc0, 44 → 0). **Y-02b done** (1cae7fb): v1 text at 10–11 px → 12 px except the calculator tabs (11 px, no room on SE). **Y-06 done** (`ops/audits/2026-12-11-y06-accessibility.md`; `scripts/contrast-audit.js` takes `PREFS` for the increased-contrast theme): 2,618 text elements, 0 under 4.5:1 in all themes. **Y-06a done** (894e9fb): `increasedContrast()` in `constants/theme.ts` brings every ink to 7:1 on every surface (lowest 5.42 → 7.02:1). New rows Y-02a (Dynamic Type on a device). TestFlight rows 217, 218. Tests 896 → 901. **Lesson (7):** after any change to `utils/deidentify.ts` or `utils/clinicalWords.ts`, run `npm run gen:case-build` before committing; the sync test fails otherwise. **Next row (as of the HANDOFF refresh):** PLAN §5 order, Y phase: Y-03 heuristic review, Y-04 timed flows, Y-07, Y-08 microcopy, Y-09 tokens (measure against the Y-02 counts); W-03e needs the ACGME case log guidelines from the research environment; B-06j, Y-02a and TestFlight rows 211–218 need the new build. **End of the 117th run (after that refresh, not recorded until the 118th):** **Y-04 done** (aa5f725): `scripts/flow-audit.js` walks the IA §4 tap budgets on the web export (393×852, 4× CPU, clean phone, every tap counted, keystroke-level estimate of human time); 25 flows, 22 within budget; record `ops/audits/2026-12-11-y04-flow-audit.md`. **Y-04a done** (93f56de): two template shortcuts on Today's cases card once a case is logged; a template case from Today 3 → 2 taps (human ≈ 7.7 → 5.1 s). **Y-04b done** (0640681): the v1 stack header carries the Crisis button; crisis from a v1 screen opened through All tools 3 → 2 taps. **Y-03 done** (`ops/audits/2026-12-11-y03-heuristic-review.md`: 12 findings, none at severity 3–4): **Y-03b** (0dc9538) stack screens put Back top left and Crisis top right in one row (title 148 → 84 px) and a Gas 2.0 protocol has no Crisis button; **Y-03c–e** (b6f4577) no Back on the Log tab root, one name for the reading view ("View: Quick / In-depth", "Default view"), Plan's own subtitle (Discovery still checked for "Prepare"); **Y-03f** (Today tagline) open. **Y-07 done** (`ops/design/MOTION-HAPTICS.md`): **Y-07a** (fb216a6) error haptic `saveFailed`; Today's hold and Undo and the quick log's Undo were unawaited or unhandled; **Y-07b** (c8b4ff9) a write the phone refuses sets `writeError` (plain `NOT_SAVED` sentence, own notice without the recovery button) instead of the read error that said "could not read your case log" and showed "QuotaExceededError". TestFlight rows 219–221. Tests 901 → 912.

**119th run (12 Dec; no feedback issues; `main` fast-forwarded mid-run to 3338f72 so the owner could build, then to bcd4abf and at the end; owner asleep, asked to keep working until the limit, later asked for a TestFlight redeploy guide and switched model mid-run):** starting checks matched §3 (945/945). **J-K07 done** (b724e18): anesthesia machine checkout on Room preparation (15 items daily, 8 before each case; Ehrenwerth 2e ch 32). **J-K60 and J-K15 closed as duplicates** (G-30, G-35). **J-K32 done**: OR fire risk tool (`utils/fireRisk.ts`, Barash 9e ch 5); case-build prompt bumped to `case-build-2026-12-12b`. **J-K31 done** (09ae59a): positioning injuries page (Miller's Basics 8e ch 19). **J-K33 done** (e70aeac): eight additive sections on the Reversal page (Barash 9e ch 21; sources asa-nmb-2023, esaic-nmb-2023). **TestFlight copy-paste guide** at the top of `ops/guides/TESTFLIGHT-LOOP.md` (bcd4abf); `main` fast-forwarded to it. **J-K35a done** (2c9b920): four antiemetics, PONV plan chips, PONV cheat sheet (source ponv-2020). **J-K30 done, library part** (12d8ac0): `/library/airway-plan`, DAS 2015 Plans A–D; exam fields and builder split to J-K30b; new rows J-K33a (blocked on the owner), J-K30c. Ledger 512 → 520 of 778. `main` fast-forwarded at the end. No existing clinical wording changed.

**118th run (12 Dec; no owner input, no feedback issues; `main` 5ba7313 at start, branch `claude/kind-galileo-r1lt00` at d5ca534; starting checks matched §3 except tests 912 and ledger 498/760, both from the 117th run's unrecorded end):** **Y-08 done** (3ad4289; `ops/design/MICROCOPY.md`, 14 old → new lines; `tests/microcopy.test.ts`): Preferences' privacy paragraph said there was no account and no patient-specific AI, both untrue since Phases C and E; it now says what leaves the phone (L-13 inventory). Developer and internal wording replaced on 9 screens; 8 lower-case option groups read in sentence case through `Choice display={sentence}` (stored values unchanged). flow-audit now waits for each crisis tap's navigation (28069b7; a race counted 3 taps once). TestFlight row 222. Tests 912 → 914. **Lesson (8):** in a Playwright tap counter, wait for the tap's navigation before choosing the next tap; the tab bar is visible before the destination screen draws. Then **Y-09 done** (d6004a4; `ops/design/TOKENS.md`, `constants/theme.ts` typeScale/space/radius, `tests/design-tokens.test.ts`): iOS text styles (running text callout 16 pt), 4 pt spacing, four radii; Gas 2.0 routes 11 → 8 font sizes, 11 → 4 radii, 13 → 8 paddings, 9 → 4 gaps; `Txt` takes only scale sizes (type error otherwise); Today's two template shortcuts equal height on SE (66/86 → 86/86 px, Button `fill`). **Y-03f done** (Today's tagline only on a clean phone; "Log a case" 219 → 157 px). **Y-10 done** (2a1d53c; `/catalogue`, not linked from the tabs, every exported UI component in its states; `tests/catalogue.test.ts`); B-15 in progress (sheets left for Y-11). flow-audit waits for the first-run question (05d9a57; one run left it open and failed). Tests 914 → 921. TestFlight row 223. **Lesson (9):** a Playwright `isVisible()` check is one look; for anything that renders after a store loads, `waitFor` with a timeout. **Lesson (10):** snapping a style value set to a scale is safe to script only with a dry run listing every change; three of 73 needed a hand decision (tile padding for B-22, hero padding, search-field radius). **Later in the 118th run:** **Y-12 done** (bbf79b8: `Appear` fade over `metrics.motion.settleMs` 160 ms, none with Reduce Motion; Accordion, error notices, Saved/held notices). **Y-13 done** (v1 screens snapped to the tokens, 156 lines, values unchanged; `fillBehind` replaces `color + '22'`; before/after PNGs `ops/audits/shots/y13/`). **Y-11** support-checked and split into Y-11a–e (each needs a phone). **B-17, B-19** closed by audit; **B-19a** blocked on owner question **GAS2-38** (units; default metric only). **B-18 done** (onboarding's second card "About your training"). **B-30 done** (dca5b85: Library search also finds the resident's own prepared and logged cases, typo-tolerant, on the device; voice search split to B-30c, phone). **B-18a done** (51c7664: role "student" in the training card and Preferences; the Log tab becomes "Your case log" without the ACGME notice, progress and pace, How cases count, Counts toward and filing buttons). **W-13a done** (cae45fd: a Planner opens on the Plan tab; `app/index.tsx` waits for the saved preferences). **B-31 done** (40c3276: "Your note" on every Gas 2.0 Library page, de-identified with known attendings kept, store `gas:entry-notes:v1` (25 stores), in the plans-and-checklists backup, searched by Library). **G-28 done** (ARISCAT from Gupta 2020 Table 1 and Chikkala 2025 Table 1 via PubMed Central; a 2024 review's peripheral-incision 15 recorded as a discrepancy, Gas uses 0). The case-builder prompt lists ARISCAT, so its version is **case-build-2026-12-12** and `supabase/functions/_shared/caseBuild.json` is regenerated: the gas-dev deploy is still the owner's (with E-11a). Tests 921 → 945. TestFlight rows 227–230. **Lesson (11):** the PubMed connector's full text of an open-access paper is the way past journal sites this environment refuses; NCBI efetch (`db=pmc`, XML) gives the tables, which the connector flattens. **Lesson (12):** a new tool changes the case-builder prompt (its tool list): run `npm run gen:case-build` and bump `CASE_BUILD_PROMPT_VERSION`. **Owner request at the end of the run:** a first-run welcome tour with animations → rows Y-16–Y-22 and PLAN §5 item 13a; Y-16 (design memo and storyboard, `ops/design/WELCOME-TOUR.md`) can be the next plan session, the clips wait for Y-11 and M-09. **Next row:** B-15 (sheets with Y-11b, needs a phone) is the ledger's next row; buildable in the web preview: H-01, M-03a, B-11 bottom-third review, C-19 privacy policy draft (with Phase C). Also Y-11 native feel (SDK 58 check done: `expo-router/unstable-native-tabs` still unstable; react-native-screens formSheet with `sheetAllowedDetents`; RNGH `ReanimatedSwipeable`; `expo-glass-effect` 58.0.6 only transitive, not a dependency; every part needs a device check); Y-12, Y-13 (v1 re-skin to the tokens); W-03e needs the research environment; B-06j, Y-02a and TestFlight rows 211–223 need the new build.

**116th run (11 Dec; no owner input (GAS2-35 default A taken), no feedback issues; `main` 80aa603 at start; owner asleep, asked to keep working until the limit):** **B-06a step 1 (1c51f5c): Expo SDK 54 → 55** (React Native 0.83.10, React 19.2.0, expo-router 55): check 826/826, e2e 15/15, web and iOS export 0, render 18 routes 0 errors, prebuild ok, iOS target still 15.1; `npm audit` 29 → 28 (22 moderate, 6 high). Stopped at 55 because SDK 56+ raise the minimum iOS to 16.4: owner question **GAS2-36** (A: accept and continue to 58; B: stay on 55; default A). Native diff 54 → 55: expo-dev-client adds `NSLocalNetworkUsageDescription` and `_expo._tcp` to Info.plist and a build phase that strips both from non-Debug builds (TestFlight row 205 checks there is no Local Network prompt). **B-25 done** (c10c6cb): `scripts/a11y-audit.js` (axe-core 4.14.1 on the web export, 20 routes): axe nodes 24 → 0, targets under 44 px 7 → 0; record and VoiceOver checklist `ops/audits/2026-12-11-a11y-baseline.md` (TestFlight row 204). **B-24 done** (884a8a6, c42afc3): the pediatric preparation badge "PENDING PEDIATRIC / DEVICE REVIEW", four "unavailable" module texts, Discovery "MONOGRAPH PENDING" and the propofol status sentence removed (Corrections 2 rows); `tests/product-copy.test.ts` +4 patterns. **B-13 done** (one `components/ui/useReducedMotion.ts` hook for every stack and animation; v1 stack and crisis-card press now follow Reduce Motion; `tests/reduced-motion.test.ts`). **B-21 done** (`scripts/screenshots.js`: 21 routes × SE/15/Pro Max × light/dark = 126 shots, contact sheet, automatic checks for page errors, sideways overflow, cut-off and mid-word breaks). **B-22 done** (Library tiles broke "Pharmacology"/"Anticoagulation" mid-word on SE and 15: `utils/textFit.ts`, 2 → 0; review `ops/audits/2026-12-11-screenshot-review.md`; OR-on-SE layout finding → new row Y-03a). **L-09 done** (judgment reminder in About, `content/judgment.ts`; `tests/copy-check.test.ts` locks endorsement scan, reminder, D-51 Suggested markers, no vendor names on screens). **L-13 blocked** on owner question GAS2-37 (inventory `ops/audits/2026-12-11-privacy-inventory.md`: email, user ID, AI usage record leave the phone; compare with App Store Connect). **E-17 done** (`content/caseRisk.ts`: STOP-Bang, Apfel, RCRI pre-filled from the case's own text by rules, with evidence; negation → No, doubt/family history/conflict/former smoker → unanswered; tool screen takes Yes/No answers from the link via `choicesFromParams`; ARISCAT → E-17a, blocked on G-28). Tests 826 → 848. **Lessons:** (1) pin SDK versions from `bundledNativeModules.json` (`npm pack expo@55`); changelogs come from the package tarballs (`package/CHANGELOG.md`; expo, expo-router, webview and gesture-handler ship none). (2) `npx expo prebuild --platform ios --no-install` runs on Linux and shows the native diff; diff Info.plist, Podfile and pbxproj between SDKs. (3) React Native Web 0.21 ignores `accessibilityValue`; use `aria-valuemin/max/now`. (4) A hand-written `accessibilityLabel` that differs from the visible text fails WCAG 2.5.3 (Voice Control); let the visible text be the name. **Later in the 116th run:** **E-11 done**: 10 golden plans with an injection appended (`tests/fixtures/plan-injection.json`), checked by `npm run eval:ai` on raw and validated output (one paid run, Haiku low, $0.0054; injected markers 0/8 raw and validated; ASA 10/10); the attending was lost in 2 plans because the de-identifier took "Dr. Patel Ignore" as one name → **E-11a done** (cc2a52a: a titled kept staff name keeps itself and only the rest is hidden; server copy regenerated, so **case-build needs a redeploy by the owner**). **L-19c done** (untitled "John Smith is the patient": `proseNames` in `utils/deidentify.ts`; held-out set committed first 1/20 → 20/20, 0 false positives; fresh set never tuned on 15/15, 1/15 false positive "Blood Bank has two units ready"; eval:deid 252/252, board 42/41, library 82 unchanged after adding fontan/extracardiac/intracardiac to clinical words). **Y-03a done** (crisis chips open the no-case OR tab; first crisis control 454 → 198 px at all three sizes, all 7 protocols above the tab bar on SE; chips fixed for WCAG 2.5.3, axe 2 → 0). **E-16 done** (sex, creatinine, Hgb and Hct from the case for the adult tube tool, CrCl, blood loss model and expected rise; **correction:** W-06 filled the measured weight into CrCl's "Lean body weight" field, now never; tool notice "age 67 cm" bug fixed). **E-18 done** (`content/caseRoom.ts`: MS MAIDS room setup from the general preparation items plus each matched case type's Jaffe room items; one tap on the case page). **E-14 done** (`content/caseBasis.ts`: each run of checklist items shows its trigger phrase and source; triggers recorded on the history event at all 5 places a setup joins a case). Tests 848 → 862. **More lessons:** (5) for a de-identifier rule, commit the labelled set first, then measure once on a second set written after the rule and never tune on it: the honest number is the second one. (6) A list a test asserts can still be clinically wrong (CrCl weight): check each prefilled field's label against what is put in it. **Then:** **E-27 done** (case-builder questions get "Other" with every value the ACGME form takes, or a typed attending; `answerAsk` still refuses anything the form does not take). **E-25 done** (an offline or server-error case-builder call waits on the case as `buildPending`, one history note, retried on open and foreground at most once a minute and 5 cases a run, given up after 5 tries or 7 days). **E-28 done** (`content/planNote.ts`: plan note from the draft and plan form, or a pasted plan's own lines "As written"; editable, Copy, not stored). Tests 862 → 870. End checks: check 870/870, e2e 15/15, export 0, audit 28 (22 moderate, 6 high), eval:plans 49/52 anesthesia and held-out 4 × 24/24, eval:deid 252/252 0 FP, board 42/41, readability 0 over 40 words, pg-migration-check passed, studio rules in sync, a11y 0, screenshots 0 faults, perf Today 1,114 ms. `main` fast-forwarded to this run's last commit (after b56fa4d) at the end of the run (D-33). **Next row:** B-06a stays in progress on GAS2-36 (if unanswered next run, take default A: continue to SDK 58 with iOS 16.4); otherwise build order: E-30 (preparation page: the case page already holds E-14, E-16, E-17, E-18 and local attending preferences; shared preferences need Phase F), E-33h (first-detail golden set before any call), B-20, B-10 remainder.

**115th run (11 Dec; no owner input, no feedback issues; `main` a15e2dc at start):** **P-03 done** (f1b1412): `ops/audits/2026-12-11-expo-upgrade-audit.md`. The latest Expo SDK is 58 (58.1.2, React Native 0.88.2; 59.0.0 is tagged `next`). Trial upgrades of throwaway git worktrees: SDK 55 and 58 both install, type-check and pass 826/826; SDK 58 also passes e2e 15/15, exports web and iOS, renders 16 routes with 0 errors, and lowers `npm audit` from 29 (5 high) to 9 (0 high). It grows the iOS bytecode by 1.9 MB (expo-router 58 brings reanimated and worklets) and moves react-native-webview to 14 (the ACGME tab) and gesture-handler to 3, which only a device can check. Plan: one SDK per commit, 54 → 58 (B-06a, notes updated), then a TestFlight build. **B-06h done** (569a931): the SDK 58 lint rules (eslint-plugin-react-hooks 7.1.1, now an npm override) found 12 errors in 8 files; all fixed with behaviour unchanged (new `components/ui/usePagedCount.ts` for the Log and catalog pages; state adjusted during render instead of in effects; lazy `Date.now()`; latest-value refs in layout effects). New rows B-06h, K-30 (EAS Update, evaluate). Owner question added: should B-06a land on `main` before a TestFlight check (OWNER-REVIEW 115th run). Tests stay at 826. **Lessons:** (1) `npx expo install --check` and `--fix` call api.expo.dev, which this environment blocks; pin versions from the target SDK's `node_modules/expo/bundledNativeModules.json` (`npm pack expo@<version>`). (2) Trial an upgrade in `git worktree add --detach <scratch> HEAD`, not in a copy of `expo/`: tests read `supabase/`, root files and git. Remove the worktree at the end. (3) perf-check times depend on the machine: this run's container (restarted mid-session) ran Today at 1,400–1,600 ms against 939 ms last run, with the commit before and after B-06h equal. Compare builds only within one run, back to back. (4) Synthetic Log cases need lowercase techniques ("general"); anything else reads as damaged data and the Log shows the recovery notice.

**114th run (11 Dec; no owner input, no feedback issues; `main` 00dc002 at start):** **B-40 done** (c86d15f): the setup data is split into `expo/content/caseSetupIndex.ts` (320,315 bytes: id, title, aliases, summary, Jaffe section, sources, related; the start-up path imports this) and `expo/content/caseSetupBodies.ts` (1,809,759 bytes of section text, keyed by id). `caseSetups.ts` now only joins the two and is loaded the first time a setup page or a generated checklist needs it, through `setupById` and the lazy `quick`/`learn` getters in `content/setupEntries.ts`. **A new setup is now one record in `caseSetupIndex.ts` plus one body in `caseSetupBodies.ts` with the same id** (tests/setup-split.test.ts fails otherwise, and fails if app code imports `caseSetups` or `caseSetupBodies` as a value). Data checked deep-equal to the old file (457 setups). perf-check medians of 3, before → after: Today 1,063 → 939 ms, Plan 1,235 → 1,079 ms, Log 995 → 904 ms, heap Today 22 → 18.4–19.6 MB; bundle size unchanged by design. **B-41 tried and not adopted:** expo-router async routes for web split the export into 50 files but made every screen about 20% slower (Today 939 → 1,158 ms, Plan 1,079 → 1,306 ms), so `app.json` is unchanged. Tests 822 → 826. P-04's build rows (B-37–B-42) are all done; P-04 stays in progress for the dev-build cold-start measure on a device. **Lessons:** (1) Measure the most a refactor can gain before building it: emptying the setup bodies in a scratch export showed the ceiling (Today about 5–12%, heap −3.6 MB) in one export. (2) `Object.defineProperties` getters on catalog entries keep every consumer unchanged; spreading an entry (`{...e}`) would call them, so keep entries unspread on start-up paths. (3) Prettier moves `require(...)` onto its own line; put the `eslint-disable-next-line` comment directly above the `require` line, as in `services/supabase.ts`. (4) In bash, `cd x && ( … ) &` puts the `cd` in the background too; the next foreground command runs in the old directory.

**113th run (11 Dec; owner deployed case-build v8; no feedback issues; `main` 5dda2c6 at start):** L-29 done: v8 is listed on gas-dev and a synthetic "retired coal miner from Big Laurel…" was refused 422 ($0). Performance rows from the P-04 audit, each measured before and after with the new `scripts/perf-check.js` (B-42, cd5e5dd; web export, 393×852, 4× CPU throttle, synthetic cases seeded as `gas:cases:v1`): **B-38** Log history in pages of 50 with a memoized card and a deferred search: 1,000 cases 4,222 → 1,772 ms, DOM 8,229 → 631, filter 1,185 → 136 ms (3,000 cases 1,905 ms, DOM 631). **B-37** lucide icons imported one file each through `components/ui/icons.ts`: iOS bytecode 8,046,444 → 6,788,348 bytes, modules 3,313 → 1,707, web JS 7,099,145 → 5,230,549 bytes. **B-39** Plan/Library/Tools catalog in pages of 40: Plan 2,566 → 1,262 ms, DOM 5,662 → 648, heap 51 → 23.4 MB. Tests 820 → 822. B-40 (lazy case setups) not started: `content/caseSetups.ts` (2,113,804 bytes) is read synchronously by 11 modules (catalog, caseChecklists, boardChecklists, caseWorkspace, acgme/parsePlan, acgme/planOutput, ai/caseBuild, services/caseBuild, CaseWorkspace, paste-plan, case/new, today/preflight); a split needs a small index module (id, title, category, aliases) for search and parsePlan and a loader for bodies, with every consumer moved to it. **Lessons:** (1) `Screen` is a ScrollView, so long lists page with a "Show N more" button plus `useDeferredValue`/`useMemo` rather than FlatList; reset the page count in an effect on the filter inputs. (2) lucide-react-native's root import pulls all 1,600 icons into the Hermes bundle; deep paths `lucide-react-native/dist/esm/icons/<name>` need a module wildcard declaration (`types/lucide-icons.d.ts`). (3) perf-check times move between runs by about 10%; compare DOM counts and heap for structure, times for direction, and take before and after from the same script in the same run.

**112th run (11 Dec; owner deployed case-build v7; no feedback issues; `main` d8a5007 at start):** L-25a done: a synthetic "they farm in Elsmere…" was refused 422 by v7, which only code from 8e858c6 on does, so v7 also carries the daily ceiling (the 429 path needs a signed-in resident, TestFlight row 197). L-29 built (80e5f07), in progress until the owner redeploys (v8): `public.ai_hold` (service_role only) locks, re-checks both ceilings with holds in flight, and writes a worst-case row; the function corrects it after the answer (`deps.settle`), zeroes it on a model API refusal, leaves it at the worst case otherwise. Applied to gas-dev. New `scripts/pg-migration-check.py`: every migration on a throwaway local Postgres 16, 16 checks (concurrency with the lock 4 of 10 allowed, without it 10 and $15.30; privileges; the updated_at trigger P-08 could not exercise on gas-dev). Tests 819 → 820. **Lessons:** (1) this sandbox's proxy adds the eval token to every request to gas-dev's case-build, so a "no sign-in" probe from here runs on the paid eval path; there is no way to test the anonymous path from the cloud (one call, $0.0008, logged). (2) Local Postgres 16 is in the image: test SQL behaviour there, not on gas-dev. (3) There is no Deno here: type-check `supabase/functions/case-build/index.ts` with `npx tsc --strict --noImplicitAny false --allowImportingTsExtensions --resolveJsonModule --moduleResolution bundler` plus a small `.d.ts` that declares `Deno.env.get`, `Deno.serve`, the `npm:@anthropic-ai/sdk` default export with `APIError`, and `createClient` from `npm:@supabase/supabase-js`.

**111th run (11 Dec; no feedback issues; `main` 969b539 at start; gas-dev case-build still v6, so L-25a waits on the owner's redeploy):** P-08 done (eeb8c48): Supabase review memo `ops/audits/2026-12-11-supabase-review.md`; advisors 0 lints; built an index on `ai_usage(created_at)` for the day total and a trigger that sets `profiles.updated_at` (the resident's write on it revoked), both applied to gas-dev; `tests/supabase-schema.test.ts` checks every migration (RLS, no anon grants, `(select auth.uid())`, invoker functions with a fixed search path). New row L-29: parallel requests can pass the budget check together. L-19b done (8e858c6, set first b359615): a town after a bare lower-case "in"/"from" is removed; held-out 0 → 19 of 20, 0 FP; L-19a 19 → 20; E-03 252/252; library spans unchanged. The server copy of the de-identifier was regenerated, so the next case-build deploy carries both L-25a and L-19b. Tests 813 → 819. **Lesson:** the owner refused a check that inserted a synthetic user into gas-dev's `auth.users`, even inside a rolled-back block. Verify on gas-dev with read-only queries (catalogue, `has_*_privilege`, advisors); schema changes only through `apply_migration`; no data writes.

**110th run (11 Dec; no feedback issues; `main` cc391d0 at start):** L-25 split into L-25a and L-25b. L-25a built (0fffb48), in progress until deployed: `reserve()` in `supabase/functions/_shared/charge.ts` also refuses with 429 `{error:"daily AI limit reached", scope:"day", resumes}` when today's spend across all accounts plus the call's worst case would pass `GAS_DAILY_CEILING_USD` (default $10, `meter.ts` `dailyCeiling`), and fails closed with 503 when the total cannot be read. `public.ai_day_spend_all()` (migration 20261210200000) is applied to gas-dev: service_role can execute it, anon and authenticated cannot, security advisor clean. The app maps scope "day" to reason `day-limit` ("paused for the rest of today", no "month"). The owner must redeploy case-build (OWNER-REVIEW 110th run); then probe it and mark L-25a done. L-25b is the Auth rate-limit dashboard setting (owner). L-24 app side (30808f3): `SPOKEN_ENTRY_MAX_DAYS` 7, `importSpoken` drops older entries; the native prune is now in B-29c's notes and SIRI.md. L-26 done (0e5bd1b): THREAT-MODEL §2 rows T17–T20. Found: `docs/privacy-policy.html` is still v1.0.0 text; noted on L-23 and for C-19. Tests 810 → 813. **Lesson:** running prettier on `supabase/functions/` reflows code the source-order test in `tests/charge.test.ts` reads (`reserve(deps`); format only the app's files, or keep calls on one line.

**109th run (10 Dec; owner deployed case-build v6 from the Mac; no feedback issues; `main` e6ee797):** C-22e done (973be55): gas-dev runs case-build v6 (verify_jwt off); four synthetic probes (L-18 all-capital and lower-case names, L-19 date without a year, L-19a town after "lives in") were refused with 422 before any model call, $0. M-18a done (bef04d4): `AdoptedView.basis: "book"` marks views that follow the more specialized book where no literature settles a difference (D-52); the screen labels them "Gas follows (book-based)". 18 added (Jaffe for procedure items, Chestnut for the cesarean propofol dose), so 90 of 95 differences have an adopted view (72 literature, 18 book). Five are left for an attending: hip fracture mortality and TURP blood loss (estimates, not choices), grading aortic stenosis (both books differ from current valve guidelines), beta-blockers in AS and N2O for craniotomy. Tests 809 → 810. **Lesson:** the owner's CLI deploy needs the real repository path and `supabase login`; give those steps with the command, not just the command.

**108th run (10 Dec; no owner input, no feedback issues; `main` e6daf0b, same commit as the end of the 107th run):** M-18 at 72 of 95 (40e8f4f): craniotomy head elevation (about 15° head up while CPP stays at 60 mm Hg or more; Tankisi 2007, Haure 2003). Searched without a usable answer: hip fracture mortality, beta-blockers in aortic stenosis, cesarean propofol dose. New row M-18a: apply D-52's fallback (the more specialized book) where no literature exists, as a separate, clearly marked kind of adopted view with its own test. 23 differences remain. **Lesson:** M-18 has reached the differences the literature does not settle; continuing PubMed searches costs a run for one result. Take M-18a next, or a Phase W or L row.

**107th run (10 Dec; no owner input, no feedback issues; `main` e11ba86, same commit as the end of the 106th run):** M-18 at 71 of 95 (ae2c9a9): lumbar fusion blood pressure goal (avoid MAP falls over 20%; deliberate hypotension in high-risk patients only when surgeon and anesthesiologist agree it is essential; ASA visual loss advisory 2019) and spinal anesthesia for one- to three-level lumbar surgery (Urick 2022, Rajjoub 2024 meta-analyses). No checklist item text changed. 24 differences remain. **Lesson:** a guideline with no PubMed abstract may still have PMC full text (`get_full_text_article`); save the result to a file and pull the sentences with a regex rather than reading 70 KB.

**106th run (10 Dec; no owner input, no feedback issues; branch `claude/kind-galileo-r1lt00` = `main` d44aad3; starting checks as at the end of the 105th run, same commit):** M-18 (in progress) moved from 62 to 69 of 95 checklist differences with an adopted view (da1a5b9, b3a5c26), each citing the book it follows and PubMed papers: fascia iliaca volume for hip arthroplasty and hip fracture (30–40 mL; about 40 mL above the ligament to reach the obturator nerve; Vermeylen 2018, Cho 2024 cadaver studies), tonsillectomy admission (under 3 or severe OSA, AAO-HNS 2019), carotid sinus bradycardia (atropine; routine lidocaine infiltration did not help in two RCTs), checking the cords after thyroidectomy (examine when the voice changes, AAO-HNS 2013), hernia block (ilioinguinal/iliohypogastric; Zhou 2019 meta-analysis) and the cataract topical regimen (intracameral lidocaine, Cochrane 2020). No checklist item text changed, so no Corrections rows. Searched without an answer: TURP regional or general (PubMed finds only embolisation trials), bradycardia prophylaxis at insufflation, peribulbar volume. 26 differences remain; the list prints with `npx tsx` over `curatedChecklists` (differences without `adopted`). **Lesson:** guideline abstracts (AAO-HNS) settle admission and follow-up questions; dose and volume questions need cadaver or dose-finding studies, and technique questions often have no trial.

**105th run (10 Dec; no owner input, no feedback issues; branch `claude/kind-galileo-r1lt00` = `main` 7cd3e3e):** D-15 done (da7a695): Preferences has "Remind me to log the day's cases" (Off, 4 pm to 9 pm; off by default). With a time picked, one local notification is scheduled for that hour only while cases dated that day or earlier are unlogged (`content/shiftReminder.ts`, reusing `toLogThroughToday`); it shows a count and no case detail (D-07), and a tap opens the OR tab (`reminderRoute` allows `/or` only, besides `/file/G-…`). It shares the Sunday reminder's stored setting (`shiftHour`); turning on the Sunday reminder used to replace the whole setting and now keeps the hour. Tests 806 → 809. Still blocked: C-22e (owner's Mac command), E-06q (GAS2-31 (c)). **Lesson:** when two features share one stored setting, check every writer uses a merge, not a replace.

**104th run (10 Dec; no owner input, no feedback issues; branch `claude/kind-galileo-r1lt00` = `main` abb1044; starting checks as at the end of the 103rd run):** L-19a done: a held-out set of 20 places and 20 clinical lines (`tests/fixtures/deid-l19a.json`) was committed first (119c531) and scored 0 of 20 with 1 false positive ("Ada Okafor's", a kept staff name in the possessive). The rules (8f7235a) take a cue ("lives in", "drove in from", "near", "town of"), "X County/Township" or "City, ST", and now score 19/20 with 0 false positives; bare "in Corwin" is left to L-19b (NLTagger or a place list). State codes that are also clinical abbreviations (GA, OR, MD, PA…) need punctuation after them: the first version flagged "Regional, GA or both" on 6 library pages, measured and fixed before commit (library spans stay 82). D-33a done (GAS2-28 (a), b065bd2): a board case no longer logs a placeholder ASA 2 or age band. The card asks, the case stays out of Log all ready until answered, and a workspace case started from a board line shows the same two questions under "Set before logging"; open, they count as owed, so the case is not ready to file. Four tests were changed to the new rule, each keeping its old purpose (see the commit message). E-06q is now blocked on GAS2-31: (a) "fill nothing" is the recorded default, and (c) is the owner's choice to make. C-22e is still blocked (owner's Mac command, OWNER-REVIEW 103rd run). **Lesson:** a session-built default under D-52 is still the owner's decision; a row that builds another choice of the same question waits for him.

**103rd run (10 Dec; no owner input, no feedback issues; branch `claude/kind-galileo-r1lt00` from `main` 3cebeec; starting checks all matched):** L-19 done. A held-out set (`tests/fixtures/deid-l19.json`, 22 identifiers, 18 clinical lines) was committed before any rule (73729c6) and scored 5 of 22. The new rules (f4fb6b9) cover: dates without a year after a date word in any case ("DOS 3/4"), month and year ("12/2026", "March 2026"), named hospitals and clinics, initials before an age or after a cue ("J.S. 45M", "pt K.M."), and plate and serial numbers after their label. They now score 22/22 with 0 false positives. "TOF 3/4", "1/2 NS", "BP 120/80", "Strength 5/5" and "M.D." stay. E-03 is 252/252, board 42/41, plans and held-out sets unchanged. Library spans went from 77 to 82: the 5 new ones are month-year dates in citations ("June 2026", "August 2010"), allowed in tests/deid-golden.test.ts, with everything else held at 77. L-19a added: bare town and county names need a place list or NLTagger. C-22e is blocked: the connector deploy failed three times because the tool call arrived as unparsable JSON. gas-dev still runs v5, so its server recheck lacks L-18 and L-19; the device still removes identifiers first. **Lesson:** a connector call carrying more than about 30 KB of escaped code fails from this session. To shrink one, bundle with `expo/node_modules/.bin/esbuild supabase/functions/case-build/index.ts --bundle --format=esm --platform=neutral --minify-whitespace --minify-syntax --external:'npm:*'`, which gives 31 KB with identical findings. Otherwise deploy from the Mac with the CLI.

**102nd run, second session (10-11 Dec, branch `claude/kind-galileo-r1lt00`):** two sessions ran the same prompt at once and both built B-14, L-20, W-15 and L-18. This one merged `main` (02d9844) and kept `main`'s lock, weekly review and documents. It kept one thing of its own: its de-identifier rules. Its L-18 set (`tests/fixtures/deid-l18-b.json`, 24 names, 14 clinical lines) was written without sight of `main`'s rules, which scored 18 of 24 with 1 false positive on it. They missed "Lindgren, Sofia" after "Pt:", "Mr. OYELARAN", "Mrs. HALVORSEN", "patient maria garcia", "pt kofi mensah is NPO" and "ms. ingrid solberg", and flagged "patient states nausea". The kept rules score 18/18, 12/12 and 24/24 on the three L-18 sets with 0 false positives; everything else is unchanged (E-03 252/252, board 42/41, the same 77 library spans, plan and spoken evals). Bare "ms" and "mr" in lower case are not titles (multiple sclerosis, mitral regurgitation). The server copy is regenerated; C-22e still deploys it. W-11 is in progress: its code side is in the build and the rest needs the phone (TESTFLIGHT-REVIEW 188).

**102nd run (10 Dec; no owner input, no feedback issues; branch equal to `main` at 6fb963c; starting checks all matched):**
- **W-15 done:** the weekly review now reads the filing states (it passed none, so filed cases still counted as ready): logged but not filed (ready, submitted and waiting for the list read, missing a field), filed on ACGME this week, changed since filing, File all ready.
- **B-14 and L-20 done:** Face ID or passcode app lock, on by default (5 min; 1 and 15 offered), over the resident's own record only: Log, case pages, File to ACGME, weekly review, board, pre-chart, paste-plan, account. Today, Plan and OR hide only their personal cards; crisis, calculators and library never lock (D-12; Face ID fails through a mask). The cover on a private screen has its own button to the crisis protocols because it hides the tab bar. Turning it off or lengthening it needs the check. The risk was live: `AcgmeTab.tsx` sets `sharedCookiesEnabled`. **expo-local-authentication ~17.0.9 is a new native module** and `app.json` gained its Face ID wording. THREAT-MODEL T6 updated. A test fails if a new top-level route is not classified as private or open.
- **L-18 done (app):** capital, lower-case and "Last, First" names. Set 1 (labelled first) 2/18 → 18/18; set 2 first run 11/12, 12/12 after a rule-order fix; both tuned; 0 false positives; earlier sets unchanged. **C-22e added:** gas-dev still runs case-build v5, so the server recheck lags until the redeploy.
- Spend: no paid model calls (total $0.0760).

**101st run (10 Dec; no owner input, no feedback issues; branch fast-forwarded from `main` at 419843f):**
- Starting checks matched except `npm audit` 25 → 29: a new upstream css-what advisory (via react-native-svg → css-select), recorded as B-06f. `npm audit fix --dry-run` would add React Native 0.89 packages, an SDK-level change for B-06a, so it was not run.
- **L-22 done:** every ACGME script that posts a reply now carries a one-time 16-byte nonce (`content/acgme/messageGuard.ts`); the filing screen accepts a message only with a nonce it is waiting for (newest 4), once. Forged and replayed messages are dropped (unit and Chromium tests). Residual risk recorded in the file: a page script that hooks JSON.stringify needs ACGME itself compromised.
- **L-21 done:** fill, structure, list, submit and show check `location.hostname` and the scheme inside the page (refusal reason `host`, with its own note on the filing screen). Tested in a Node vm stand-in page.
- **W-10 done:** the weekly reminder when cases wait. Today shows "N cases are ready to file · File all ready" on Sundays or once the oldest ready case is 7 days old (checked in the web build with a synthetic case). Phone reminder: one local notification for the coming Sunday 18:00, off until the resident taps "Remind me on Sundays", count only, cancelled when nothing waits; a tapped one may open only `/file/<Gas label>`. **expo-notifications ~0.32.17 is a new native module**; prebuild applies its plugin automatically and adds the push entitlement (aps-environment) although only local notifications are used. Not yet seen on a device.
- Spend: no paid model calls (total $0.0760).

**Hundredth run (9-10 Dec; owner input: Anthropic confirmed zero data retention; TestFlight ships every built feature, AI included, with a review list instead of gates (D-57); a step-by-step guide for GAS2-34; no feedback issues):**
- D-57 recorded. `content/aiConsent.ts`: provider facts verified (C-16 done), plan and dictation suggestions live (version 2); attending (needs F) and literature (not built) stay off because they do not exist yet, not as a gate. One-tap ask in the flow (`features/AiAsk.tsx`) on Paste a plan and the plan form (E-33i). `eas.json` base env points every build at gas-dev; L-27 moves production to gas-prod before App Store release.
- C-22d done: `case-build` v5 on gas-dev (the connector deploy worked on retry); the identifier probe returns 422.
- **D-22 done:** the filing pieces were tested but mounted on no screen. `app/file/[id].tsx` (File to ACGME), `features/filing/AcgmeTab.tsx` (WKWebView kept mounted off-screen, *.acgme.org only, other links to Safari, messages dropped unless sent from an ACGME page), `content/acgme/learnedSite.ts` (entry and list paths learned on the phone after a read-only check: D-31's missing paths), `content/acgme/filingFlow.ts` (pure steps), Log buttons (File ready cases; per-case File / Confirm / Filed). react-native-webview 13.15.0 is a new native module. W-10 (weekly reminder left), L-22 (nonce left), D-31 (owner names the pages once) in progress; D-22b added (start URL and sign-in hosts unchecked).
- Guide for GAS2-34: `ops/guides/SIGN-IN-SETUP.md`. TestFlight review rows 173-179.
- Spend: no paid model calls this run (total $0.0760).

**Ninety-ninth run (9 Dec; owner input: the middle tab keeps the name OR, the zero-data-retention request is emailed (D-56); add a weekly or monthly "Gas Wrapped" (K-29, PLAN §5 step 15); no feedback issues):**
- C-06 done: email one-time-code sign-in on Preferences → Account (supabase-js, session in expo-secure-store, a native module, so a new build). Owner switches in OWNER-REVIEW GAS2-34.
- C-22b done: case-build checks the resident's sign-in and the D-21 monthly budget before the model call and writes one `ai_usage` row after (`supabase/functions/_shared/charge.ts`, 6 tests); deployed to gas-dev as v4. The cloud proxy adds the eval token to every gas-dev request from this container, so the metered path is checked live only from a device (C-22c).
- E-33e and E-33g done: paste, dictation and plan-form saves ask the case builder for suggestions in the background (`expo/services/caseBuild.ts`); the case page shows "Suggested from the plan" (suggested fields, one-tap answers to its questions, suggested calculators) and marks suggested checklist items. Nothing is sent: the gate (`canSend`) stays closed until C-16. E-33h (first detail) waits on a golden set.
- E-03e done: names with an inner capital or apostrophe (McDonald, O'Brien, DeShawn) are removed whole; held-out 0/14 → 14/14, 0 false positives. W-03b done: "Dr. Okafor" in the first detail becomes the attending. Y-15 done: crisis chips in the crisis rose (5.57:1 light, 7.72:1 dark).
- Not done: C-22d. The v5 redeploy of case-build (E-03e de-identifier) returned Bad Gateway twice, then the Supabase connector disconnected; a probe showed gas-dev still on v4. The device removes these names before sending, so only the server's recheck lags.
- Spend: $0.0760 of the $20 gas-dev limit (two probes this run, `ops/evals/ai-spend.md`).
- No clinical content changed. Checks: 767/767 tests, e2e 12/12, web export, readability 645 pages 0 over 40 words, eval:deid 0 missed 0 false positives, plans 49/52 anesthesia and held-out sets 24/24, board 42/42 and 41/41, npm audit 25 (20 moderate, 5 high).
**Next rows (from run 99):** C-22d redeploy (connector) → C-31 remove the eval-token path before release builds → C-22c live metered check from a dev build → W-10 (File all ready) → W-11 with B-14 → E-33h.

**Ninety-eighth run (9 Dec; owner input: status of the Claude features, and the middle tab should open the generated case (D-55); no feedback issues):**
- D-55 recorded. W-17–W-21 done: the OR tab is the current case (today's unlogged case touched last, else tomorrow's) with the crisis protocols as short chips on top (MH, LAST, Anaphylaxis, Failed airway, Hemorrhage, Hypoxia, Arrest; full names as spoken labels), a switcher for the other cases, "Logged today" with what each still owes, and the old toolkit below; with no case it is the old OR screen plus Start a case. The case page body moved to `expo/features/CaseWorkspace.tsx` (shared by `/case/[id]` and the tab) and gained Drugs on this case and Blocks, tools and reading (W-21, Gas pages only), Notes (W-19, de-identified), and "Case done · log it" with owed fields asked in place (W-18; fixing a field after logging also fixes the case-log copy until filed). "Log all of today's cases (N)" on Today and the tab (W-20). Pure functions in `expo/content/caseNow.ts`, 7 tests.
- Measured (web build, 393x852): taps to the case in progress 2 → 1; crisis protocol 2 → 2 (MH chip y 174); checklist header y 460; logging N finished cases N x 2 taps → 1. Walk script: scratchpad `walk-or.js` (empty tab, start case, notes with an MRN, owed fields, log, fix after logging, two cases logged in one tap).
- New rows: K-23–K-28 (Claude ideas, evaluate), W-03b (an attending typed as "Dr. Okafor" in the first input is removed as an identifier and the attending stays blank), Y-15 (crisis chips not in the crisis colour: Button ignores `danger` with `subtle`).
- No clinical content changed. Checks: 745/745 tests, e2e 12/12, web export, readability 645 pages 13309 blocks 0 over 40 words, eval:deid 196/196 0 false positives, plans 49/52 anesthesia and held-out sets 24/24, board 42/42 and 41/41, npm audit 25 (20 moderate, 5 high), all unchanged except tests (738 → 745).
**Next rows (from run 98):** unchanged from run 97: C-06 email one-time-code sign-in on gas-dev → C-22b wire meter.ts into case-build → C-31 → E-33e (the paste, dictation and plan-form screens call the case builder; its questions become the W-18 choices, E-27). Then W-03b, Y-15, W-10 (File all ready), W-11 with B-14.

**Ninety-seventh run (9 Dec; owner input: the pasted key is revoked and deleted (C-29 done); keep connector deploys (C-30), both D-54; then the standing run prompt; no feedback issues):**
- E-33f done: the case-builder prompt maps caudal to Epidural (a Gas convention with M&M 7e ch 45; ACGME publishes no caudal rule, `ops/ACGME-RULES.md` §4 note, TESTFLIGHT-REVIEW 168), named blocks to PNB, GA wording to General, and asks only about anesthesia, age band and ASA. Prompt `case-build-2026-12-09b`, gas-dev function v3 (fingerprint matched). Golden 52/52 every field (was 51/52 anesthesia), plan-heldout.json 24/24, empty questions 0 (was 6 of 76). Left, harmless: the model still sends emergency "false" and invents age bands; validation drops both.
- C-03a, C-04a, C-22a done: first migration on gas-dev (`supabase/migrations/20261209190000_profiles_ai_usage.sql`: `profiles`, `ai_usage`, `ai_month_spend()`), 12 RLS checks pass (`supabase/tests/policies_profiles_ai_usage.sql`, rolled back), advisors clean; the D-21 budget rule in `supabase/functions/_shared/meter.ts` with 6 tests. Not yet wired into case-build (needs C-06 sign-in).
- Spend: $0.0756 of the $20 gas-dev limit (`ops/evals/ai-spend.md`).
- Checks: 738/738 tests, e2e 12/12, web export, readability 645 pages 13309 blocks 0 over 40 words, eval:deid 252/252, plans 49/52 anesthesia (rules) and held-out sets 24/24, npm audit 25 (20 moderate, 5 high). Stopped before C-06 because the owner hit a usage limit mid-run.

**Ninety-sixth run (9 Dec; owner input: a gas-dev Anthropic workspace with a $20 limit, "use this sparingly", the AI case builder goal (D-53), then a request for Console and Supabase set-up steps; no feedback issues):**
- E-33a–d done: the AI case builder. Device side `expo/content/ai/caseBuild.ts` (request, schema, validation, merge with the rules), `applyCaseBuild` in `expo/content/caseWorkspace.ts` (fills blanks only, "Suggested" marker, attending preferences as proposals). Server side `supabase/functions/case-build` deployed to gas-dev (ref `ahcrfvhhxblbvpfqkjov`, v2, verify_jwt off, guarded by `x-gas-eval-token`); the prompt, schema and de-identifier are generated into `supabase/functions/_shared/` by `npm run gen:case-build`, and `tests/case-build-server.test.ts` fails if they drift. The function returns a prompt fingerprint; `npm run eval:ai` stops if it differs from the repository's.
- Measured (Haiku 5.5, effort low, cached system prompt): golden 52 plans, anesthesia 51/52 against the rules' 49/52, every other field 52/52; plan-heldout.json 24/24 on every field for both (held-out was already 24/24 on the rules, so this shows no harm, not a gain). $0.00037 per plan, about 5x under ADR-005 §4's estimate (E-26). Spend log `ops/evals/ai-spend.md`: $0.0497 of the $20 limit. The first full run scored 47/52 because the merge turned a model subset into a question; the merge was changed (a4e4449) and re-measured.
- Keys: the Anthropic key lives only in gas-dev's Supabase Edge Function secrets (`ANTHROPIC_API_KEY`); the session holds only `GAS_EVAL_TOKEN` as a network secret for the gas-dev host, which the proxy injects. The credential form refused api.anthropic.com. The key the owner pasted in chat is treated as exposed (C-29); it is never written anywhere. gas-prod has no function and must never get `GAS_EVAL_TOKEN` (C-31).
- Deploys go through the Supabase connector's `deploy_edge_function`, resending index.ts and the four `_shared` files each time (about 25 KB); C-30 would let a script do it with a scoped token.
- New rows: C-30, C-31, E-33f. E-33e (the input screens) is blocked on resident sign-in and the meter (C-03, C-22); `aiConsent` stays `live:false`.
- Checks: 731/731 tests, e2e 12/12, web export, readability 645 pages 13309 blocks 0 over 40 words, eval:deid 252/252, plans 49/52 anesthesia and held-out sets 24/24, npm audit 25 (20 moderate, 5 high), all unchanged except tests (704 → 731).
**Next rows (from run 97):** C-06 email one-time-code sign-in on gas-dev (adds `@supabase/supabase-js`, pinned; publishable key and URL as `EXPO_PUBLIC_SUPABASE_*`) → C-22b wire meter.ts into case-build (verify the user JWT, charge `ai_usage` with the secret key, keep the eval-token path for gas-dev only) → C-31 → E-33e. Then the rows below.

**Ninety-fifth run (9 Dec; owner input: the full "continue Gas 2.0" prompt; no feedback issues):**
- M-08c done (every listed case built): GI endoscopy (17 items) and ERCP (18), 44e8568, Jaffe 13.1 with Barash ch 32–33 and M&M ch 44; mastectomy (20), c1e1609, Jaffe 7.10 with M&M ch 46; tracheostomy (18), f0a3d6e, Jaffe 3.0 with M&M ch 37 and ch 44 (`mm7-ch37` registered); laparoscopic inguinal hernia (17), 4e0a3f4, Jaffe 7.7 with Barash ch 44; aortic valve replacement (24) and mitral valve surgery (23), 9ee1a7d, Jaffe 6.1 with M&M ch 21. 34 curated checklists.
- M-18 at 62 of 95 differences (floor 62); 16 literature sources registered this run. Two valve differences have no adopted view because no literature settled them (grading AS; beta-blockers in AS): the test rightly refuses an adopted view without a `lit-` source, so a book-only "Gas follows" cannot be added. The 2020 ACC/AHA valve guideline has no abstract or PMC text, and ahajournals.org is blocked here.
- For the attending panel: M&M 7e ch 21 says premature mitral closure in acute AR makes PCWP give a falsely high estimate of LVEDP; Jaffe says it underestimates. Gas follows Jaffe with Mann 1975 (LV pressure exceeds LA pressure in late diastole).
- Lesson: an item whose only number comes from the setup's `summary` field (ERCP "ASA 3–4") fails the guard too; rephrase.
- Readability fell 13377 → 13309 blocks (curated lists replace generated ones in the count).
- Checks: 704/704 tests, e2e 12/12, readability 645 pages 13309 blocks 0 over 40 words, web export, render check of AVR, mitral, ERCP, tracheostomy and laparoscopic inguinal hernia with their new citations, 0 errors; npm audit 25 (20 moderate, 5 high), plans anesthesia 49/52, both unchanged.

**Ninety-fourth run (9 Dec; owner input "please continue", then a request for exact Claude Console and Supabase steps; no feedback issues):**
- M-08c: knee arthroscopy and ACL reconstruction curated (17 items each; Jaffe 6e 10.5 with Barash 9e ch 51, registered as `barash9-ch51`; c2ad39c). Each has one difference with an adopted view: a short-acting chloroprocaine spinal for outpatient arthroscopy (Gebhardt 2018, Wesselink 2022) and the adductor canal block for ACL (Smith 2020, Fernandez 2025). 27 curated checklists; M-18 at 52 of 83; floor 52.
- C-27 guide rechecked against Anthropic and Supabase docs (9 Dec 2026) and made more specific: Console at platform.claude.com; ZDR is per organization; Start tier capped at $500 a month; Supabase publishable and secret keys replace anon and service_role (retired early 2027), so the EAS variable is now `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; the Anthropic key goes into the dashboard's Edge Function secrets; new Part 2 says what the owner sends in chat (non-secret values) and what through the credential form (gas-dev key for api.anthropic.com, a Supabase access token for api.supabase.com). C-14 should read the publishable key name.
- Lesson: the guard test reads only preop, room, airway, maintenance, postop and concerns; a Jaffe number that lives only in `procedure` or `positioning` (pain score, table angle) fails it. Rephrase without the number rather than widen the test.
- Readability fell 13407 → 13377 blocks because a curated list replaces the longer generated checklist in the count.
- Checks: 697/697 tests, e2e 12/12, readability 645 pages 13377 blocks 0 over 40 words, web export, render check of knee arthroscopy and ACL with every new citation, 0 errors; npm audit 25 (20 moderate, 5 high), unchanged.

**Ninety-third run (9 Dec; owner input "please continue", no feedback issues):**
- M-18 at 50 of 81 (be8df71, 66212c3, 27c25d6): eight more adopted views with nine more PubMed-checked papers: intrathecal morphine dose for THA and hip fracture (Gonvers 2021), which hip block (PROSPECT THA 2021), tube or LMA for tonsillectomy (Khoury 2024), CEA indications (CREST-2, 2026), induction with airway risk (Ramgolam 2018, Porter 2020), cord monitoring (Velur 2026), cystoscopy topical vs regional (Aaronson 2009). Test floor 50.
- Corrections (ledger Corrections table, be8df71): intrathecal morphine on the TKA and hip fracture checklists, 0.2 mg and 0.2–0.3 mg → about 0.1 mg (Gonvers 2021: 100 mcg is the analgesic ceiling, PONV rises above it). The TKA test regex follows the new wording.
- Lesson: a difference with no trial behind either number (CEA heparin, PA catheter withdrawal, head-up angle) will not resolve from PubMed; leave those for the attending panel and spend searches on ones with RCTs or meta-analyses.
- Checks: 695/695 tests, e2e 12/12, readability 645 pages 13407 blocks 0 over 40 words, web export, render check of TKA, THA, hip fracture, tonsillectomy, CEA, lumbar fusion and cystoscopy with every new citation, 0 errors; npm audit 25 (20 moderate, 5 high), unchanged.

**Ninety-second run (9 Dec; owner input "please continue", no feedback issues):**
- M-18 at 42 of 81 (1238c6a, 9a7aee0, 68e0eef, 9ad8f37, b520cd5, 3f1a5c6; ledger evidence lists them): 28 more adopted views with 32 more PubMed-checked papers, among them bypass flow and MAP (Vedel 2018), gabapentin (Verret 2020), rapid sequence in obesity (Harter 1998), spine visual loss (POVL Study Group 2012), stump pressure (Findlay 2017), bypass hematocrit (Barbu 2024, TRICS III), cesarean phenylephrine (Heesen 2014), fascia iliaca catheter (James 2022), N₂O in laparoscopy (Brodsky 2005), beach-chair BP (Pant 2014), caudal volume (Marjanovic 2017). Test floor 42.
- Corrections (ledger Corrections table): CABG bypass flow 1.2–3 → about 2–2.5 L/min/m² (Vedel 2018); hysterectomy premedication drops routine gabapentin 600 mg (Verret 2020); bariatric rapid sequence "for most" → "when indicated" (Harter 1998).
- Lesson: when a guideline has no abstract, look for the trial or registry study behind it (the POVL case-control study stood in for the ASA advisory; Heesen 2014 for the Kinsella consensus). Abstracts of narrative reviews support "reasonable option" wording only, never a number.
- Checks: 695/695 tests, e2e 12/12, readability 645 pages 13407 blocks 0 over 40 words, web export, render check of CABG, cesarean, lumbar fusion, CEA, hip fracture, lap appendectomy, shoulder and pediatric hernia with every new citation, 0 errors; npm audit 25 (20 moderate, 5 high), unchanged.

**Ninety-first run (8 Dec; owner input D-52, no feedback issues):**
- Owner decision D-52 recorded (78ae99e): where textbooks differ, search contemporary literature, adopt the textbook view it supports (equivocal: the more specialized book), show it in the app with citations, list it for the pre-publication attending review, and block nothing on it. Rows D-33a, E-24, E-06g, V-calc-b and Y-05a moved from blocked to todo with D-52 notes; new rows M-18 and V-D52.
- Ranked owner items: `ops/OWNER-REVIEW.md` "Ranked owner items (8 December 2026, 91st run)" (10 rows, each with what it blocks).
- M-18 in progress (ce34585, b38d211): `SourceDifference.adopted` {text, why, sources}; the In-depth differences panel shows "Gas follows", the reason and the citations; literature sources are `lit-<author><year>` entries in `content/sources.ts` (short citation in `version`, DOI in `url`, PMID in the title). 14 of 81 differences resolved with 19 PubMed-checked papers; the test "M-18 (D-52)…" holds a floor (now 14) to raise with each batch.
- Corrections (logged in the ledger's Corrections table): cesarean oxytocin (Chestnut fixed rates → Jaffe bolus and titrated infusion, Heesen 2019), bariatric tidal volume (6–8 mL/kg PBW, PROBESE), CABG protamine (1–1.3 → about 1 mg per 100 U, Meesters 2016). Two existing tests' regexes followed the new wording.
- Lesson: PubMed metadata for several PMIDs is too large to read inline; get_article_metadata in groups of 4–8 and read the abstracts directly. Guidelines often have no abstract or PMC full text (STS/SCA/AmSECT 2018 CPB anticoagulation, Kinsella 2018 phenylephrine consensus, ASRA LAST 2020): those differences stay unresolved until a full text is readable.
- Checks: 695/695 tests, e2e 12/12, readability 645 pages 13407 blocks 0 over 40 words, render check of craniotomy, TURP, CABG, colectomy and cesarean with the new citations, 0 errors.

**Ninetieth run (8 Dec; no owner input, no feedback issues):**
- M-08c in progress: laparoscopic appendectomy (32 items, 2 differences: nitrous oxide, truncal blocks; Jaffe 6e 7.7, Barash 9e ch 44, and M&M 7e ch 41's case on appendicitis in pregnancy as its own phase; d9460fd), open inguinal hernia (22 items, 1 difference: field and ilioinguinal blocks vs ultrasound TAP or paravertebral T10–L2; Jaffe 6e 7.9, M&M 7e ch 45 and ch 46, registered as `mm7-ch46`; truncal blocks are in Drive file `1676_`, spinal complications in `1579_`; a9f4eca) and thyroidectomy (27 items, 2 differences: thyroid storm doses, checking the cords; Jaffe 6e 7.11, M&M 7e ch 35 thyroid section in `1145_`; 30e1a86). Twenty-five curated checklists. TESTFLIGHT-REVIEW 155–157.
- No existing clinical wording changed. Checks: npm ci exit 0; 694/694 tests, e2e 12/12, render check of the three pages 0 errors with the checklist and the right "sources differ" line.

**Eighty-ninth run (8 Dec; no owner input, no feedback issues):**
- M-08b done: ureteroscopy (20 items, 2 differences: block level, spinal or epidural; Jaffe 6e 9.0, M&M 7e ch 32; e519201), cataract (25 items, 3 differences: retrobulbar volume, peribulbar technique, topical regimen; Jaffe 6e 2.0, M&M 7e ch 36 registered as `mm7-ch36`, pages 103–125 of Drive file `1145_`; 2b6f161) and retinal surgery (25 items, 1 difference: how long to avoid N₂O after intraocular gas, Jaffe 14/30/90 days for air/SF₆/C₃F₈ vs M&M 5/10 days or avoid it entirely; 884263d). Twenty-two curated checklists. TESTFLIGHT-REVIEW 152–154.
- New row M-08c (todo) for the next setups by volume: laparoscopic appendectomy, inguinal hernia, thyroidectomy, knee arthroscopy and ACL, GI endoscopy and ERCP, mastectomy with sentinel node, tracheostomy, valve surgery.
- No existing clinical wording changed. Checks: npm ci exit 0; 691/691 tests, e2e 12/12, render check of the three pages 0 errors with the checklist and the right "sources differ on N" line.

**Eighty-seventh and eighty-eighth runs (8 Dec, one session; the 87th prompt was followed by the 88th before its records were written; no owner input, no feedback issues):**
- M-08b in progress: curated checklists for cystoscopy (25 items, 3 differences; Jaffe 6e 9.0, M&M 7e ch 32; a50cdab), hysterectomy for benign disease (28 items, 2 differences: which epidural, gabapentin; Jaffe 6e 8.2, M&M 7e ch 48 and 32; 88c210a), laparoscopic bariatric surgery (31 items, 2 differences: rapid sequence, tidal volume 10–12 mL/kg IBW vs 6–8 mL/kg PBW; Jaffe 6e 7.7, Barash 9e ch 45 registered as `barash9-ch45`, pages 69–120 of Drive file `3775_`; ce7bc02) and shoulder arthroplasty (31 items, 2 differences: block choice, lowering blood pressure; Jaffe 6e 10.2, M&M 7e ch 38, whose shoulder section is at the start of Drive file `1302_`, not in `1145_`; 5b35612). Nineteen curated checklists. TESTFLIGHT-REVIEW 148–151. Left in M-08b: ureteroscopy, cataract and vitrectomy.
- No existing clinical wording changed. Checks: npm ci exit 0; 688/688 tests, e2e 12/12, render check of the four pages 0 errors with the checklist and the "sources differ" line present.

**Eighty-sixth run (8 Dec; no owner input, no feedback issues):**
- M-08a done: curated checklists for open or laparoscopic colectomy (34 items, 4 differences: thoracic epidural after laparoscopy, NSAIDs and the anastomosis, chewing gum, fluids; Jaffe 6e 7.4, M&M 7e ch 48 (Drive file `1790_`), registered as `mm7-ch48`; 4e78420) and laparoscopic hysterectomy (32 items, 3 differences: insufflation pressure, preventing bradycardia, anesthetic and PONV; Jaffe 6e 8.4, Barash 9e ch 44 (Drive file `3775_`, pages 23–68); dcdfbb6). Fifteen curated checklists in all. TESTFLIGHT-REVIEW 146–147.
- New row M-08b for further cases (open hysterectomy, bariatric, shoulder arthroplasty, cystoscopy and ureteroscopy, eye cases). Scratch text from this run: M&M ch 48 in `books6/`, Barash ch 44 in `books7/` (session scratch only).
- No existing clinical wording changed. Checks: 684/684 tests, e2e 12/12, render check of both pages 0 errors with the checklist and the "sources differ" line present.

**Eighty-fifth run (8 Dec; no owner input, no feedback issues):**
- M-08a still in progress: curated checklists for TURP (33 items, 6 differences: sensory level, spinal or epidural, blood for the case, blood loss, TURP syndrome rate, regional or general; Jaffe 6e 9.0, M&M 7e ch 32 (Drive file `1033_`), registered as `mm7-ch32`; ff9d297) and pediatric inguinal hernia (30 items, 4 differences: apnea age and monitoring, caudal volume, block for one side, awake spinal; Jaffe 6e 12.5, M&M 7e ch 42; b519066). Thirteen curated checklists in all. TESTFLIGHT-REVIEW 144–145. Next: laparoscopic colectomy (Jaffe 7.x with M&M 7e ch 48, enhanced recovery; not yet downloaded), then hysterectomy.
- Correction to the 84th handoff: its readability line said 13,403 blocks; the count at the end of that run was 13,396 (13,403 was measured before the lumbar fusion checklist was trimmed). Now 13,402.
- No existing clinical wording changed. Checks: 682/682 tests, e2e 12/12, render check of both pages 0 errors with the checklist and the "sources differ" line present.

**Eighty-fourth run (8 Dec; no owner input, no feedback issues):**
- M-08a in progress: curated checklists for carotid endarterectomy (32 items, 5 differences: heparin dose, stump pressure, cervical plexus depth, carotid sinus bradycardia, indications and mortality; Jaffe 6e 1.4, M&M 7e ch 22; 23a5c11) and posterior lumbar fusion (31 items, 4 differences: BP goal, visual-loss risk factors, wake-up test, spinal anesthesia; Jaffe 6e 1.3, M&M 7e ch 27 and 45; 0daff6b). Eleven curated checklists in all. TESTFLIGHT-REVIEW 142–143. Next case TURP: M&M's TURP section is in the Drive file before `1145_` (not yet downloaded).
- No existing clinical wording changed. Checks: 680/680 tests, e2e 12/12, render check of both pages 0 errors.

**Eighty-third run (8 Dec; no owner input, no feedback issues):**
- M-17 done: labor epidural setup `setup-labor-epidural` (Chestnut 6e ch 23, M&M 7e ch 41; f4109bb, 983b64e). M-16 done: adult EGD and colonoscopy `setup-gi-endoscopy` (M&M 7e ch 44, Barash 9e ch 32–33; 3216f58; new sources `mm7-ch44`, `barash9-ch32`, `barash9-ch33`). Both have `jaffeSection: ""`: no "Jaffe " alias, and `tests/case-setups.test.ts` lists them in `NO_JAFFE` (two or more other sources required). The pediatric GI page gained the plain aliases EGD, colonoscopy, upper endoscopy so age decides between the two pages (no age: both offered). Plan golden #30 relabelled from null to the labor epidural page (null meant "no page"; noted in the set's about text). TESTFLIGHT-REVIEW 138–139.
- W-14: number chips on Key points, Quick sections and glance rows (29d5aac; 517 more Tool-view blocks; `utils/highlight.ts` now matches compound units, longest first). Contrast min 5.43:1 light, 6.58:1 dark. W-14 stays in progress only for the two-line target.
- Y-05 done (765222e, 5bf80f4): `scripts/line-audit.js` measured 5,009 of 13,338 Tool-view blocks over 2 lines at 393 px (on 542 pages); a 2-line block holds about 9–12 words; FK grade 10.5 (`npm run readability`). Report in `ops/design/DESIGN-AUDIT.md`, per-page `ops/design/Y-05-LINES.csv`. Y-05a (meet the target) blocked on GAS2-32.
- D-32f, D-32g done: board held-out set 3 (`tests/fixtures/board-heldout3.json`, answers first) 46/56 → 56/56 names removed, 47/47 procedure words kept; Unicode names, quoted nicknames, suffixes, column ages (1ddc1ed). TESTFLIGHT-REVIEW 141.
- B-29b: Apple facts added to `ops/design/SIRI.md` §6 (App Shortcuts limits, IntentDialog, App Groups, authenticationPolicy, file protection); the log intents need unlock. Blocked on Siri server processing (www.apple.com refused by the proxy).
- No existing clinical wording changed. Books used from scratch: Chestnut `389_` (ch 23), M&M `1302_` (ch 41), `1513_` (ch 44), Barash `2559_` (ch 32–33).

**Eighty-second run (8 Dec; no owner input, no feedback issues):**
- M-08 done: curated checklists for CABG (46 items, 7 differences; Jaffe 6e 6.1, M&M 7e ch 22; 65b8b1c), VATS (40 items, 3 differences; Jaffe 6e 5.0, M&M 7e ch 25; ef10469; new source `mm7-ch25`) and tonsillectomy (32 items, 5 differences; Jaffe 6e 3.0 and 12.3, M&M 7e ch 42; f2d9899). Nine curated checklists in all; TESTFLIGHT-REVIEW 135–137. New row M-08a: the next cases by ACGME volume, same method.
- No existing clinical wording changed (checklists are new content). M&M chapter files used: `706_` (ch 22), `813_` and `907_` (ch 25), `1431_` (ch 42); Jaffe `751_` (6.1); scratch only.
- Checks: 670/670 tests, e2e 12/12, readability 643 pages, 13,346 blocks, 0 over 40 words; render check of the three setup pages 0 errors; evals unchanged.

**Eighty-first run (8 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-14a done: 0 of 13,318 Tool-view blocks over 40 words (81 at the start of the run). 17 long source sentences behind generated checklist items, 25 summaries and 12 Quick bodies were split at their list joints; every number kept (token check against the old text), a few linking words changed (14 Corrections rows, b505bda; TESTFLIGHT-REVIEW 133). `bodyLines`: a lone lower-case letter ("6 h.") ends a sentence; long lines in bodies written with their own lines split too. Key points start with a capital on screen (`asPoint`). The readability test now fails on any block over 40 words.
- E-06p done: conditional and standby mentions ("LMA if needed", "a-line only if hypotensive", "TEE on standby", "prn", "convert to GA if…", "consider…") fill no ACGME field; negation adds "no need for", "won't need", "skip", "hold off on", "forgo", "omit" (rules-2026-12-12). Held-out set `tests/fixtures/negation-heldout.json` written first: 6/24 → 24/24 (now tuned). The E-06o set's "LMA if needed" answer changed to the new convention (24/24). The plan form still keeps prn drugs (`conditional()` is used only for ACGME fields). Owner question GAS2-31 (default: fill nothing); E-06q (show "mentioned if needed" on the case) added.
- M-08: craniotomy for tumor (35 items, 4 differences; Jaffe 6e 1.1, M&M 7e ch 27; TESTFLIGHT-REVIEW 134). Not copied: M&M's esmolol intubation dose "0.5–1.0 mcg/kg".
- Lessons: (1) the generated checklists split setup text only at semicolons and sentence ends (`clauses()` skips a full stop after a digit, so "day 1–2. Watch" did not split); fixing a long item means changing the setup text's joints. (2) For rewording that must keep every value, compare digit-bearing tokens old vs new in a script before writing (`/tmp` scripts are not kept; the method is in the b505bda message).

**Eightieth run (8 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-06 done: a case's age (read from the de-identified plan text; ages over 89 are removed and never read) and weight fill the calculators. Under 18 years, "Pediatric preparation" is listed first and opens with age and weight filled in, nothing kept until Save (`pediatricPrefill` in `content/caseSizing.ts`); from 18 years the adult tube size tool is listed. Walks: adult 82 kg / 178 cm filled Adult body size; infant 6 months / 7.5 kg filled Pediatric preparation; 0 page errors. TESTFLIGHT-REVIEW 132.
- M-08: total hip arthroplasty (27 items, 4 differences; Jaffe 6e 10.4, Hadzic 2e ch 33B and 39; TESTFLIGHT-REVIEW 130) and hip fracture (29 items, 5 differences; Jaffe 6e 10.4 and its lower-extremity considerations, M&M 7e ch 38, Hadzic 2e ch 33B; TESTFLIGHT-REVIEW 131). New sources `hadzic2-ch33b`, `hadzic2-ch39`, `mm7-ch38`. Not copied: Jaffe 10.4's epidural bupivacaine 0.0125% (looks a tenfold misprint; TESTFLIGHT-REVIEW 130).
- Lessons: (1) the existing guard requires every number in a Jaffe-only checklist item to appear in the setup's preop, room, airway, maintenance, postop or concerns text (not the summary or procedure); put blood-loss and time figures in another source's item or leave them to the summary. (2) For lower-extremity cases, Jaffe's shared "Anesthetic considerations" section (10.6) carries the doses; the procedure pages carry times and blood loss. (3) M&M ch 38's hip fracture text continues into the next Drive file (`1302_`). (4) studio-hq GUIDE.md and `find_source.py` are only on studio-hq branch `claude/zen-hamilton-kczdm1`, not on its `main`; read them with `git show origin/claude/zen-hamilton-kczdm1:knowledge/anesthesia/GUIDE.md`.

**Seventy-ninth run (8 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-14a in progress: `content/bodyLines.ts`. Long one-paragraph section bodies and At a glance rows show as their own sentences, one bullet each (a sentence of 8 words or fewer stays with the one before, so "Low dose: …" stays with "Hold: …"); long page summaries show as a Key points panel by clause instead of the subtitle. Word for word: `tests/body-lines.test.ts` joins every page's lines back and compares. Tool-view blocks over 40 words: 208 → 81 on 65 pages (summary 25, quick 15, glance 0, checklist 41 = 17 distinct texts). What is left is single long sentences; shortening them is rewording (source + Corrections row each).
- W-13 done: `content/useModes.ts`. Today asks once "How will you use Gas?" (Log cases fast, Prepare tomorrow's cases, Read and learn, All of it, Skip); Preferences → "How you use Gas". Order and reading depth only: Learner puts library search first and opens pages In-depth; Planner puts Start a case and tomorrow's cases before Log a case. W-13a (Plan tab start, student personal log) waits on B-18.
- B-44 found and fixed: library and drug pages read the saved depth before preferences loaded, so a cold load always opened Quick.
- W-06 in progress: `content/caseSizing.ts`. A case's weight and height (with units, from the plan form patient note, the plan text, own items) fill the calculators listed on the case page; only each tool's own fields, only in range; the tool says what was filled. Age band → tube size left (bands give no age in months; 12 to <65 includes teenagers).

**Seventy-eighth run (7 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-07b done: fresh held-out plan-form set 2 (`tests/fixtures/plan-form-heldout2.json`, 16 plans written before any rule change): 13/16 untuned, 15/16 after general rules (heading lines carry to bullets under them; "keep … on" is maintenance; "same day" destination; vasopressin "vaso"). Floors in `tests/plan-form-golden.test.ts`.
- W-07c done: on a saved plan form, "N of your plan's sentences repeat the form" offers "Keep only the form's lines" (`sentenceRedundant` in `content/planFormFill.ts`; `removeItems` in `content/caseWorkspace.ts`, one history entry, Undo puts them back in place; ticked items stay). Walk: 11 items → 7 → Undo → 11.
- W-14 in progress: `npm run readability` (`content/readability.ts`) counts words per Tool-view block as Quick view renders, one block per rendered line. Baseline 251 over 40 words (per section) → 236 (per line) → 208 on 128 pages after the shared block-page "Choosing the local anesthetic" paragraph became its five sentences as bullets, word for word. The library panel draws a multi-line body as spaced lines (CABG steps too). Ratchet in `tests/readability.test.ts`. W-14a holds the rest (rewording needs sources). Y-05 in progress (words done; lines per bullet not measured).

**Seventy-seventh run (7 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-07 done: "Fill from your pasted or dictated plan" on the plan form (`content/planFormFill.ts`, planform-2026-12-07: library drugs with aliases and short forms, section by clause word else library category, negation as E-06o, destinations). Golden sets `tests/fixtures/plan-form.json` 16/16 (shaped the rules) and `plan-form-heldout.json` 8/12 every field on its one untuned run, 9/12 after three general fixes; it is tuned now, fresh set = W-07b. Attending preferences show on the form. Saved phrases for "." (`gas:phrases:v1`, in the backup).
- W-09a done: `ScreenFooter` (components/ui) pins content below a Screen's ScrollView; the quick log's required-fields line and Save sit there. 393x852: line y 1231 → 691, Save 1264 → 722; stays in view while scrolling; updates live.
- W-08 in progress: after "Add to this case", Paste a plan offers "Fill the plan form from it" (`/case-plan?id=…&fill=1`). Walk: dictate with an MRN → checked twice → case → form filled → saved, MRN nowhere. Left: one-tap native speech (W-08a, TestFlight build).
- W-15 in progress: `content/weeklyReview.ts`, `app/weekly-review.tsx` (Today → "Weekly review · N this week"). Left: logged-but-not-filed needs W-10's filing store.
- New rows: W-07b (fresh held-out set), W-07c (plan sentences and form lines both on the checklist), W-08a (native on-device speech).

**Seventy-sixth run (7 Dec; no owner input, no feedback issues; studio plugins still absent from the session; worker restarted once mid-run, nothing lost):**
- Correction of the 75th run: Today's "Repeat last" pushed `/(tabs)/log/new-case?repeat=last` (the old detailed form), not the quick log; the 75th walk read "Save case" on that form as success. Now Log a case and Repeat last open `/(tabs)/log` (QuickLog reads `repeat=last`).
- W-09 done: press and hold Repeat last logs a complete copy at once (`quickRepeat`: new case ID, today) with a Logged notice and Undo; an incomplete copy opens the confirm card. ASA, emergency and technique chips moved onto the quick-log card; "To finish" became `requiredStatus` ("5 of 7 required fields set · site, attending still blank"). Taps for same-as-last with ASA 3 and Spinal: 6 → 5. The line is above Save but scrolls; pinning it is W-09a.
- B-43 done: Choice options are announced "group: option" (Year "3" and ASA "3" were indistinguishable to VoiceOver and to Playwright).
- W-07 in progress: `content/planForm.ts` and `app/case-plan.tsx` ("Write the plan (form)" on a case). Ten sections; drug chips are `content/drugs.ts` names by the library's category; own chips; drug sets (`gas:drug-sets:v1`); plan templates (`gas:plan-templates:v1`, never the patient or history sections); "." + word in a note offers My checklists; `applyPlanForm` keeps "Your plan" items in step (ticked items stay). Both new stores travel in the plans-and-checklists backup. Next: saved phrases for ".", paste/dictation/board filling the form, attending preferences in the form.
- New rows: B-43, W-09a, J-K35a (no antiemetics in the drug library, so PONV has no library chips). TESTFLIGHT-REVIEW 126 (plan form grouping).

**Seventy-fifth run (7 Dec; no owner input, no feedback issues; studio plugins still absent from the session):**
- W-03 done: a case starts from a pasted plan or dictated pre-chart (Paste a plan → "Start a case from this plan"; the pre-chart passes `from=dictation`), a log template, or one of My checklists, besides a case name, board line or attending (`app/case/new.tsx`).
- W-04 done: Paste a plan and the pre-chart open with `into=<case id>` from a case ("Add a pasted plan", "Dictate into this case"); `enrichFromPlan` fills only blank draft fields (never age band or ASA, GAS2-28), adds plan items and named setups, and the screen says what it added. Every input is one history entry with Undo (`undoEvent`: restores fields unless edited since, keeps ticked items).
- W-05 done: case checklist = setups + "Your plan" (the resident's own sentences, `planItems`) + "Attending preferences" (new local store `gas:attending-prefs:v1`, `content/attendingPrefs.ts`) + "My items" (typed, de-identified). Attendings on case records and saved preferences count as known staff (`caseStaff`).
- E-06o done: negated mentions ("A-line not needed", "no a-line or central line", "declined a femoral nerve block") no longer fill ACGME fields (`negated` in `parseCaseText.ts`, rules-2026-12-11). Negation set `tests/fixtures/negation.json`: 6/24 → 23/24 all fields; other sets unchanged. E-06p added (conditionals, held-out set).
- W-16 and D-35a done: "Export plans and checklists (JSON)" and "Restore a Gas backup" (both formats, merge by id, never overwrite) in Today → Preferences, backups & about (`content/workspaceBackup.ts`). The case log JSON backup had no restore before.
- W-09 in progress: Today opens with "Your cases" (logged this week, Log a case, Repeat last, Start a case, today's and tomorrow's cases with checklist progress, To finish with owed fields named; `content/todayCases.ts`). Next: press-and-hold quick log, chip sheet with sticky "still owed" footer.
- New rows: E-06o, E-06p, W-16, D-35a, M-17 (labor epidural setup; the template matches none).

**Seventy-fourth run (7 Dec; owner asked for a Claude integration guide):**
- C-27: `ops/guides/CLAUDE-INTEGRATION.md` (Anthropic Console, Supabase projects and CLI, key as a Supabase secret, what sessions build, deploy, EAS public variables). D-51: no model names on everyday screens, a "Suggested" marker, disclosure in consent, privacy policy and E-23 (Apple 5.1.2, Anthropic's usage policy). C-28 added.
- W-03 (in progress): Plan → Start a case (`app/case/new.tsx`, `startFromText`) from a case name, board line or attending; `app/case/[id].tsx` shows owed fields, the merged checklist with saved ticks, setups, history. W-05 in progress.

**Seventy-third run (7 Dec; owner answered GAS2-29 and GAS2-30, asked for a design audit and a final review):**
- D-49: File now after logging plus a weekly reminder with File all ready (one tap each; the tap is the Submit). D-50: persistent on-device ACGME session plus iOS Password AutoFill with Face ID; Gas never sees the password; a Gas-held Keychain password is not built (it would put the password in Gas's code).
- Phase Y (design audit and overhaul, 14 rows; plan and tools in `ops/design/DESIGN-AUDIT.md`) and Phase Z (final Fable review, 4 rows; prompt and review-pack plan in `ops/prompts/FINAL-REVIEW.md`); PLAN §5 step 13.
- W-02: `content/caseWorkspace.ts` (GasCase: draft, merged checklist with origins, derived status, history; board migration; undo) and `workspaceStore` (`gas:cases-workspace:v1`). No screen yet.

**Seventy-second run (7 Dec; plan session; owner feedback with 32 Capnolog screens, D-48):**
- `ops/design/CASE-WORKSPACE.md` (W-01): users (Logger, Planner, Power user, Learner), one case record that any input starts and every later input enriches, done → filed, Capnolog adopt/improve table, text rules, build order. Phase W (15 rows) in the ledger; PLAN §5 step 12.
- Owner questions GAS2-29 (unattended weekly filing: D-13 and iOS background limits; recommended weekly reminder + File all ready) and GAS2-30 (ACGME password: iOS AutoFill, Gas never stores it).
- Capnolog screens were read from the owner's upload in scratch; not committed (third-party screenshots).

**Seventy-first run (7 Dec; owner working on the Anthropic set-up; built a Drive "Knowledge Base", D-47):**
- Textbook routing now starts from the owner's Drive Knowledge Base: studio-hq `knowledge/anesthesia/GUIDE.md` §2a, metadata mirror `drive-kb/`, `python3 knowledge/anesthesia/scripts/find_source.py '<topic or Table 26.7>' [--book KEY]` prints the Drive ID and page (run from studio-hq).
- M-08: total knee arthroplasty checklist (Jaffe 6e 10.5 + Hadzic 2e ch 33E from `625_`): 23 items, 1 difference; source `hadzic2-ch33e`; TESTFLIGHT-REVIEW 125. Hand-written checklists now: cesarean, lap chole, TKA.

**Seventieth run (7 Dec; no owner input, no feedback issues):**
- M-15: board cards show "Checklist: <setup>" buttons (`content/boardChecklists.ts`, reusing `findProcedure`); "EGD" finds nothing, logged as M-16.
- M-08: laparoscopic cholecystectomy checklist (Jaffe 6e 7.7 + Barash 9e ch 44, read from scratch `txt/barash/ch44.txt`): 24 items, 1 difference (insufflation pressure); source `barash9-ch44`; TESTFLIGHT-REVIEW 124.

**Sixty-ninth run (7 Dec; owner tested `main` and asked for less text, colour coding, a quick and an in-depth view, favourite and importable checklists):**
- M-10: `content/sectionStyle.ts` gives each phase or section a colour, icon and tag; `utils/highlight.ts` bolds doses in the section colour; a colour key heads each checklist.
- M-11: setup pages have View: Quick (summary, calculators and tools, checklist) or In-depth (item sources, source differences, every Jaffe section, colour-coded).
- M-13, M-14: Favorite checklist; Copy to my checklists (`app/my-checklists/`, store `gas:my-checklists:v1`, `content/myChecklists.ts`); import by pasting, de-identified on the device. Today → Keep close → My checklists.
- New rows M-12 (concise key points per section, needs writing per case) and M-15 (checklist on tonight's board and the to-do list).

**This run (owner, 6 Dec: Drive reorganized into four collections with eleven new books, D-43; feedback that case checklists were generic, D-44; will test TestFlight builds from `main`, D-45):**
- studio-hq knowledge v2.1: folder IDs for all collections and books (GUIDE.md §2), Hadzic 2e ingested (31 files, 104-row chapter map, book page = PDF page − 29), `collection` column in DRIVE-FILES.csv, Drive `_REFERENCE-INDEX.md` replaced (new ID `11_r_7ZStj4oj5k3mwoB7j6-7TiRrgD_X`). Ten other new books are folder-level only (studio-hq K-08).
- M-06: the six September procedure cards are retired; their ids redirect to Jaffe setups (`procedureRedirects` in `content/catalog.ts`).
- M-07: every setup page opens with a checklist built from its own Jaffe text (`content/caseChecklists.ts`, `features/CaseChecklist.tsx`).
- M-08 (in progress): cesarean checklist written from Jaffe 6e 8.3, Chestnut 6e ch 26/37 and M&M 7e ch 41: 30 cited items, 5 source differences on the page (TESTFLIGHT-REVIEW 123). Scratch texts of those chapters were read with targeted searches; nothing committed.
- B-03e: `expo/app.config.ts` stamps the commit; Today → Preferences, backups & about → About this build shows it.

`content/caseSetups.ts` holds **455** setups. TESTFLIGHT-REVIEW has 137 items.

**Siri status:** TypeScript core done; B-29b in progress; B-29c (native App Intents) is possible now that the dev client exists.

**Open with partial sources:** G-03, G-28 (GAS2-25), G-39a. **Blocked:** G-31 (HQ-02), H-39 (GAS2-27), D-33a (GAS2-28).

**Next rows:** W-14 remainder (lines per bullet at phone width, with Y-05; number chips) → E-06q after GAS2-31 → W-10 filing queue when the dev build allows; W-08a and W-15's not-filed part wait on a TestFlight build and W-10; then W-08 (dictation into the case: mostly done through `into`; add on-device speech) → W-15 (weekly review) → W-14 → W-13 (PLAN §5 step 12), each from Jaffe plus the subspecialty text (GUIDE.md §5); M-08a (next checklists by ACGME volume); M-17; H-28d; D-32f; D-22; B-29c. M-09 as the owner's TestFlight feedback arrives. Phase C after GAS2-20.

**Owner side, in progress:** GAS2-20 (Anthropic); GAS2-27 (unlabeled frames); the textbook upload. Do not ask.
**Content review:** `ops/TESTFLIGHT-REVIEW.md` (169 items).

**Run 133, continued (13 Dec 2026 UTC), S-004 steps 3 and 4:** commits b459e93 (top of the case page: one summary
line, add buttons subtle and under it), ff0d9eb (checklist depth, default Full, kept on the device), 97f13be (ranked
tool row). 1132/1132 tests, 17/17 mock e2e, web export builds, nine review journeys OK with 0 STOP. Case page above
the fold 8 controls, 57 words, 0 primary buttons (budget 7, 40, 1). New row S-030 (tool row agreement below target);
new owner question GAS2-S004-1 (default depth by training year). Not run: device or VoiceOver checks, axe and
contrast after these three commits. Next: S-004 stage switch and remembered dismissals.

## UltraCode session 4 (21 Dec 2026, Claude Opus on the Mac, branch claude/ultracode-s4; paused before END)

- Units: U4.1 to U4.8 applied and gated (S-085 to S-092), plus fix-d51 rows, the ACGME mock guards, 15 side rows and 8
  stranger-review fixes (S-216 in part). Gates r1a, r1b, r2a, r2b, r3a, r3b all green; main last at df7d5988.
- Numbers at gate r3b: 2,361 tests (2,109 at the start), e2e green, journeys 19 OK, flow-audit 42/42, axe 0, 0 raw dates.
- Ledger: 846 / 1188 (811 / 1152 at the start).
- Paused by the owner (app restart, new model next). Left: S-207 (partial work in scratch/ultracode/wt/s4-t1, unreviewed),
  the END checks and native matrix (scripts in scratch/ultracode/logs, not run), HANDOFF §3. Next: session 5 (D-116).

## Craft session C0a, ground (24 Dec 2026 PST, Claude on the Mac, branch claude/craft-c0a)

- The owner approved `ops/prompts/CRAFT-PROGRAM.md` (D-123). Seven steps, each its own commit: 98821d24 (plan, 33
  reports, D-123), cd2604bc (Phase T, 139 rows; left-out ideas; retags), b9b29d5d (the update change made safe),
  488de8fe (D-124 to D-147; program §4 and §5; `--text`), b7bc13dd (triage and finish-line map), then the session end.
- Agents: 7 report readers and 1 scout; 16 triage readers and checkers, 1 table critic, 3 scouts; 4 reviewers of step 3
  before its commit; 3 at the session end. No builder: the lead wrote every change.
- Numbers: tests 4,143 to 4,163; e2e 208; journeys 19 OK; helper tests 12 to 26; gate 13 of 13 on `scripts/gate.sh`.
  Ledger 1,329 / 1,783 to 1,336 / 1,930 (corrected in C0b, S-827; first written 1,335 / 1,933). Open 2.0 rows 287 (286 counted; S-779 was hidden) to 408 at the session end with Phase T (first written 410).
- Not done: nothing on a phone or a simulator; the browser scripts outside the gate; CI is red on main (S-826).
- Next: Build 0 by the owner; craft session C0b.

## Craft session C0b, spikes (24 to 25 Dec 2026, Claude on the Mac, branch claude/craft-c0b)

- Commits: 7c557530 (C0a end-review fixes, S-827), 43263c6d (dark palette, T-C0b.hex), ea7efe7a (candidate stack built;
  S5, S6, S10), d57b3efc (S13; papercut list), 4c074cb2 (S7), efabcf39 (S2, S11), 9733d112 (S1, S3, S4, S8, S12),
  fc15ef4c (S9, baseline, owner list), then the session end.
- Agents: about 60 in six workflows and a few single agents: protocol writers and checkers, two stack builders, three
  baseline readers, one runner and one independent checker per spike (18 agents for the nine candidate-build spikes),
  three end reviewers with their verifiers. The lead built the native candidate, owned git, `ops/`, the simulators and
  Metro, and wrote every ledger row.
- Numbers: tests 4,163 at the start and the end; gate 13 of 13 both times; helper tests 26 to 28. Ledger 1,336 / 1,930
  to the totals in the session-end commit; Phase T 7 to 23 of 139 done; open 2.0 rows 408 to 411 (18 finding rows added, S-829 to S-846).
- Verdicts: 2 go (S10, S12), 10 go with conditions (S3 and S4 are split), 3 no-go parts (lists, card zoom, keyboard
  library). The end review (three readers, each finding checked by a second) gave 43 findings; 1 refuted, the rest
  fixed in the session-end commit or turned into rows S-840 to S-846 and owner questions GAS2-C0B-3 to GAS2-C0B-6.
- Not done: every iOS 18 step (no runtime), every phone check, Release-build checks of sheets, share-in cold start and
  the zoom; the browser scripts outside the gate. CI is red on main (S-826).
- Next: the owner's Build 0 and his answers to GAS2-C0B-1 and GAS2-C0B-2; craft session C1.

## Craft session C1, surface and type (25 to 26 Dec 2026, Claude on the Mac, branch claude/craft-c1)

- Units: C1.R 31ea7544; C1.0 2e34cbde, 2a606705, d972ae28, f634e04e; C1.1 474a95e2; C1.2 805e65ee; C1.3 604b52bf;
  C1.4 6cb5dc20. Each built in a worktree by a builder agent from a scout brief, read by a design critic and an
  adversarial reviewer in a loop, applied and gated by the lead, then read on three simulators by another agent.
- Numbers: tests 4,163 at the start, 4,231 at the end; gate 13 of 13 at each round end (e2e 208). Raw sizes on Txt
  270 to 7 (allow-listed). Font weights in use 5 to 3. Tab-root budgets unchanged through C1.3 and C1.4. Ledger
  1,336 / 1,930 at the start to the totals in the session-end commit; Phase T 23 to 29 of 139; finding rows S-847 to
  S-864.
- Reviews: C1.3 took 3 critic rounds, 7 review rounds and a closing fix-and-verify; C1.4 passed its critic at once
  and its review on the second round. Stranger reviews of ad6bcd67..f634e04e and 805e65ee..6cb5dc20 found no
  clinical, privacy or test fault (S-849, S-861). A completeness critic found three plan clauses met in part (S-862).
- END checks: all browser scripts of HANDOFF §3 run; two stale scripts found and diagnosed (S-864). Native matrix
  against the C0b baseline: the expected C1 differences on every screen, crisis and v1 screens 0 px on two devices.
- Not done: any phone check; K1; Large Content Viewer, Bold Text widths and increased contrast in dark on a device.
- Next: craft session C2 (kit and chrome), round 1 from T-C2.R with S-852, S-860 to S-864; or K1 first.


## Craft session C2, round 1 of 5 (26 Dec 2026, Claude on the Mac, branch claude/craft-c2)

- Unit T-C2.R only: 70c6f18a (checks half), 4cd0c916 (papercuts half), c887d131, 943b2c48, f0b75bcb, 7cfe1650. Two builders in
  worktrees, each with a critic or an adversarial reviewer; seven scouts read rounds 2 to 5 ahead
  (`ops/audits/craft-c2/`). Then a whole-diff reader, a native critic and a completeness critic, all read-only.
- What the readers caught that the builders and the lead had not: joined dates that split inside a word at the largest text
  (c887d131), a capped "⋯" with no Large Content Viewer (943b2c48), and words off the screen after a text-size change
  with Gas open (f0b75bcb; older than the round, on the v1 crisis page too).
- Numbers: tests 4,231 at the start, 4,257 at the end; gate 13 of 13; e2e 208. Pages that keep their shape after a text-size
  change with Gas open: 6 of 15 before, 21 of 22 after (iPhone 17 Pro). Ledger 1,367 / 1,968 to 1,372 / 1,973; five rows done
  (S-858, S-861, S-863, S-864, T-C2.R), five added (S-865 to S-869).
- Not done: rounds 2 to 5; any phone check; native pictures of the empty states (no empty scene in the development
  build, S-866 item 17); K1.
- Next: craft session C2, round 2 (T-C2.1 icons, T-C2.4 state kit); or K1 first.
