# K1 recovery, 1 and 2 January 2027

The coding service stopped. GitHub still had bda6a443 on claude/craft-k1-lead and e7eed67e on main. The lead contains local main
(8863ec63). The other two branches are unfinished. Review K1 here before moving main. Keep the K2 filing work separate until then.

Start at **S-1021** on the lead. See `ops/BATON.md` and the last entry here for the current checks and preview.
The numbered trials below are local experiments.
Each later patch includes the earlier changes it keeps. Never stack the patches or send the backup to a service.

## Where the work survived

On this Mac, R is `scratch/ultracode/nx.noindex/rev/restart.SUIG6nhy`. Keep it private. Do not commit or upload it.
R/backup has a Git bundle including the stash, the worktree list and the patches. Of 24 worktrees, 14 had changes to
210 tracked files and one untracked test. R/save.py checked the bundle in a separate repository and replayed the staged
and unstaged changes against each original commit, comparing file contents. Check the copies with
`(cd "$R/backup" && shasum -a 256 -c SHA256SUMS)`. Keep the originals too. Do not change k1-old.

For a trial, use a new checkout at the named commit from R/backup/index.json. Apply that tree's staged.patch with
`git apply --index`, then unstaged.patch without --index, skipping empty patches. Copy untracked files to their relative paths.
Do not run a whole-tree merge. The following worktrees are under `scratch/ultracode/wt/`.

| Order | What to recover | Why it waits |
|---|---|---|
| 1. Ages and weights, T-K1.1 | Apply the Expo diff e7eed67e..af7fb334, the S-817 stepchild change in parsePlan.ts from af7fb334..4b750f4b, then the k1-join working diff against 49e3e170, including staged work. R/ages-as-found.patch is the isolated result at bda6a443. | S-996. Set s5 in `scratch/ultracode/nx.noindex/rev/k1num7.vTHH/w` had 85 wrong ages on 3,311 synthetic lines previously read correctly. Check all six sets, pins, timing and S-654. |
| 2. Names, T-K1.2 to T-K1.5 | Take the rest of the Expo and Supabase changes in af7fb334..4b750f4b and the k1-names diff against 419e493b. Include the untracked names-k1-n6.test.ts. | Check the saved full name exception (D-154), repeat redaction (S-783), outgoing messages and per-word controls (S-963). E-33c failed in a saved run, 1,543 of 1,544 passed. Regenerate locally and retest (S-997). No deployment (D-166). |
| 3. Techniques and long pastes | k1-words at 0bf8e4de against 419e493b | Needs the ages change too. Test the combined path (S-903, S-986). Keep the original speed assertions. |
| 4. Case edits | k1-page diff against 419e493b, including the index | S-760, S-1000. Check conflicts after the first edit and discarded text past character 300. |
| 5. Two patients | k1-two working diff against 419e493b | S-985. A saved trial retained fields on 31 of 900 lines. k1-last is a trial only. |

Then finish S-815, S-984, S-963 and the remaining K1 rows. Compare actual input, stored case, calculator and exported text on synthetic data.
Review on the SE and 17 Pro, run both engines, review the combined diff and recheck the ledger before preparing build-a.
Only the owner builds or publishes. D-166 keeps remote evaluation on hold.

## Starting evidence

At bda6a443 the legacy gate passed 13 of 13 with 5,052 unit tests, 208 browser tests, 20 journeys and no stops.
The privacy benchmark caught 252 of 252 with no false positives. The release tool had 28 passing tests.
GitHub Verify app passed (run 53167647024). Logs are in R. No clinical values changed.

The local audit found 10 moderate and 6 high issues. In addition to S-848, the January lockfile check found
js-yaml 4.3.2 under Expo tooling and ESLint, node-forge 1.4.5 under Expo CLI and code signing, and ws 7.5.14 under
React Native, Metro and developer tooling. The first versions outside the individual reported ranges are 4.3.3,
1.5.0 and 7.5.16 respectively. These are candidates only. Test a compatible lockfile, check the export for reachable
code, and follow the native runtime rule before changing dependencies (S-999). No dependency was changed.

## Restart checkpoint on the K1 lead

- f3ca217d fixes the midnight test S-1002. At 00:50 UTC, GitHub sent `prep: '1'` because the fixture had tried to
  mark a case before its service day. Reproduced locally in UTC. The clock now crosses midnight by an hour, the current
  case is asserted and all four navigation tests pass in UTC, New York and Honolulu.
- 735f7d73 and 30ae6ee8 fix S-654 and S-1003. Importing 103 synthetic rows, saving 100 and changing the answer to No
  used to name no lines. The notice now identifies lines 2 through 101 and clears them for a fresh list. It also
  reflects partial marks on existing cases. The first local check failed S-456 on statement order. The next failed
  S-821 on an unrecognized promise rethrow. The final code restores the order and uses try/catch. No guard changed.
- The age trial below is separate. It is **unsafe to merge**. Its tests and rules do not run on the K1 lead.

## Local simulator build at 9dbbf855

S-1006. Xcode stopped with exit 65, `cannot find type 'PrivacyCover' in scope` and `cannot find 'PhoneBackup' in scope`.
Refreshing Pods as in `ops/HANDOFF.md` section 6 restored both. With signing disabled the launch hit
`Keychain access failed: A required entitlement isn't present`. Signing locally with `CODE_SIGN_IDENTITY=-`
fixed the simulator launch. No native source, bundle ID or runtime changed.

R/pods.log and R/native-signed.log record 138 installed pods and the successful Debug build. R/verified contains
51 synthetic screenshots including 21 routes each on iOS 26.2, iPhone 17 Pro light at default text and SE dark
at the largest size. Both opened Log → More → Import a case list. Only the local mock was used for filing.
The phone check on iOS 27.4 is still open.

### Earlier review of the 9dbbf855 screens

That review used a subset with 18 matching names, including nine SE system prompts. The complete C0b
baseline has 42 matching route images, all unlocked. See the later comparison under S-1029. Neither set
shows the result of an interrupted import. Verify that on the final build.

| In R/verified | What to check next |
|---|---|
| se_dark_largest_or-crisis.png | No scenario before scrolling. Keep S-192. |
| se_dark_largest_or-crisis-mh.png and se_dark_largest_appstore-crisis-high-spinal.png | A jump to step 3 and a repeated title respectively. Neither shows the first step (S-1007). |
| se_dark_largest_library-drug-1.png | No dose in view (S-153). |
| se_import.png | The pinned title reads “Resident case l…” (Z-02d). |
| pro_filing.png | The mock sign-in button is about 21 by 7 pt (S-1008). This says nothing about the live site. |
| pro_light_default_case-case-demo-lap-chole.png | The Prep footer already said “Case done · log it” at C0b. This is intentional at every stage (`expo/tests/case-view.test.ts`, U2.7). |

## Build A preparation, T-C3.P

For a local look at the recovered app follow `ops/guides/TESTFLIGHT-LOOP.md`, “During K1 recovery”.
The two exports at 578a029f passed 13 checks each. Legacy measured 13,581,570 bytes and Reanimated 14,670,697
bytes (+1,089,127). Both passed 48 swipe checks, 20 journeys, 208 browser and 5,057 unit tests.
Repeat on the final commit. Launch and memory on the phone are unknown. Keep legacy embedded.

The 578a029f results are in R/release-legacy and R/release-reanimated. R/lead-preflight.log confirms the local
release export excluded the mock. R/lead-review.log records the expected separate clinical block on 665 entries.
R/lead-deid.log covers the lead only (252/252, no false positives). GitHub Verify app passed in run 53244850524.
No one moved main, tagged Build A or sent an update.

The following are **earlier C3 evidence** on this Mac, relative to `scratch/ultracode/c3/native/`.
Check the final K1 screens against them before packaging.

| Item | Material to reuse or verify |
|---|---|
| Today, case, drug, Log and sheet | First five columns of `r18/pack/before-and-after.png`. The sixth shows the receipt. |
| Undo toast | The frame at 4.620 s of `before/motion/3_message.mov` and `r18/pack/PRO_light_message_undo.png` show the same action. The earlier PNG is a strip of frames. |
| Tick, fold, swipe and sheet | The four MP4 files in `r18/pack/`. |
| Remaining motions | The C3 samples are indexed below. Also see `r3/rec/PRO_R_page_leave.mov` and `r5/rec/PRO_R_{tabs,thumb,q3}.mov`. Compare with `ops/design/MOTION-HAPTICS.md` on the final version. |

After combined review, repeat the native matrix and both engines on the commit that will ship. Verify the runtime
and mock exclusion, then tag `build-a` on main. Include `ops/guides/MEASURE-ENGINES.md` and the current
`ops/FOR-REVIEW.md` question 1. Before replacing a TestFlight build containing cases, save **both** JSON exports
in `ops/guides/PHONE-PACK.md` step 1a. Only the owner builds or publishes. Sign out after each command (D-165).
No server changes or paid evaluations (D-166). The supervised live filing still waits for C7.

### First preview from 9dbbf855, kept for comparison (T-C3.P)

The earlier version is `R/resume/preview/index.html`. Use the S-1029 preview below for review. The copy in `R/resume/Gas-Build-A-Preview.zip` contains
only the viewer and its media. SHA-256 `c33d12e21c54d866a04f5d03f7f45865dda6d1523e4acfd089b32ff3a52957eb`.
The first tab has all 51 screenshots from R/verified. The six pairs show the earlier C2 and C3 builds on
the 17 Pro. The clips come from C3 alone. The phone checks still wait for Build A.

| Clips | Source in scratch/ultracode/c3/native | Start and length in seconds |
|---|---|---|
| Tick, section, swipe and sheet | r18/pack, four MP4 files | Whole clips |
| Press, Hold | r2/rec/PRO_L/hands.mov | 14.4 for 3.4 and 18.1 for 5.4 |
| Appear, Highlight, Tick, Complete, Advance, Swap, Slide, Fill, Level and Roll | r2/rec/PRO_L/cat.mov | 19.6 for 2.9 |
| Seal | r2/rec/PRO_L/cat.mov | 25.8 for 2.5. The second press brings Seal into view. The first takes it offscreen. |
| Ink and Fold | r2/rec/PRO_R/cat.mov | 20.0 for 2.9 |
| Receipt, Pop and close | r3/rec/PRO_L_rec_leave.mov | 15.3 for 6.1 |
| Leave, sliding rows | r4/rec/PRO_L_cat.mov and PRO_R_cat.mov | 14.3 for 4.0 and 14.2 for 4.4 |

The first browser run timed out on the left arrow after two quick clicks. The viewer now reads the active
item from the address on each press and places the controls outside the video. The Undo comparison used
the strip at first. The single frame is now 1,206 by 2,622 pixels, the same as the other 11 pictures in
the pairs. `R/resume/preview-test.cjs` tested 49 views at 1,420, 390 and 320 px offline. The 63 images
decoded, all 12 clips loaded and the controls passed (`preview-c.log`). `pack.py` compared each of 76 ZIP
entries to the original file. Keep these materials local. Repeat on the combined K1 version before tagging.
Include S-461.25 and S-461.26 in S-1017. In the age draft a possible block becomes a performed block on
both a typed line and a board when the qualifier disappears.

## Browser checks after recovery

The first run on the Reanimated export from 836d03cf passed 44 of 48 commands. R/browser/summary.txt lists
each result. Four failed. The reruns below keep the original thresholds. The phone behaviour is still unverified.

| Check | What failed and what passed |
|---|---|
| S-1011, second-tap | S-416 required more than 44 pt but measured “a row 4 pt away, 300 ms after the chip: /or/crisis”. The guard correctly ignored it. On the same export the test now verifies both taps on the row. At 4.0 pt the list stayed open and at 82.6 pt the row opened. With reduced motion 11/12 → 12/12, with motion 5/6 → 6/6. See R/retest/second-tap.log. |
| S-1012, editor | “after Crisis Log case is at 591, \"Log case is below\" drawn 0 times”. K1 restores scroll position (S-834). The first two-return test hit “locator.waitFor: Timeout 12000ms exceeded” on its second Back. Wait for the Crisis list to appear first. R/checked-ui/editor.log shows y 719 and one cue before scrolling, y 591 and none after scrolling. Fresh questions still start at the top. |
| S-1013, standard and increased contrast | On the dark catalogue, two transparent sizing copies inherited black (1.31:1). They now share the visible text colours. Each run still measured 3,650 texts across 28 light and 28 dark pages, 2 failures → 0. Catalogue minima 1.31 → 6.52 and 1.31 → 7.09. The four comparisons in R/check-copies.py found the visible labels identical in colour, position and size. The contrast check is unchanged. |

## T-K1.1. First review of v4

The first blocker was **S-1005**. In R/ages, the reader tested a synthetic identifier label on one line and a time-shaped group followed by
an age-shaped group on the next line. In two of two examples `readCapture` retained the digits in cleaned text and set
an age band. A label on the same line now works. Keep the original privacy tests, add the split-label cases and
check cleaned text, stored fields and outgoing copies. Regenerate case-build locally. Do not deploy.

The review also found S-1004, weights belonging to companions, and S-996, short intervals, infants and other people's ages. Recheck
S-1001 across all paths. The broad procedure match can mistake a symptom for an operation. A prior note changes
the result for a newly appended line. Test both. Do not promote a patch on the strength of a green focused suite.

R/ages is a private clone at bda6a443. Its index has the recovered ages and its working tree the trial. Take the
whole diff against HEAD, including the new test. R/ages-v4.patch holds all 21 files, SHA-256
`48c1ac75095f8c6cf00d0b66841acb27ca2b4386c283b1144475e8e4caf30aca`. It already contains two rules from the
names draft and the regenerated server counterpart. Reconcile those when joining names. Leave the other drafts intact.
For a replay at the root, export O as the absolute path to R. Use the heavy queue for
`bash "$O/score.sh" next 5 4 6 1 2 3` with a fresh output name in place of next. Each original input is synthetic.
R/wrong.py compares exact ages and weights against the interrupted draft. Evaluate Siri and build bands separately.

| Set | Graded age and weight inputs | Wrong ages, interrupted to v4 | Blank ages in v4 | Wrong weights in v4 |
|---|---:|---:|---:|---:|
| s1 | 6,860 | 4 → 3 | 94 | 0 |
| s2 | 3,780 | 8 → 8 | 256 | 63 |
| s3 | 4,704 | 3 → 2 | 96 | 0 |
| s4 | 3,210 | 27 → 2 | 391 | 0 |
| s5 | 3,311 | 85 → 0 | 131 | 0 |
| s6 | 1,540 | 61 → 0 | 49 | 0 |

Across 26,221 paths, 23,405 graded exact values, 2,816 graded bands only. Some paths repeat a line. No new wrong
nonempty exact age or weight against that draft. Fourteen correct ages and two correct weights became blank.
The independent band read found 0 wrong bands and 92 blanks. The script uses the earlier review's tolerances,
0.6 kg and 0.5 months (1.01 months under two years). Keep blanks separate from wrong answers.
Trial tsc passed, 155 of 155 focused tests passed including E-33c, de-identification 252 of 252 with no false
positives. These checks missed the split-label error. The complete names draft has yet to pass E-33c.

### Trial assertions to review before integration

Paths are under expo/tests. On bda6a443 the revised expectations failed nine tests in the five files below.
They pass in the private trial. R/old-pin.log and R/age-4-tests.log hold the results. No assertion in the lead was relaxed.

| File and line in v4 | Earlier | Trial | What remains guarded |
|---|---|---|---|
| capture-note-s5-1.test.ts 270 | 10, 7, 8, 35 known misses | 9, 7, 8, 35 | All three list separators still keep zero complete lists. |
| measures-s690.test.ts 188, 200, 245 | Unresolved ages | 72, 456 and 924 months | A relative's numbers stay out. The middle case gets its own 61 kg. |
| measures-s690.test.ts 257, 264 | Unresolved ages | 18 months in both | Neither borrows the mother's weight. |
| weights-s485.test.ts 38 | Unresolved weight | 21 kg | Reject the father's value. |
| weights-s669.test.ts 17 | Unresolved weight | 8 kg | Use the infant's value and exclude the parent's. |
| whose-s807.test.ts 136, 171 | Unresolved ages | 96, 540, 792 and 9 months | Retain the age across a duration and an explicit month unit. Keep the unresolved controls. |

The trial restored the original 100 ms elapsed-time check, best of three. Keep it and the long-paste timing check.

### Split labels on the restarted branch

R/resume/ages is a separate copy of 98cdfd7d. Its index is v4 and the work on top is private.
R/resume/ages-v5.patch holds the first change including v4, SHA-256
`095f0a1f113222e1ba50663204e5e161b67b5b46773ebeaa8032c95c54b941cb`. Keep the original copies unchanged.

S-1005. In 1,656 invented lines (23 labels, six separators and 12 pairs of numbers), v4 left digits on
1,242 lines and assigned ages on 1,548. In v5 both counts were zero. All 1,656 kept the operation.
See R/resume/idscan.cjs, labels-v4.jsonl, labels-v5.jsonl and labelstats.py. The test beginning
“across lines a record label” failed in v4 and passed in v5 including the local server copy. The focused
suite passed 62 of 62 and eval:deid 252 of 252, no false positives. This is a first sample. Check what
the case stores and replay the other age and weight sets before considering the change for the lead.

### What the wider checks caught

S-1005. In v5 the new saved-case test failed. When the next characters were joined to a sex letter, one
case still supplied 816 months to a calculator. The second set had 2,535 failures in 9,800 app and local
server comparisons. The copy on each side gave the same result. In v6 all 9,800 and the earlier 1,656
passed, as did 111 focused tests and 252 of 252 de-identification examples, with no false positives.
The saved-case test checks typed text, a pasted note, dictation, a board, a later note, a personal item
and the plan form. See R/resume/compact.cjs, save-v5.log, suite-v6.log and the two S-1005 test files.

S-1004, S-996 and S-1014. In v8, the six sets still had one wrong age. Another 188 previously correct
ages became blank. An early rule removed the duration and left the words “of pain” against the actual age.
Count the duration before deciding which age to keep. With a name between two ages, use the original
words to disambiguate only an age that survived removal. A saved item that has lost the context may have
to leave both ages out.

| Six sets | Wrong ages | Blank ages | Wrong weights | Blank weights | Wrong bands | Blank bands |
|---|---:|---:|---:|---:|---:|---:|
| Interrupted | 188 | 1,040 | 63 | 755 | 17 | 90 |
| v4 | 15 | 1,017 | 63 | 689 | 0 | 92 |
| v8 | 1 | 1,166 | 0 | 685 | 0 | 106 |
| v9 | 0 | 987 | 0 | 684 | 0 | 90 |

Even v9 lost two correct infant ages from v4. Both came after a duration in days. R/resume/weight.cjs
also found 602 wrong readings in 2,800 variations of a companion label right before a weight. In v10
those two ages came back and none of the 2,800 weights was taken. All 400 controls kept the patient's
weight. These are invented lines for finding faults, not a measure of accuracy in use.

R/resume/ages-v10.patch holds the trial against 98cdfd7d. SHA-256
`f213c15884d4e8c53d52ff42a5b80ab0469ba13481b204233df3a97ba8a91433`.
To repeat the six sets, export O as the full path to R, K as `$O/resume` and A as `$K/ages`.
From the lead root run `bash "$K/score.sh" next 1 2 3 4 5 6` through the heavy queue, then
`python3 -B "$K/grade.py" next`. Choose an unused name for next. Keep the held-out set separate.

### 2 January. Ages on a saved note

The v10 full check passed 5,129 of 5,132. Three tests failed. Keep all three expectations.

| Test in expo/tests | Failure | Change in the private trial |
|---|---|---|
| identifiers-s498.test.ts, S-500 | `MRN [ID] female TKA` where `[ID] [AGE>89] TKA` was expected | Limit the split-label rule to a possible time, and test both copies. |
| weights-s669.test.ts, S-669 | `Grandma 70 kg raising infant 6 kg, hernia repair: 6, not null` | Do not let deleting one number make an ambiguous line look certain. |
| whose-s807.test.ts, S-808 | `scoliosis PSF 14F + w/ mom + dad, 48 kg` gave `undefined !== 48` | Distinguish being with someone from a statement of that person's weight. |

The focused reruns passed. On the six sets, v12 left 983 ages, 685 weights and 90 bands blank with
no wrong readings. A separate 4,200 open lines showed three wrong weights. In o98, o584 and o1745 a
sibling's age ended a line and their weight began the next. In v16 all three weights were omitted and
o2612 got the patient's weight back. The 4,200 ages and bands were right, with 4,179 right weights and
21 blanks. Six wrong weights in the 459 row examples are still with case edits (S-760 and S-812).
S-1017 records differences from the interrupted combined branch to check when the units meet.

The earlier independent reader's two other sets in `R/../k1num7r.IMDU` cover 9,000 invented notes,
each read nine ways. In v12, 709 of those 81,000 paths gave 764 wrong fields, from 225 notes.
There were 371 ages, 286 weights and 107 bands. Among them were comparisons, staff and relatives
separated from their age or weight by a name or an action. The targeted replay of those paths went
from 764 wrong fields to 30, then nine, then zero in v16. This replay accepts a blank separately
from a wrong answer. The full comparison and a new independent read still matter.

`R/resume/ages-v16.patch` against 98cdfd7d has SHA-256
`e142890884a841ca3c4c81b00e339909c7ba8d233b2857fd47fbb8ecc2181339`.
Use `bash "$K/replay.sh" next` for the public examples and six sets, then
`bash "$K/earlier.sh" next s1 s2` and `python3 -B "$K/review-lines.py" next` for the 81,000.
First save the exact diff with `git -C "$A" diff HEAD --binary --full-index > "$K/ages-next.patch"`.
Replace next throughout with an unused name. Keep these private. No server was changed.

### The seven failures beyond the replays

Both sets of earlier readers had zero wrong nonempty ages, weights and bands in v18. The v18 full
suite still failed 7 of 5,138, all in `expo/tests/age-numbers-k1.test.ts`. The failure details are
in `R/resume/check-v18.log`. Keep the tests as written.

| Group | Actual and expected |
|---|---|
| readers, test 127 | After “mom at bedside”, an illness duration gave 24 months instead of 48. The same mistake affected two adult lines and another child. |
| Who is only there and ruling 4, tests 136 and 148 | A child with a parent at bedside lost 17 kg. |
| Two patients, test 141 | Two different procedures and ages were treated as one case, with 5y, instead of stopping the read. |
| Ruling 2, test 144 | An age over 89 written in short years gave no band. The expected band is ≥65 years. |
| Last readers, tests 167 and 168 | Two adults acquired a companion's 72 or 85 kg instead of a blank. Four children lost the weight after a visitor's age. |

In v21, a visitor's age before the person's role is left for the existing family logic. Keep both
ages if the following words indicate another procedure. Preserve the distinction between a full
stop and a comma, even when an initial and its full stop have become a name tag. The targeted
27 tests passed in v20. In v21 the last saved-note case also passed after a masked initial.

The exact `R/resume/ages-v21.patch` against 98cdfd7d has SHA-256
`74c7d0e764e483b0b0798814ba844879ab9f0219608227b5d3023034643bc88e`.
The patch and its reverse passed a dry run. The six sets had zero wrong nonempty ages, weights or
bands, with 983 ages, 704 weights and 90 bands blank. Against v4, 30 correct weights became blank.
Of those, 29 follow a companion or staff description with no explicit owner for the weight.
The last involves a word removed in a personal note (S-1019). Against the interrupted draft, the
losses were 13 ages, 32 weights and four bands. Two schedules stated the time after the operation,
outside the header rule. Two lines included an illness duration.

| Nine paths each on 9,000 earlier notes | Wrong ages | Wrong weights | Wrong bands |
|---|---:|---:|---:|
| Interrupted | 1,398 | 297 | 445 |
| v12 | 371 | 286 | 107 |
| v16 | 3 | 0 | 0 |
| v21 | 0 | 0 | 0 |

The last line still had 6,702 blank ages and 5,106 blank weights across 63,000 paths. The band
check counted 30,555 blanks on 81,000 paths, including paths that do not return a band.
Against the interrupted reader, 446 correct ages, 579 weights and 404 bands became blank.
See `gap-v21.log` and `detail-new-v21.json` for each change. Among them are 18 compact room
headings (S-1018), clinical words masked near a duration (S-1019) and dictation that may give a
visitor's weight. These are repeated synthetic examples. The numbers say nothing about prevalence.

S-1005 in v21. On 1,656 split labels, 0 fragments, 0 ages assigned, 1,656 operations kept.
On 9,800 variations, 0 differences between the app and local server copy and 0 failures.
S-1004 had 0 of 2,800 companion weights taken and 400 of 400 patient controls retained.
The first `eval:deid` could not open its local pipe (`listen EPERM`). With the pipe allowed,
252 of 252 passed with 0 false positives. See `labels-v21.log`, `compact-v21.log`,
`weight-v21.log` and `eval-v21.log`.

### T-K1.1. The room and start time in v23

All 5,138 tests passed in v21, including the seven failures above. The two new S-1018 checks then failed.
The first got `RM [ID] YO M ankle ORIF`, losing the age, and the second got `OR 7 0730 68 F ankle ORIF`,
keeping the room and time in the text prepared for sending. See `R/resume/room-red.log`.

In v23 only a room label at the start, followed by a possible clock time and an age with a unit or sex,
qualifies. A record label takes priority. The outgoing text drops the room and time. No network call was made.
All 29 focused tests passed, including invalid times, labels, older ages and the check of the regenerated
server files. In 640 further examples varying room, clock, separator and age, no age band was lost or wrong.
All retained the procedure, masked the older ages and omitted room and time from the outgoing text.
The app and local server gave the same cleaned text. See `room-v23.log` and `header-v23.log` under R/resume.

| Synthetic set | v23 result |
|---|---|
| Six earlier sets, 26,221 paths | All outputs identical to v21, including the blanks. |
| 9,000 notes, 81,000 paths | Zero wrong nonempty ages, weights or bands. 6,612 ages and 5,106 weights blank on 63,000 paths. 30,447 bands blank, including paths without a band. |
| Difference from v21 | 90 ages and 108 bands recovered on 18 headings. No correct value lost. On 276 paths the cleaned text changed, including 50 title changes. The differences were room, time, masking tags and age or sex prefixes. No empty titles. |
| Difference from the interrupted reader on 81,000 paths | 356 correct ages, 579 weights and 296 bands became blank. The missing readings include ambiguous companion weights and lost words (S-1019). |
| 4,200 open lines | 4,200 ages and bands correct. 4,179 weights correct, 21 blank. Check names and techniques separately (S-1017). |
| Separate ledger examples | Six wrong weights in the case editing paths still need K1.6. See `rows-v23-report.log`. |
| Privacy and companion controls | 1,656 split labels masked with no age set. No failures in 9,800 variations or 2,800 companion cases. All 400 patient controls retained. De-identification 252/252, zero false positives. |

The private `R/resume/ages-v23.patch` against 98cdfd7d has SHA-256
`fe8135be9f373084dc993b3833fdeecb3aa4d20f78f28af6eccfa0fdfa30a622`.
It matches the 21-file diff in R/resume/ages and passed a dry run forward on the lead and backward on that copy.
The replays are in `grade-v23.log`, `full-v23.log`, `gap-v23.log`, `compare-21-23.log` and
`output-diffs-v21-v23.jsonl`. Only use the private inputs for local comparisons.

Before resuming on this Mac, run `python3 -B "$R/resume/verify-recovery.py"` with R set to the directory
above. It reads the 92 backup files, compares both 76-file previews to their ZIPs and checks the patch against
the saved copy, including untracked files. It writes nothing. Preserve any difference before proceeding.

## Second review, 2 January. Do not apply v23

The reader's verdict was **Block T-K1.1 v23**. The patch is still private. The five files with
changed assertions match the earlier table. The reader generated new examples and left the blind set
unopened. The app and local server agreed on all 24 focused probes, including the failures.
The full check of v23 passed all 5,141 tests with no skips, type or lint errors. Its run is in
`R/resume/check-v23.log`. Passing that suite did not catch the following faults.

| Row | Reproduction and effect | Start here in the private copy |
|---|---|---|
| S-1021, S-1005 | A record label with parentheses or punctuation ends the previous line. The next line looks like a time, age and sex. Seven label variations gave 84 newly unsafe results. The typed preview kept both groups. The saved typed case kept the second and filled age 72 in the calculator. Notes, Siri and the raw first-detail helper kept both. A room prefix after a label caused six more exposures. | `expo/utils/deidentify.ts:338,1521–1528` and its generated twin. The check of a line prefix loses the label above it. |
| S-1024 | Two spaces or a tab before the unit left a relative's exact age of 97 in the raw first-detail helper on 12 examples. The lead masked it in that helper. | `expo/content/acgme/board.ts:208` and `expo/content/firstDetail.ts:50–51`. The spacing changes after masking. |
| S-1023, S-1025, S-816 | A nurse's weight reached a tool. A stepbrother's 34 kg reached pediatric preparation and the local maximum calculator. The brother control stayed blank. Wrong weights on staff examples went from 0 to 24 on initial notes, board and voice, and 0 to 36 on later entries. | `expo/content/acgme/parsePlan.ts:53,1138–1156,1335`. The patient can have an age and no weight. |
| S-1022, S-996 | 95 days gave zero months on the board and in pediatric preparation. Wrong ages on day abbreviations rose from 0 to 25 of 28 paths. A medication duration of 11 years alone supplied a child's band to Siri and the raw first-detail helper. | `expo/content/acgme/board.ts:175`, `parsePlan.ts:860–868` and `compactAge.ts:13–15` in the same directory. |

Across 3,401 synthetic paths in this review, the reader counted 369 → 146 wrong filled ages,
714 → 521 wrong filled weights and 508 → 165 wrong bands. Blanks went from 546 → 43, 58 → 7 and
665 → 8 respectively. Unclear ownership called for a blank. Even where totals fell, 102 paths newly
exposed text. These counts overlap across fields and paths. The reader's generator and proof are in
`scratch/ultracode/nx.noindex/rev/k1reader.PtFg06/`, especially `report.txt`, `verified.txt` and the two
`checked-*.jsonl` files. Use these locally. There was no transmission of a case.

**Start at S-1021** in a separate repair of the split-label rule. Establish the failing case and the
ordinary schedule control on the lead before reusing any private code. A label above the group must
win, with no identifier fragment kept and no age put into any field. Recheck ages over 89, staff and
sibling weights, days and durations, then the earlier examples. Keep the review limit in the craft
program. The second rejection blocks this patch (`ops/prompts/ULTRACODE-PROGRAM.md` section 4.5).
S-1038 puts the split-label replay first in the ledger summary. S-460 stays with names, after ages.

### The same case from entry through restore

Run `node ops/audits/craft-k1/kit/case-replay.cjs` from the root. An optional last argument points to
another checkout with its own installed packages. The script never reads a real case or sends a request.

| Check | Unchanged lead app | Private v23 |
|---|---:|---:|
| S-1020, failures in 168 checks | 7 | 7 |
| Second reader's examples, failures in 63 checks | 10 | 38 |
| Capture with a local substitute for the service, failures in 66 checks | 20 | 36 |
| Total failures in 297 checks | 37 | 81 |

S-1020. In each of three versions of one synthetic case, the age and weight survived capture, serialization,
a personal checklist edit and a plans backup and restore through four entry routes. The ambiguous word in
the third version was still in all four backup strings, both prepared plan messages and the raw first-detail
helper result. No message was generated on the two routes without a written plan. Check the word
on the resident's screen, the one-tap choice and retention after reopening when S-963 is built (D-155).
This script checks the data in memory. It cannot verify the phone screen, device storage or the keyboard.

The initial draft of the audit counted the default band behind an unanswered question as a reading on
four examples. The saved case had a question, no measured age and no tool age. The audit now follows
`numbers/score.ts` and separately checks for empty tool inputs while an age is owed. Both runs exit 1.
The first 230 checks returned 17 and 45 failures. See `R/resume/end/case2-lead.log` and `case2-v23.log`.
The current replay adds a schedule check and the 66 Capture checks. The full failure lists are in
`R/resume/end/case4-lead.log` and `case4-v23.log`. The audit is separate from the standard app suite.

### Which text Capture prepares (S-1026, S-1027)

The early raw probe passed the original line straight to `firstDetailBuildText`. It could not prove
what Capture would prepare. For a single new case, `expo/features/capture/CaptureSheet.tsx:501,564–575,604`
uses the cleaned note directly for a note. For eligible short details it runs the helper on the cleaned
line. An unforced 41-character example defaults to a note. The shorter one defaults to a detail.

The separate Capture checks call `readCapture` and mirror that selection after review. The test passes
the result to `runCaseBuild` with an in-memory substitute for the network call. It examines only the
prepared text. No consent or sign-in is assumed on a device. No service is started by the audit.

| Prepared text that still contains the test token | Lead | v23 |
|---|---:|---:|
| S-1020, ambiguous word in two notes | 6 of 6 | 6 of 6 |
| S-1021, split record label | 3 of 12 | 9 of 12 |
| S-1024, older age with a tab or two spaces | 2 of 6 | 6 of 6 |
| Total | 11 of 24 | 21 of 24 |

Each input ran through automatic selection, Read as → Few words and Read as → Note. Paste fills the
field without selecting a mode (`CaptureSheet.tsx:391–399,889–900`). The lead failed the plain record
label, v23 the parenthesized, dotted and room forms. On the lead only Read as → Note kept the exact
older age in the two request bodies. Automatic selection and Few words masked the age in the body.
The corrected logs for S-1030 are `R/resume/end/case5-lead.log` and `case5-v23.log`.
Nine of 18 local preview checks on the lead and 15 of 18 on v23 also failed. The six ambiguous-word
previews need a separate on-device choice test. Counts overlap across paths and fields.

The early audit missed fused numbers, numbers touching a sex letter, years touching their unit, and
a lone fragment after an escaped newline in a JSON string. See `R/resume/end/matching-red.log`.
The revised checks decode stored fields, ignore generated case IDs, catch all four examples and check
that the unlabelled schedule keeps its procedure and age band without the room or start time.

### Timing and lead checks

- S-903, S-986. Running `numbers/hang.ts` in sequence on the lead and v23, `readCapture` took
  426 → 836 ms for the 10,000-character note, 2,459 → 2,517 ms for repeated “no spinal” and
  456 → 459 ms for 2,000 spaces. The limit is under 100 ms. These are single runs, not averages.
  See `R/resume/hang-lead.tsv` and `hang-v23.tsv`. Retest the combined case with the long-paste fixes.
- Both gates tested 578a029f. The original 51 simulator captures tested 9dbbf855, before S-1013.
  The app has stayed at the 578a029f code. It passed 5,057 tests again at 5077dd98 in `R/resume/end/lead-check.log`. On clean 91e5eff6
  all 28 TestFlight and eight ledger tests passed, as did the local TestFlight preflight (105 files)
  and de-identification (252/252, no false positives). The first wrapper stopped at
  `zsh:1: read-only variable: status` after those checks. The separate retry returned the expected
  `Clinical release blocked: 665 entries lack current authorized approval and matching acceptance fixtures.`
  See `R/resume/end/`. No clinical wording changed.

## Current simulator comparison and handoff, 2 January (S-1029, S-1031 to S-1038)

On this Mac set F to `$R/resume/screens-5077dd98`. Open `$F/preview/index.html`. For the offline copy,
extract `$F/Gas-Build-A-Preview.zip` first. Its SHA-256 is
`fc1363480d05b35710c0af1e654eb8fbdf5fb6649f1a2cb294b78366253ba0d2`. The archive contains only
the viewer and its media. Use synthetic cases. Keep the recovery files on this Mac.

### Which version ran

- The first 51 native pictures at 9dbbf855 are still in R/verified. Both engine checks ran at 578a029f.
  F/rev records 5077dd98 for the new native matrix. The Expo tree is `aab13ac32b29aa6d66cf9f65af8a1f0b3f8f5a44`
  at 578a029f, 5077dd98 and 51ace723. Confirm with `git rev-parse 578a029f:expo 5077dd98:expo 51ace723:expo`.
  GitHub Verify app passed at 5077dd98 (53258231022), 4a4c7d84 (53258836400), 3b434e32
  (53259778091) and 51ace723 (53260294357).
- The signed simulator Debug build took 152 seconds with the iOS 27.2 SDK (F/native.log and F/duration).
  The new 51 captures are in F/verified. On iOS 26.2, 21 routes each ran on the iPhone 17 Pro in light
  mode at default size and the SE in dark mode at the largest size. Seven Pro and two SE captures
  show additional states. Only the mock ran. No live site, paid service or owner device was used.
- F/compare-frames.cjs compared the two **K1** sets. All 51 dimensions matched. Below the status strips
  (54 pt on Pro, 20 pt on SE), 29 were pixel-identical. F/comparison.json records every difference.
  The remaining 22 include date, seed, scroll and rendering differences. A pixel difference alone
  does not establish a regression.
- For **C0b**, use `scratch/ultracode/c0b/native/baseline/INDEX.md` (7c557530). The reviewer read all
  51 new frames and all 42 matching originals. All 42 route pairs showed app content. The other nine
  have no same-name comparison. No blank page, error screen or sheet stuck across routes was seen.
  Both C0b devices already offered “Case done · log it” in Prep. On the SE the first Crisis scenario,
  initial action on both crisis pages and first drug dose were already out of view. Keep S-192, S-1007
  and S-153. The interrupted import retry has an automated failure test (`expo/tests/import-on-acgme.test.ts:501`).
  The capture shows the entry screen only. The retry still needs a phone check.

### Follow-up on 51ace723

Files below are in F/extra/verified. Use the unlocked frames. On cold restart `se_wrap-initial.png` and
the first SE footer attempts show a biometric prompt. Simulated enrollment and a match restored access.

| Row | Evidence and result |
|---|---|
| S-1031 | F/footer.log and F/measure-footer.cjs measure visible lettering on the SE, in points at 2×. On Case and OR the two C0b lines (41.5 and 51 pt of ink) became one at 19.5 pt. Log went from 50 to 19 pt. All three complete labels fit the 1.35× docked cap (`expo/components/ui/Button.tsx:24–29,232`). F/extra/control-se.out reports 335 × 52 pt buttons. The three `se_*-unlocked.png` and `se_*-button-open.png` pairs show Case and OR opening Ready to log and Log opening entry. Nothing was saved. |
| S-1032 | `pro_today-ready.png` shows the initial overlap. A center tap opened Library. After one upward swipe the lower edge cleared the bar and a tap near that edge opened Library and its keyboard (`pro_search-open.png`, `pro_today-after-scroll.png`, `pro_search-edge-open.png`). Check the initial overlap in C4. |
| S-1033 | `pro_setup-scroll.png` and `se_setup-7.png` show all four labels together after one and seven swipes respectively. Watch for is a label in the section key (`expo/features/CaseChecklist.tsx:141–178`). |
| S-1034 | One upward swipe revealed the last word of Wrap up. See `se_wrap-restored.png` and `se_wrap-after-scroll.png`. |
| S-1035 | The shorter example is deliberate at large sizes (`expo/features/capture/CaptureSheet.tsx:317,818`). See `se_capture-*.png` with and without the keyboard. Two swipes after synthetic entry exposed both actions. |
| S-1036, S-1037 | The distinct warning lines in R/metro.log and F/metro.log match. Eleven circular imports remain. The two deep imports are in `expo/services/crashGate.native.ts:5` and `expo/features/deadTouch.ios.ts:1`. `expo/features/KeyboardDone.tsx:24` uses InputAccessoryView. Check initialization in K1.6 and compatibility in C13.1. |

F/verified includes two collapsed views of Preferences. In the viewer, `pro_preferences.png` comes from
`F/extra/verified/pro_about-open.png` at 51ace723, showing the expanded About section. The other 50 are
unchanged from the new matrix. The six C2/C3 comparisons and 12 C3 clips are historical. F/preview-final.log
records 49 choices at each of 1,420, 390 and 320 px offline. All 147 views, 63 images, 12 clips and controls
passed. F/pack.log and F/preview-check.log cover the 76 files. The two temporary simulators and their
generated build folders were removed after the tests. Both local servers stopped.

S-1038. The replay covers the split-label failure, so S-1021 is the first active row. S-460 stays open
with names. T-K1.1 remains blocked after two reviews. Stop at the review boundary after compaction (craft
section 4.7). Leave the lead, main and the interrupted worktrees separate. No Build A tag, update or submission.
