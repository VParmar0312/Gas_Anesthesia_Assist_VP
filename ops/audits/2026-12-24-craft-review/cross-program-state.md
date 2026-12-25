# Cross-check: where the UltraCode program stands (24 Dec 2026)

Read-only report for the planner of the remaining sessions. Nothing in the repository was changed.
Paths are relative to `/Users/viren/Developer/Gas-TestFlight` unless absolute.

Where this file is: plan mode allowed one writable file, so the full report is here and not under
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/`. Two side effects of my own, both outside the repository:
an empty folder `scratchpad/reports/` and the saved output `scratchpad/finish_line.txt`.

## One-screen summary

- **The program's build sessions 1 to 8 are done on simulators.** Program session 9 (launch prep, U9.1 to U9.4) is not
  started. The "sessions 9 and 10" in `ops/RUNLOG.md:24` are two extra fix sittings, not the program's session 9.
- **Everything since 22 Dec sits on one branch**, `claude/ultracode-s6` (203 commits since 750681c9). `origin/main`
  equals HEAD (9226b725). Local `main` is 66 commits behind (eee651e9).
- **The finish line is moving away.** Open 2.0 rows: 89 at the plan (program line 14), 138 after session 1
  (`ops/release/FINISH-LINE-MAP.md:187`), 286 now (`scripts/finish_line.py --list`). Ledger 764 / 1,028 then
  (program line 47), 1,329 / 1,783 now (`ops/LEDGER.md:12-36`, summed).
- **No design unit has landed since session 4 (21 Dec).** Sessions 5 to "10" went to typed-text reading, storage,
  filing and bug hunts. 89 open rows are about design, layout, large text or copy; most date from 18 to 22 Dec critics.
- **No TestFlight build since 543a38f (11 Dec).** Builds A, 1 and 2 and both phone sittings are not recorded as done.
  478 commits since the program began (257700f) have been seen on simulators only.
- **Not built:** U6.1 (library pages), U6.2 (small batch), U7.5 (recap), U7.6 (quick actions), U7.7 (rating prompt),
  U7.8 (field map), K-20 (handoff card), keep-awake, widgets and Live Activity.
- **The working tree is not clean:** `expo-updates` and an `updates` block are added but not committed, and no decision
  records them. `scripts/testflight.py` refuses a dirty tree (program line 92).
- **Gate now:** 13 of 13 at f718a0eb; 4,143 tests; e2e 208; journeys 19; flow-audit 44 of 44 (`ops/HANDOFF.md:653`).

## 1. Sessions and units: done, part-done, not started

### 1.1 Program sessions against what ran

| Program session | Ran | State | Evidence |
|---|---|---|---|
| 1 Preflight, foundation I | 18 Dec, branch `claude/ultracode-s1` | Step 0 done. U1.1 to U1.5 and U1.7 applied. U1.6 and U1.8 not applied in that session | `ops/RUNLOG.md:161-176` |
| 2 Foundation II, flagship screens, pause | 18 to 19 Dec, four sittings, same branch | U1.8, U1.6c, U2.1 to U2.8 applied. `NATIVE_SHELL` and `NATIVE_SHEET` are true | `ops/RUNLOG.md:127-159`; `expo/content/shell.ts:9,18` |
| 3 Core flow I | 19 to 21 Dec, three sittings, `claude/ultracode-s3` | U3.1 to U3.8 applied. S-084 (U3.8) and K-23a (U3.6) still in progress | `ops/RUNLOG.md:114-125` |
| 4 Core flow II, reference I | 21 to 22 Dec, two sittings, `claude/ultracode-s4` | U4.1 to U4.8 applied. S-089 (U4.5) and S-090 (U4.6) still in progress | `ops/RUNLOG.md:104-112` |
| 5 Proof 1 | 22 Dec, two sittings, `claude/ultracode-s5` | U5.1 to U5.8 on the simulator. Two bug hunts: 62 and 55 confirmed findings. S-013, S-014, S-093 still in progress | `ops/RUNLOG.md:77-100` |
| 6a, 6b, 7a, 7b | 22 to 24 Dec, one sitting (D-122), `claude/ultracode-s6` | All units of the D-118 table done: S-237 to S-246, S-343 to S-361. U6.3, U6.4, U6.6, U7.1 (switch off), U7.2, U7.3, U7.4 done. Overflow U6.5 and U6.7 done | `ops/RUNLOG.md:40-69`; ledger rows S-095 to S-099, K-21, K-29a, F-09, K-24 |
| 8 Proof 2, trust, release | same sitting | U8.1 done on the simulator (3 kill tests, 7 smoke flows by hand, update from the TestFlight build, 58 of 58 cases). U8.2 and U8.3 done | `ops/RUNLOG.md:42-44`; `ops/HANDOFF.md:57-60` |
| "9 and 10" in the run log | 24 Dec, same branch | Fix sittings: 84 rows closed, 94 added. Then the iPhone Duo pass (S-247) and S-807, S-808, S-818 | `ops/RUNLOG.md:9-38` |
| 9 Launch prep (program) | not run | U9.1 screenshots, U9.2 listing, U9.3 icon, U9.4 map: not started. Drafts from run 144 exist (L-17a, the privacy label draft) | ledger rows L-17a, L-13, K-38 to K-40 |

### 1.2 Units not built or left in part

| Unit | Row | State |
|---|---|---|
| U6.1 Library pages (DeepDive, EvidenceBadge, block pages lead with the image, glance chips) | M-12, S-008 | Not built. M-12 in progress on the glance row only. Moved to Overflow by D-118 |
| U6.2 Small batch (field types, dead ends, block chooser, emergency contact) | S-094 | todo |
| U7.3 part: plans update attending profiles | F-09a | Built, measured, left out: 2 wrong in 30 against a bar of 1 in 20. Blocked on GAS2-S7-6 |
| U7.5 Recap | K-29 | Memo only (`ops/design/RECAP.md`). Never approved |
| U7.6 Quick actions | S-100 | todo; needs `expo-quick-actions` |
| U7.7 Rating prompt | S-101 | todo; needs `expo-store-review` |
| U7.8 Field map from a resident's notes | D-31 | No notes arrived |
| Handoff card | K-20 | todo (overflow) |
| Keep-awake on in-room and crisis pages (U4.2) | S-086 | Not built: no import of `expo-keep-awake` under `expo/app`, `features`, `components` or `services` (rg, 24 Dec) |
| Widget and Live Activity (optional track) | P-06, K-01, K-03 | Memo only: "no-go for 2.0, recommend 2.1" (`ops/design/WIDGETS.md`, ledger P-06) |
| S-099 reminder | S-099 | Done on the simulator (fired 17:00:00, 23 Dec); no real notification on a phone seen |
| U5.3 smoke flows | S-014 | YAML written, never run: Maestro is not installed. Walked by hand |

### 1.3 Branch, numbering and checkout facts

- Branches that exist: `claude/ultracode-s1`, `-s3`, `-s4`, `-s5`, `-s6`. There is no `-s2`, `-s7`, `-s8` or `-s9`.
  Scratch folders run `s1` to `s11`, plus `s247` and `s9r`. A "session number" is now a sitting number.
- `git rev-parse`: `main` eee651e9; `origin/main`, `origin/claude/ultracode-s6` and HEAD 9226b725.
- `git worktree list` prints 28 lines; 27 are left-over `wt/s4-*`, `wt/s5-*`, `wt/s6-*`. The program wants one (§4.8).
- A stash exists: "On main: local app.json before TestFlight" (4 lines of `expo/app.json`).
- Uncommitted: `expo/package.json` adds `expo-updates ~58.0.25`; `expo/app.json` adds `runtimeVersion`, an `updates`
  URL, two Android permissions and a doubled `blockedPermissions` list; the lockfile follows. Who made it is not
  verified. The only record of over-the-air updates is an idea, K-30: "A memo first; nothing changes until you decide"
  (`ops/OWNER-REVIEW.md:922`).
- `ops/LEDGER.md:7` still says "Last updated: 2026-12-24, `codex/gas-v2-134`"; the branch name is stale.
- `ops/release/FINISH-LINE-MAP.md` was last made on 18 Dec for 139 rows. It does not place 147 of today's 286.

## 2. The 286 open 2.0 rows by theme

Source: `python3 scripts/finish_line.py --list` (exit 0): 2.0 286, 2.x 31, 3.0-1 34, 3.0-2 31, 3.0-3 29, 3.0-4 20,
later 8, cut 14, total 453. Status of the 286: todo 178, in progress 91, blocked 17. Severity named in the notes:
4 on 9 rows, 3 on 27, 2 on 46, 1 on 60, none on 144. The grouping is mine, by title and notes; a row sits in one group.

| Theme | Rows | What is in it |
|---|---|---|
| A. Typed-text reading, names, privacy | 59 | Whose weight and age (S-751 to S-760, S-809 to S-820), names kept or cut (S-426, S-427, S-460, S-613, S-665, S-709, S-769 to S-785), boards and imports (S-432, S-639, S-695, S-745) |
| B. Filing on ACGME | 25 | S-058, S-505, S-511, S-512, S-519, S-520, S-524, S-576, S-579, S-604, S-610, S-645, S-646, S-657, S-658, S-699, S-762 to S-765, D-02a, D-22b, D-31, W-11, V-D52i |
| C. Storage, backup, records | 33 | S-439, S-459, S-466, S-482, S-501, S-504 to S-510, S-525, S-551, S-554, S-563, S-564, S-577, S-643, S-666, S-687, S-743 to S-749, S-766, S-791, S-797, S-811, S-105, L-23, L-24 |
| D. Large text and layout | 38 | Listed in 2.1 |
| E. Design polish, UI, UX, copy, components | 51 | Listed in 2.2 |
| F. Performance and test tooling | 17 | S-543, S-710, S-786, S-814, S-443, S-255, S-115, S-144, S-157, S-093, S-104, S-014, P-04, L-01, L-02, L-04, L-06 |
| G. Owner, phone, resident or attending only | 41 | Listed in section 4 |
| H. Release papers and build | 13 | C-19, C-20, L-07a, L-07b, L-11, L-13, L-17a, K-38, K-39, K-40, S-549, S-550, P-07 |
| I. AI measurement, "in testing" under D-60 | 9 | E-06q, E-08, E-23a, E-31, P-09d, L-15, C-22, K-23, F-09a |

**The nine severity 4 rows:** S-676, S-742, S-760, S-771, S-775, S-791, S-817, S-819, S-820. Seven are in theme A.
**Severity 3, 27 rows:** S-460, S-461, S-482, S-519, S-524, S-549, S-550, S-613, S-657, S-743, S-751 to S-753, S-762,
S-769, S-770, S-776 to S-778, S-780 to S-782, S-795, S-796, S-798, S-816, and S-093 (the bug-bash row).

### 2.1 Theme D, large text and layout (38 rows)

| Row | Status | One line |
|---|---|---|
| S-013 | in progress | Largest text and device layout pass; emulated half measured, phone half open |
| B-09 | in progress | Dynamic Type to the largest size on every screen |
| Y-02a | in progress | AX5 pass on a device; 12 screens measured |
| Z-02d | in progress | An action above the fold at the largest text on five screens |
| B-11 | in progress | One-handed reach and 48-point targets |
| S-107 | todo | Lock cover at the largest text draws under the status bar and stacks three full-width bars |
| S-109 | todo | Pediatric preparation: a 5-line callout and the primary sit above the fields it needs |
| S-112 | todo | Tile and Grid run under the next heading at the largest text |
| S-122 | todo | Bar title shows early when a large title wraps to 4 lines |
| S-131 | todo | One long title word wider than the SE at the largest text ("Component / s") |
| S-143 | todo | v1 Labs tier labels break inside a word at 375 pt ("NORMA / L") |
| S-146 | todo | Header Crisis is a tinted chip inside the iOS 26 glass capsule: a box in a box; other small items |
| S-154 | todo | Setup page's enforced budget holds by 4 px |
| S-166 | todo | SE light Today: native tab bar labels low and cut in the first shot after launch |
| S-724 | todo | Native tab bar labels cut ("Libr...") after the developer seed page |
| S-201 | todo | Tab bar labels overflow at the largest text on every screen (web export) |
| S-182 | in progress | Weekly review: bars draw over the subtitle at the largest text |
| S-184 | todo | Start a case at the largest text: title scrolls under the bar; Paste loses its word |
| S-801 | todo | Start a case at accessibility sizes: the offer is not wholly in view |
| S-192 | blocked | Crisis list at the largest text: subtitle fills the first screen (GAS2-S4-4) |
| S-199 | blocked | Crisis title splits mid-word at the largest text (GAS2-S4-4) |
| S-464 | todo | `crisis-large-text-check.js` fails its first-screen check |
| S-732 | in progress | Same check: first protocol row at y 2170, fold 604 |
| S-424 | in progress | Crisis step headings break words because icons and indents take the width |
| S-798 | todo | Crisis pages above default text: amounts parted from units ("20 / mg") |
| S-799 | todo | Crisis footer leaves 115 px of steps on a 320 x 568 phone at the largest text |
| S-800 | todo | Crisis pages at the largest text: words narrower than the column still break |
| S-375 | todo | Long drug names break inside a syllable with no hyphen at the largest text |
| S-449 | todo | v1 pages at the largest text split words ("RECOGNIZ / E:") |
| S-794 | todo | v1 airway page at the largest text: text past its card, tabs over each other |
| S-795 | todo | Set-up pages at the largest text scroll sideways (457 pages) |
| S-796 | todo | In-depth drug pages part an amount from its unit though both fit |
| S-423 | todo | Calculators at the largest text open on screens of caution before the first input (GAS2-S9-17) |
| S-742 | todo | A calculator option set taller than 40% of the window hides under the results tray |
| S-197 | todo | Three Airway tool titles nearly collide in the Tools list |
| S-611 | todo | Fields low in Gas's own sheets stay behind the keyboard on iOS |
| S-617 | todo | A drag that starts on a long text box does not scroll the page |
| S-726 | todo | A refused Delete pushes the Log list down 163 px |

### 2.2 Theme E, design polish, UI, UX, copy, components (51 rows)

| Row | Status | One line |
|---|---|---|
| S-002 | in progress | Flowline foundation; closes when one primary per screen is measured and seen on an iPhone |
| B-15 | in progress | Component library |
| S-004 | in progress | Case page on a view-model; phone check open |
| S-118 | todo | Case page fold: 12 controls against 7 |
| S-119 | todo | A filled teal primary on OR, a header gap, clipping at AX5 |
| S-126 | todo | Case page: counts not numerals, teal rails as decoration, a box in a box |
| S-127 | todo | Case page: dead `confirmDelete`, typing lost during Undo, notices that vanish |
| S-570 | in progress | "What Dr A prefers" sits three screens down the case page (GAS2-S7-6) |
| S-005 | in progress | Ask-to-finish log sheet; VoiceOver and haptics on a phone open |
| S-006 | in progress | Today; phone look open |
| S-134 | in progress | Today: a card in a card, fill plus border, Repeat last looks like the capture bar |
| S-447 | todo | A new phone says "Your cases are locked" before there is a case |
| S-007 | in progress | Log tab |
| S-767 | todo | The To finish row does not offer the site or attending the case page had |
| S-440 | todo | A student is offered "Finish the log" with nothing to finish |
| K-23a | in progress | Wrap-up for any day (U3.6; GAS2-S3-5) |
| S-084 | in progress | Dates, load states and the weekly review |
| S-137 | todo | OR says "Tomorrow" where the case page says "Sat 19 Dec" |
| S-202 | todo | Typed date fields still ask for YYYY-MM-DD (rotations, residency start, Change details) |
| S-089 | in progress | Crisis list and protocol pages (waits on GAS2-S4-4) |
| S-090 | in progress | Calculators: live result, result in view, Done key |
| S-194 | blocked | Calculator results show six significant digits (GAS2-S4-2) |
| S-205 | in progress | Tool pickers over six options are long stacks of bordered chips; draw a grouped list |
| S-233 | todo | Put the U4.4 and U4.6 close-test numbers into flow-audit |
| S-431 | todo | Off iOS the spoken Apfel result is the factor count, not the risk |
| S-094 | todo | U6.2 small batch: field types, dead ends, block chooser, emergency contact |
| S-123 | todo | Dose hero rules for written ceilings and counted units |
| S-149 | in progress | Source lines: "+1" and repeated book names |
| S-676 | todo | Tool source lines still end in "+N" (severity 4: saved notes are matched on those words) |
| S-153 | in progress | Drug page follow-ons: Contraindications row, full-bleed hairlines, chip gaps |
| S-130 | todo | One caution glyph across the two icon sets |
| S-135 | in progress | Two day formatters, label caps on badges, the copies chooser targets |
| S-141 | in progress | Colour uses U2.3c did not touch (v1 airway abnormal answers no longer stand out) |
| S-079 | in progress | Safety net: error boundaries and the held splash |
| S-116 | in progress | Safety net leftovers: recovery that leads to itself; "open another tab" with no tabs |
| S-132 | in progress | Global pushes while the capture sheet is up |
| S-161 | todo | A link to /capture while the sheet is up; a notification during a save |
| S-802 | todo | On the web a refused copy is said to be done |
| Y-11 | in progress | Native feel: tab bar, sheets, swipe; phone look open |
| Y-11a | todo | Native tab bar (Liquid Glass); glove mode and OR tint need a phone |
| Y-11b | in progress | Bottom sheet for create and edit; keyboard, VoiceOver and dismissal on an iPhone open |
| M-12 | in progress | Key points per setup section (U6.1) |
| W-14 | in progress | Readability: bullets of two lines or less |
| Y-05b | in progress | 1,841 checklist items over three lines, reworded one sourced setup per commit |
| W-08 | in progress | Dictation into the case (native speech is 3.0, D-82) |
| C-28 | in progress | How the AI appears: no model names, a consistent "Suggested" |
| S-100 | todo | Quick actions (U7.6) |
| S-101 | todo | Rating prompt (U7.7) |
| K-29 | in progress | Recap (U7.5), memo only |
| K-20 | todo | PACU handoff card |
| P-06 | in progress | Widgets and Live Activity, memo only |

Rows in other themes that are also copy or UX: S-105 (the exported summary does not say why cases are not counted),
S-604 (matching and Progress words), S-549 (AI consent card words, GAS2-S8-1), S-551 and S-501 (no Erase without an
account), S-173 (first-run sheet shows under the app lock), S-425 (a resident's note drawn with false bold doses),
S-142 (v1 airway summary says LOW RISK beside a high STOP-BANG; a clinical question).

### 2.3 What the pictures show (first-hand, 15 PNGs)

Native simulator, 22 Dec, under `scratch/ultracode/s5/native/end/`:
- `pro_light_default_today.png`: nine separate bordered blocks in one column; the Crisis chip alone on its row; a
  full-width "Preferences, backups & about" button runs under the glass tab bar.
- `se_dark_largest_today.png`: the capture bar takes about 40% of the screen; the hero card starts under the tab bar.
- `pro_dark_default_case-case-demo-lap-chole.png`: teal rails on checklist items and a centred teal "Edit list"
  inside a card (S-126); the header Crisis chip inside the glass capsule (S-146).
- `pro_light_default_or.png`: the OR tab repeats the case page; "Case done · log it" is outlined, as rule 1 asks.
- `se_light_default_library.png`: the glass tab bar lets the next heading show through; a blue "Refreshing..."
  developer banner sits over the header (a dev-build artefact, not the app).
- `pro_dark_default_library-drug-1.png`: dose numerals read well; two source lines on one card (S-149).
- `se_dark_default_or-crisis-mh.png`: OR-dim palette; the tab bar covers step 2.
- `pro_light_default_plan.png`: the only illustration in the app; a large empty gap under the one planned case.
- `se_light_default_capture.png`: native sheet; the keyboard covers the When chips.
- `pro_dark_largest_tool-apfel.png`: the caution fills the whole first screen (S-423).
- `pro_light_default_log.png`: Cases and Progress, one filled primary.
Web export of HEAD, `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/`: `today__promax__dark.png` and
`log__se__light.png` (the amber filing pill of 22 Dec is now neutral; `report.json` totals 144 shots, 0 overflow, 0 cut,
0 broken words).
Not usable: `scratch/ultracode/s6/shots/native/s7/progress.png` and `prefs.png` both show only the Touch ID prompt.
I found no native picture of Progress or Preferences; not verified beyond that folder.

## 3. Decisions that constrain design and features

| ID | One line |
|---|---|
| D-03 | Free; no paywall, trial limit or case cap |
| D-05 | No regression of App Store 1.4.1; no directive output on time-critical screens |
| D-07 | No patient identifier; de-identify on the phone before anything is kept or sent |
| D-10, D-40 | Images openly licensed or original; POCUS Atlas (CC BY-NC) only while Gas is free |
| D-12 | Nothing in v1.0.0 withheld or gated; v1 content verbatim; changes only as sourced Corrections |
| D-13, D-72 | Filing in the in-app ACGME tab; `filed` only after read-back; one tap may submit several reviewed cases |
| D-14 | Calculators show every formula |
| D-20, D-57 | TestFlight is a good-faith copy of the release; nothing held back except for a true technical blocker |
| D-35, D-52 | No "needs review" text in the app; adopted view with an in-app citation |
| D-39, D-82 | Siri free text and dictation are 3.0-1; in 2.0 plans come in by paste or typing only |
| D-48 | Two uses served equally (resident's tool, learning); less prose; Capnolog is the reference to beat |
| D-49 | File now after a log, and a weekly reminder to File all ready |
| D-51 | No model or vendor names on everyday screens; AI items say "Suggested" |
| D-55, D-56 | The middle tab goes to the resident's case and keeps the name "OR" |
| D-59 | The 2.0 finish line; other rows wait for 2.x or 3.0 |
| D-60 | FR3 use counters stay on the phone; FR4 purple is Suggested only, red is crisis only, categories by icon; FR5 no live model evaluation; FR6 each native dependency asked before it is added |
| D-61, D-77 | Surface budgets count the tab bar and are never raised; ENFORCED only grows |
| D-62, D-63 | Calendar parts needing no module are in 2.0; background refresh module is 3.0-1 |
| D-64, D-65, D-84 | Icon concept A (breathing bag); 2.0 carries the new icon; a chooser is 2.x |
| D-73 | The live ACGME check waits until the V2 build is complete |
| D-74 | One Crisis chip on Today and OR; no header Crisis there |
| D-75 | Case-page tools stay directly reachable; the SE overage is accepted |
| D-76 | The one-technique shortcut stays in the log flow |
| D-78 | "First content directly under the title block" |
| D-79 | Calendar attending names only as suggestions for attendings already logged |
| D-80 | Feedback header item on the TestFlight profile |
| D-81 | Quick suggestions in 2.x; Thorough and Deep in 3.0-1 |
| D-83 | Own checklists ship complete in 2.0; attending suggestions in 2.x |
| D-86 | Every dose keeps one quiet source line; no dose, maximum or caution behind a tap on drug pages |
| D-88, D-119 | Progress counts only cases that could be filed; a case is done only when completely logged on ACGME |
| D-90, D-91 | Setup glance shows a position only when there is one; Quick lines at most three lines with More |
| D-92 | Store and legal matters are not owner questions; they go to `ops/CONSIDERATIONS.md` |
| D-93 | Attending rulings wait for the Final attending review |
| D-95 | Program scope widened to its named units; ideas beyond it go to `ops/v3/PLAN-INBOX/` |
| D-96 | A simulator result is never recorded as a phone check |
| D-97 | Native modules: `expo-symbols` only; every other module waits for the owner |
| D-98 | One pause after the foundation (taken) |
| D-99 | Design brief: Flowline, native; `ops/v3/fable/04-DESIGN-SYSTEM.md` is the specification |
| D-103 | Native tab bar reopened; large titles stay cut |
| D-104, D-105 | Dark splash; dev menu hidden in the development variant |
| D-106 | Mock ACGME site, development only |
| D-108 | Shared patient values: opt-in, memory only, never on a crisis page |
| D-109 | Dose for the case weight behind a switch, off until the attending's review |
| D-117 | A major change joins the roadmap only after the owner approves it |
| D-118, D-120, D-121 | The eight larger changes and their follow-ons (all built) |

**Feature freeze.** It is a program line, not a D-number: "Session 7: features, then freeze. No feature unit starts
after this session" (`ops/prompts/ULTRACODE-PROGRAM.md:613`), approved through D-100.

**Optional units and modules.** The owner gave no answers at the pause, so each written default holds (D-113), and
the ranked list still asks for them (`ops/OWNER-REVIEW.md:42`, rank 15):

| Item | Default in force | Built |
|---|---|---|
| `expo-keep-awake` on in-room and crisis pages | yes (`ops/OWNER-REVIEW.md:409`) | no |
| `expo-store-review`, rating prompt | no | no |
| `expo-quick-actions` | no | no |
| `expo-widgets`, widget and Live Activity | 2.1 | no |
| Recap memo | not built | no |
| CA-year chip sets a 1 July start | yes | not verified |

**Not yet in `ops/DECISIONS.md` (its last row is D-122).** The background notes passed to me report four owner answers
from the planning session of 24 Dec: native modules may be added, widgets and Live Activity included, in new
TestFlight builds; the freeze is lifted for a named short list; quality over date; evolve Flowline within the
recorded decisions. I cannot verify who wrote those notes. If they stand, they change D-97, D-60 FR6 for this plan,
the freeze line and the "2.1" default for widgets, and they must be recorded with the owner's words before a builder
starts. They do not by themselves lift rule 6 (no `react-native-reanimated`): that rule rests on a Metro stub
(`expo/metro.config.js:6-13`) and `tests/metro-reanimated.test.ts`.

## 4. What only the owner, a phone, a resident or an attending can close

**Theme G, 41 rows:** S-023, S-030c, S-103, S-152, S-362, S-367, S-444, S-142, B-14b, B-23, C-06a (two rows), C-32,
C-08, C-21, C-22c, C-24, M-09, M-18, V-D52, V-D52f, V-D52f1, V-D52x, V-D52y, V-D52m, V-D52z, L-03, L-05, L-08, L-12,
L-14, L-25, L-25b, L-27, K-31, P-01, P-02, Y-14, Y-21, R-2027-01, R-2027-02.

| Who | What | Rows or items |
|---|---|---|
| Owner, now | Restrict the textbook Drive folder | S-103, GAS2-HQ-2 (rank 1) |
| Owner, now | A TestFlight build and the ten-minute look; export both backups first | Items 403 to 439; closes S-002, S-004, S-005, S-013, S-089, S-090, S-099, S-444, B-14b, Y-11, Y-11a, Y-11b (rank 2) |
| Owner | Send two letters (ASRA, MHAUS); answers before U9.2 | S-362 |
| Owner | Custom SMTP, then one real-inbox sign-in | GAS2-34, C-32, C-06a |
| Owner | Choose words for the AI consent card | GAS2-S8-1, S-549 |
| Owner | Turn off Supabase's sign-in audit copy | GAS2-S8-2, S-550 |
| Owner | Set up gas-prod and add its Anthropic key | GAS2-PROD-2, L-27, C-21, L-25, L-25b |
| Owner | Redeploy the edge functions (`_shared/deidentify.ts` changed) before the next AI build is used | `ops/HANDOFF.md:29-30` |
| Owner | Icon candidates from `ops/design/icon/PROMPTS.md` | K-38, K-39, K-40 |
| Owner | Design choices that block rows: GAS2-S4-4 (crisis at the largest text), GAS2-S4-2 (digits), GAS2-S9-10, GAS2-S9-17, GAS2-S7-6, GAS2-U16-1 | S-192, S-199, S-089, S-194, S-423, S-570 |
| Owner | Maestro and Simulator.app on this Mac | S-014, GAS2-S3-6 |
| Phone only | VoiceOver, haptic feel, Face ID hardware, a real notification, airplane mode, glove mode bar height, the store migration on real data | L-03, L-05, B-14b, S-444, S-099, Y-11a |
| Consenting resident | One supervised live filing; sign-in hosts; Password AutoFill; how the real list looks | D-31, D-22b, W-11, D-02a, V-D52i, GAS2-S9-15; S-459, S-657, S-762 wait on it |
| Attending | Final attending review: items 388 to 390, 417; GAS2-S2-14, S5-6, S5-12, S9-1, S9-2, S9-4, S9-9, S9-16; the weight map of S-098 | V-D52 rows, M-18, S-152, S-367, L-08 |

**What blocks App Store submission** (program §8 and the map's "Blocks submission" column; the map is stale, so read
this as the least that blocks):
1. gas-prod set up and its sign-in email working (L-27, C-21, C-32, L-25, L-25b).
2. A production-profile build from a clean `main` and a 15-minute sitting on it; no row exists for these.
3. One supervised live filing recorded, or a new decision that changes D-59 (D-31).
4. Policy page published and privacy label entered (C-19, C-28, L-13, L-23); Support URL confirmed (B-23, L-14).
5. Listing final (L-17a) and App Review notes re-read on the day (L-11).
6. Security review closed, with a scan of the built .ipa (C-20); store build trims on a phone (L-07a, L-07b).
7. Account deletion checked on TestFlight (C-08); written zero-retention confirmation filed (C-24).
8. The icon (K-38 to K-40, D-65).
9. Attending rulings and reviewer names, as the map reads D-93 (V-D52 rows, M-18, L-08).
10. No open severity 3 or 4 finding after a phone sitting (program §9 test 10). Today 36 such rows are open and no
    sitting has been held.

## 5. How much a session gets done, and the gate

| Sitting | Commits that day | Units applied | Tests | Ledger |
|---|---|---|---|---|
| Session 1, 18 Dec | 84 (sessions 1 and 2 together) | 6 of 8; U1.6 and U1.8 failed review | 1,688 to 1,735 | 772 / 1,078 |
| Session 2, four sittings, 18 to 19 Dec | 19 on 19 Dec | 10 units; U2.2, U2.6, U2.7 and U1.6 each rebuilt once, U2.3 three times, U2.8 after five review rounds | to 1,913 | 792 / 1,124 |
| Session 3, three sittings, 19 to 21 Dec | 28 on 20 Dec | 8 units plus 3 leftovers | to 2,109 | 811 / 1,152 |
| Session 4, two sittings, 21 to 22 Dec | 90 on 21 Dec | 8 units, 15 side rows, 8 review fixes | to 2,397 | 846 / 1,188 at the pause |
| Session 5, two sittings, 22 Dec | 39 | 8 proof units; 117 bug findings | to 2,693 | not recorded |
| 6a to 8, one sitting, 22 to 24 Dec | 133 on 23 Dec | about 30 units; 174 rows closed, 204 added | to 3,800 | not recorded |
| "9 and 10", 24 Dec | 63 | 11 units; 84 rows closed, 94 added | to 4,131 | not recorded |
| S-807, S-808, S-818, 24 Dec | (in the 63) | 3 rows closed, 3 added | to 4,143 | 1,329 / 1,783 |

- **Design units:** a session of 8 UI units took two to four sittings. About half of the UI units of session 2 needed
  a rebuild after the critic or the reviewer. Plan three units a round and 8 units to a session, as the program does.
- **Fix units:** one long sitting closes 80 to 170 rows and opens more than it closes (174 against 204; 84 against 94).
- **Machine:** six to seven agents at once is what this Mac takes (`ops/HANDOFF.md:66`).

**Gate (13 steps, `scratch/ultracode/s11/gate3/summary.txt`, GREEN 13 of 13 at f718a0eb):** content 1 s, typecheck
30 s, lint 82 s, test 164 s, web export 11 s, iOS export 19 s, e2e 127 s, a11y 36 s, journeys 93 s, flow 114 s,
date text 41 s, budget 50 s, overnight 53 s; about 14 minutes in all. It is run by `zsh scratch/ultracode/logs/gate-s6.sh
<dir>` or in its own worktree by `scratch/ultracode/s10/gate-wt.sh`. Both scripts are in git-ignored scratch.

**Expected numbers** (`ops/HANDOFF.md:653-654`): tests 4,143 of 4,143; e2e 208 of 208; journeys 19 OK; flow-audit
44 of 44 budgeted; surface budget 0 enforced failures, also with `--ax5`; `eval:deid` 0 missed and 0 false positives;
a11y axe 0 and small targets 0 (28 routes, session 4 figure). Fails by design: `crisis-large-text-check.js` until
GAS2-S4-4; `npm run release:check` (D-12). Commands: `cd expo && npm ci && npm run check && npm run test:e2e &&
npx expo export --platform web`, then the root scripts with `NODE_PATH="$PWD/expo/node_modules"` (program §4.5).
Cold start on a Release simulator build: 1.88 s (Pro), 1.21 s (SE) (`ops/HANDOFF.md:111-112`).

## 6. Lessons the next plan must honour

From `ops/HANDOFF.md:32-36, 63-93, 117-127` and the run log:

1. **The web export does not show iOS.** It reports a font scale of 1, breaks lines differently, and lays out
   `flexBasis: "auto"` differently. Judge every design unit on simulator PNGs; relaunch before judging (Fast Refresh
   keeps old styles).
2. **A fix made after a review is new code.** The lead's late edits were where the faults were; four rounds of
   independent reads each found real ones. Have every post-review edit read by someone else before `main` moves.
3. **Read merged units together before the gate.** Two units each passed review and the fault stood between them (S-760).
4. **A green gate is not proof.** Two versions passed 13 of 13 and every test and were still wrong; only readers with
   their own generated inputs found it. Compare old against new on many inputs.
5. **A test that quotes a source line breaks on every honest change.** Assert what is drawn. 116 tests match JSX text;
   a redesign pays this cost in every unit (use `tests/helpers/source.ts` and the §4.4 table).
6. **Run e2e after each landing.** Its stand-in for the phone broke unseen for ten commits.
7. **Never import `react-native-reanimated` as things stand:** Metro stubs it and the screen goes blank. Lifting this
   is its own unit with its own native check.
8. **Use the kit's `ScrollView`, never React Native's,** and `flexBasis: 0` with a percent `minWidth` (a test forbids
   a percent `flexBasis`). A wrapping row of full-width items overlaps on the phone: use a column.
9. **A native switch turns on only in the commit whose simulator check passed,** with a web fallback and, for the
   shell, the `classicShell` tester switch.
10. **Subagents:** read-only on the main checkout; one made a stray commit there, others deleted scratch files and ran
    checks outside the queue. Check `git reflog` before a commit.
11. **Storage changes are proved by killing the app at chosen moments** (`scripts/kill-test.py`) and by storage that
    refuses a write. Before a TestFlight build goes over an older one: export a full backup, and never go back.
12. **Proof sessions are never cut** (program §10), and a simulator result is never a phone check (D-96).
13. **The journeys time out on a loaded Mac;** rerun by group before believing them. Performance numbers only on a
    quiet machine.
14. **Never raise a budget; record the miss** (D-61). Clinical strings and the content hash stay out of UI units.
15. **Rows multiply.** Every critic, reviewer and bug hunt adds rows faster than sittings close them. A plan that does
    not say which open rows must close for 2.0 has no end.

## 7. Recommendations for the plan, ranked

1. **Record the four new owner answers as decisions first** (modules, the freeze short list, quality over date, evolve
   Flowline), with his words, and amend program rules 5 and 6 to match. Without it every builder's rules block still
   says "expo-symbols only".
2. **Clean the checkout before session one of the new plan:** decide the uncommitted `expo-updates` change (commit as
   the owner's, or drop), the stash, the 27 worktrees and local `main`. Move the gate script into `scripts/`.
3. **Ask for a TestFlight build and one phone sitting before any redesign.** It is the first since 11 Dec, gives the
   true "before", closes about a dozen phone-half rows, and proves the store migration on real data.
4. **Set a closing rule for the 286 rows with the owner:** which close for 2.0 (all severity 3 and 4: 36 rows; all
   that block submission), which fold into a redesign unit, which move to 2.1. Regenerate the finish-line map now.
5. **Run two tracks, never mixed in one round:** a design-and-feel track by screen, and a capped correctness track
   (severity 3 and 4 only). Theme A alone holds 59 rows and has absorbed three sittings.
6. **Fold the 89 design rows into the screen units that touch them,** so a rebuilt screen closes its rows:
   Today (S-006, S-134, S-447, S-166), case page and OR (S-004, S-118, S-119, S-126, S-127, S-570, S-137, S-146),
   Log (S-007, S-767, S-440, S-726), crisis (S-089, S-192, S-199, S-424, S-464, S-732, S-798 to S-800),
   calculators (S-090, S-194, S-205, S-423, S-742), drug and library pages (S-123, S-149, S-153, S-676, S-796, M-12),
   sheets (S-005, S-132, S-161, S-184, S-611, S-617, S-801), kit (S-002, B-15, S-112, S-130, S-135, S-141).
7. **Land every native module in one early prebuild and one TestFlight build,** each behind a switch with a web
   fallback, then a phone look, before screens are built on them. This is what the program did for the shell.
8. **Treat lifting the reanimated ban as a unit of its own** (Metro stub, its test, bundle size, a blank-screen check
   on three simulators) and do it first if gesture-driven motion depends on it.
9. **Name the freeze short list in the plan with a row each:** U6.1, U6.2, keep-awake, U7.5, U7.6, U7.7, K-20, the
   widget (K-01) and the Live Activity (K-03). Everything else stays frozen.
10. **Put the widget and Live Activity on their own branch** with a threat-model row first, as the program's optional
    track says: counts by default, titles opt-in, App Group with complete file protection, its own phone sitting.
11. **Get the design-blocking owner choices answered in one batch** before the units that need them: GAS2-S4-4,
    GAS2-S4-2, GAS2-S9-10, GAS2-S9-17, GAS2-S7-6, GAS2-U16-1, GAS2-S8-1.
12. **Keep the session shape:** 8 units at most, 3 a round, critic then reviewer, native check before `main` moves;
    budget two sittings for a session of UI units.
13. **Add a proof session after the redesign and before launch prep:** largest text, smoke flows, kill tests, a bug
    bash and a second phone sitting, then program session 9. Store screenshots (U9.1) come last, after the redesign.
14. **Make the critics judge native PNGs:** the matrix of 17 routes on SE and Pro, light and dark, default and
    largest. Add Progress, Preferences, the filing screen and the log sheet, which have no usable native picture.
15. **Have Maestro installed** so the seven smoke flows are one command (S-014) and can gate every native change.
16. **Start the slow outside items now:** the two letters (S-362), a resident for D-31, the attending review, SMTP,
    gas-prod. None needs a session; each can take weeks.
17. **Give each redesign unit a "tests that pin this screen" list from the scout,** and prefer assertions on what is
    drawn. It is the largest hidden cost of a redesign here.
18. **Keep correctness reviewers' line sets and score every later rule on all of them** (`scratch/ultracode/s8/score.ts`)
    so the reading track stops trading one fault for another.
19. **Fix the records as part of Step 0:** the ledger's "Last updated" line, the handoff header, BATON's wording for
    the new plan, and one numbering for sessions (the new plan should not reuse "session 9").
20. **Tell the owner the edge functions want a redeploy** before anyone uses AI suggestions on the next build.

## 8. Open questions

1. Who added `expo-updates` and the `updates` block to the working tree, and is over-the-air update wanted for 2.0?
2. Are the four planning answers of 24 Dec the owner's, word for word, and what is the named short list?
3. May `react-native-reanimated` be imported, or does "richer motion" stay on React Native Animated?
4. Which open rows must close before 2.0 ships: all 286, or severity 3 and 4 plus the submission blockers?
5. Does the owner want a TestFlight build and a phone look before the redesign starts?
6. Does D-103 (large titles cut) still hold under "evolve Flowline"?
7. Do widgets and Live Activity ship in 2.0, or in a 2.0.x build after the store release?
8. Not verified: open `feedback` issues on GitHub (not queried, to keep the repository name out of a request); the
   CA-year chip; a native look at Progress and Preferences.
