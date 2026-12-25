# Verification: case-plan audit (adversarial pass)

24 Dec 2026, branch `claude/ultracode-s6`, HEAD `9226b725` (unchanged since the audit). Read-only. Paths are relative
to the repository root unless they start with `/`.

**Where this file is.** The task asked for `/private/tmp/claude-501/s/886859442005/scratchpad/reports/verify-case-plan.md`.
Plan mode is on in this agent and allows writes to this plan file only, so the table is here. Nothing in the repository
was changed. The audited report is
`/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-a60e19d6a76db974c.md`.

## One-screen summary

- **No finding is false outright.** Of 22 findings and 5 big ideas: 6 confirmed and new, 6 confirmed with an open
  ledger row, 12 partly, 3 conflict as written, 0 refuted.
- **The audit's evidence is partly stale.** Its native shots are the 22 Dec build (checklist 0/19, first section 0/5,
  "Next: Acute cholecystitis…"). The web export of HEAD shows 0/17, 0/3 and "Next: CBC; type and screen…"
  (`/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/plan__promax__light.png`). The Plan card's "three lines
  of a caution" is not true at HEAD for this case.
- **Three proposals break a rule as written:** case-plan-14 (a 400 ms count-up and a 500 ms draw against the 200 ms
  rule; moves a pinned haptic), case-plan-15 and big idea 2 (the sheet's 9-control, 30-word budget is enforced, D-61
  and D-77).
- **The auditor's control arithmetic is optimistic.** The case page fold is at 12 controls against 7 (S-118). Findings
  01, 02, 06 and 08 together add a header row, an attending token, a `⋯` button, up to 3 chips and up to 10 tappable
  bar segments, and remove 3. The fold count rises, it does not fall.
- **Two parts are already built:** tool chips show a result when the case supplies every input
  (`expo/content/caseTools.ts:87, 234-237`), and "Next" already picks only lines with a checkbox
  (`expo/content/caseSections.ts:257-258, 282-287`).
- **Eight missed problems** are listed in §3; the largest are that no gate measures the four legacy screens (the
  routes redirect), the dark stage control reads inverted, and nothing in the proposals is checked against the OR tab,
  which draws the same `CasePage`.

## 1. Method

- Read the audit whole. Opened every cited file at HEAD: `expo/features/case/CasePage.tsx`, `caseView.ts`,
  `FinishCase.tsx`, `CaseSetupList.tsx`, `expo/features/CaseSections.tsx`, `CaseTools.tsx`, `caseMotion.ts`,
  `expo/components/flow/{TodoItem,ChecklistSection,Rail,SectionMotion,SwipeRow,ToolChip,ProvenanceTag,CaseCard}.tsx`,
  `expo/components/ui/Segmented.tsx`, `expo/app/(tabs)/plan/index.tsx`, `expo/features/plan/planModel.ts`,
  `expo/features/capture/CaptureSheet.tsx:740-880`, `expo/features/CaseEditorSheet.tsx:370-392`, `expo/app/board.tsx`,
  `paste-plan.tsx:420-499`, `case-plan.tsx` (outline), `my-checklists/index.tsx`, `attending/index.tsx`,
  `attending/[id].tsx`, `expo/utils/hapticRules.ts`, `expo/content/caseTools.ts`, `expo/content/caseSections.ts`.
- Ledger: `rg` with 2 to 4 keyword sets per finding against `ops/LEDGER.md`; rows read: S-004, S-036, S-045, S-046a,
  S-066, S-078, S-084, S-085, S-094, S-115, S-118, S-119, S-122, S-126, S-134, S-137, S-146, S-157, S-184, S-425,
  S-681, S-736, K-03, K-44, P-06, W-23, Y-11 and Y-11a to e, Y-23.
- Rules: `ops/DECISIONS.md` (D-22, D-55, D-58, D-60, D-61, D-74, D-75, D-77, D-86, D-95 to D-122),
  `ops/prompts/ULTRACODE-PROGRAM.md` §2, §3, §5, §7, `ops/design/MOTION-HAPTICS.md`, `ops/v3/fable/04-DESIGN-SYSTEM.md`
  §2.7 and §6.3, `scripts/surface-budget.js:35-63`, `scripts/date-text-check.js:115`.
- Pinned tests: `rg -F` over `expo/tests` for 50 strings the proposals would change.
- **Screenshots viewed first-hand (24):** native `scratch/ultracode/s5/native/end/`
  `pro_light_default_case-…`, `pro_dark_default_case-…`, `pro_light_largest_case-…`, `se_dark_largest_case-…`,
  `pro_light_default_plan`, `se_dark_default_plan`, `se_light_largest_plan`; `scratch/ultracode/s2/recording/after-tick.png`;
  `scratch/ultracode/s4/native/logsheet.png`; `scratch/ultracode/s10/shots/{c-capture,c-plan,c-or,sheet1,sheet-b1,p1}.png`;
  web export of HEAD `case-case-demo-lap-chole__{promax__light,se__dark}`, `plan__{promax__light,se__dark}`,
  `case-new__promax__light`, `my-checklists__{se__light,promax__dark}`, `attending__se__dark`, `board__promax__dark`.
- Not run: no build, export, simulator or test. Contrast ratios below are computed from the palette in
  `expo/constants/theme.ts:112-150` with the WCAG formula, not measured on a screen.

## 2. Verdict per finding

Verdicts: **confirmed-new** (true at HEAD, no row, breaks no decision), **confirmed-has-row**, **partly** (part
untrue, part covered, or part of the proposal conflicts), **refuted**, **conflicts** (the proposal as written breaks a
decision or rule). "Pinned" names a test that must change through the table procedure of program §4.4.

| Id | Verdict | (a) True at HEAD? | (b) Ledger row | (c) Conflict, pinned test or risk |
|---|---|---|---|---|
| case-plan-01 header | partly | Yes. Title and subtitle come from `Screen` (`expo/app/case/[id].tsx:44-54`), the facts line is a page child (`CasePage.tsx:179-183`); the gap shows in `pro_light_default_case-…png`. The case page says "Fri 25 Dec · Planned", the OR tab "Tomorrow · Planned" (`s10/shots/c-or.png`) | S-119 (2) todo (the gap); S-137 todo (Tomorrow against date); S-146 (5) todo (meta line at AX5). The designed block is new | A teal dot for "In room" is teal as status, which S-126 (2) and rule 4 call decoration. A tappable facts row and an attending token add 2 fold controls to a page at 12 against 7 (S-118, D-61). The row would open the log sheet (`FinishCase.tsx:139-157`), whose primary is "Log case", on a planned case (history: S-313, S-250). Must also hold in the OR tab (`place="or"`), where the Crisis row sits between the two lines today |
| case-plan-02 progress | confirmed-has-row | Yes: "2 prep steps left", "Checklist (0/17)", "0/3" on one screen (`shots-web/case-case-demo-lap-chole__promax__light.png`; `CasePage.tsx:280`, `ChecklistSection.tsx:114-126`). The audit's 0/19 and 0/5 are the older build | S-126 (1), (4) todo | "Tapping a segment scrolls to its section" makes up to 10 controls 6 pt tall: under the 44 pt target and the glove target (rule 10), and up to 10 more fold controls (D-61). Keep the bar one non-interactive element. 04 §2.1 line 38 gives the progress fill to the action role (teal); a slate bar beside teal section rails needs one rule for both. The prep line is not a progress count; it holds the adders and the Before logging questions (see -08) |
| case-plan-03 tick | partly | Yes: box swaps in one frame (`TodoItem.tsx:99-112`); `rich` ignores `checked` (`:65-69`); in-room rows are filtered (`caseView.ts:53-61`) | None for motion. S-036 (done) removed the dimming on purpose: ticked text measured 4.2:1 (`git show db5b4ff -- expo/components/flow/TodoItem.tsx`). S-425 (5) todo touches the dose colour | Muted ink is 6.36:1 on the light surface (computed), so dimming by colour is safe; dimming by opacity is what S-036 removed. New durations 140 and 120 ms are not tokens: `tests/motion.test.ts:33-43` pins the token set by `deepEqual`. A height collapse written into `SectionMotion.tsx` breaks `tests/motion.test.ts:108` (`doesNotMatch /height:/`, from S-050). A 320 ms exit in room must be re-tested against the bounce guards (`CaseSections.tsx:250-255`, S-315, S-412, S-441). No haptic per item: kept, correct |
| case-plan-04 sections | partly | Closing is a cut. Opening is not: the body fades in over 160 ms through `Appear` (`ChecklistSection.tsx:141-158`). "No height animation" is written at `:14-16`; 04 line 161 does specify height | None (S-078 done covers the tokens) | `tests/motion.test.ts:108` as above; S-050 records iOS growing a collapsed section when heights were computed. Program rule 6 names `LayoutAnimation` with `useReducedMotion` as the allowed tool; the proposal's measured-height `Animated` runs on the JS driver. 04 line 250: Reduce Motion, no height animation |
| case-plan-05 stage control | partly | Yes: no thumb (`Segmented.tsx:95-105`), Log opens a sheet or leaves (`CasePage.tsx:149-151`), no body transition | None (S-119 (3) is the 2 + 1 wrap only) | `feel("answerChosen")` on a stage change breaks `ops/design/MOTION-HAPTICS.md` §3 ("filters and tabs" get no haptic) and rule 6 (commitments only); `Segmented` is shared with the Log tab's Cases / Progress. Option (a) or (b) breaks `tests/or-compact.test.ts:55-58` and `tests/case-view.test.ts:120-122`. Thumb and cross-fade alone break nothing |
| case-plan-06 menu and add row | partly | Yes. After the checklist: "What X prefers", "Setup, tools and reading", "Plan and notes", "Checklist depth", "Save as mine", "Edit this case's answers" (logged cases), "Add to this case", "History and delete" (`CaseSetupList.tsx:64-124`, `CasePage.tsx:295-323`). No header menu anywhere (`rg` for `Link.Menu`, `Toolbar`: 0 uses). 04 lines 465, 487 name both | None. S-118 todo names "Edit list" above the fold | "Lowers S-118's count by at least 1" is not shown: minus Edit list, plus `⋯`, net 0. Pinned: `tests/log-flow.test.ts:694-720, 848`, `tests/case-item-edit.test.ts:101, 115`, `tests/lock-checklists-s514.test.ts:119, 152`, `tests/refused-saves-s596.test.ts:36`, `tests/case-list-edits.test.ts:301-312`; "Add to this case" is in 8 test files and 6 scripts, "History and delete" in 3 and 3. Per-section Edit list was owner feedback (S-052, run 137). A notes sheet is a native sheet with private text: lock cover needed (rule 12). A header slot already exists (`components/ui/index.tsx:346`, three items on a drug page in `s10/shots/p1.png`); a native pull-down menu API was not verified by either of us |
| case-plan-07 row anatomy | confirmed-has-row | Yes: section rail, item rail, a "Gas" tag under every line, a basis row (`TodoItem.tsx:70, 79-84`; `CaseSections.tsx:494-503`; both case shots) | S-126 (2) todo; S-118 todo (the provenance row) | A 1.5 pt checkbox border in `t.line` is 1.54:1 on the light surface and 2.13:1 on the dark (computed); WCAG 1.4.11 asks 3:1. Keep `t.muted`. The basis is printed once per run of lines that share it (E-14, `CaseSections.tsx:494-503`); one row at the section foot is wrong when a section mixes sources (setup, room, attending). `tests/case-basis.test.ts:29` pins `From “…” → … setup` |
| case-plan-08 prep chips | partly | Yes: the adders sit in a fold titled by a count (`CasePage.tsx:213-277, 341-399`); `✓ Done` / `○ To do` at `:392` | S-126 (4) todo asks only for a copy pass | Auditor flagged D-61. Also: giving the Before logging questions their own row undoes U2.7's merge (`CasePage.tsx:337-339`), plus 1 control; with up to 3 chips the fold rises. A tool row "where every chip opens a tool" is the recorded rule (`ToolChip.tsx:35-37`, S-077); add-chips in the same scroller look like tools. Removing the Done lines removes E-30's preparation summary (D-22). Pinned: `tests/case-prep.test.ts:174-184`, `tests/case-view.test.ts:218`, `tests/filed-edit-s397.test.ts:72` |
| case-plan-09 Plan tab | partly | Hero: yes, 278 of 1334 px on the SE, 21% (`se_dark_default_plan.png`). Gap: yes, but `GET_READY_GAP = 2 * SECTION_GAP` is at `index.tsx:61`, chosen on purpose (comment `:55-60`). Get ready has no icons or values: yes | None open. S-085 done (the redesign), S-334 done | The hero art is the owner's direction: W-23 and Y-23 (done, run 121), D-58 "Prefer original illustration". Dropping it on a populated Plan: **needs owner decision: D-58**. "The control count does not rise" is wrong for the fold: the comment at `index.tsx:56-59` records that at gap 32 the fold counted 10 controls against 9; a 56 pt row lifts more Get ready rows above it. Words are 37 against 40 (S-085); dates, counts and row values go over: **needs owner decision: D-61**. Pinned: `tests/plan-model.test.ts:298, 333, 336` |
| case-plan-10 case card | partly | The "three-line caution" is stale: at HEAD the card reads "Next: CBC; type and screen for recurrent or chronic disease…", two lines on the Pro Max and three on the SE (`shots-web/plan__promax__light.png`, `plan__se__dark.png`). No zoom or preview: yes | S-736 todo (conditional lines as Next) | "Next shows only a line that has a checkbox" is already so (`caseSections.ts:257-258, 282-287`). One line of Next brings back the cut S-421 and S-045 fixed ("could cut a dose"). The rail is the Flowline mark (04 §1, `Rail.tsx:9-12`) and carries the stage and "to finish" amber (`CaseCard.tsx:121-127`, S-325); a ring must keep both. `CaseCard` is shared with Today and Log. `Link.AppleZoom` is in `expo-router` 58.0.35 types; behaviour not verified |
| case-plan-11 swipe and long-press | partly | Yes: `useNativeDriver: false` (`SwipeRow.tsx:39`), word-only panel, no haptic, no exit. `Link.Preview` and `Link.Menu`: 0 uses | S-115 todo; Y-11 in progress ("swipe and press-and-hold actions"); Y-11c done covers Log rows only | A drag fed by `PanResponder` cannot run on the native driver; only the settle and exit can. A native-thread swipe needs gesture-handler with Reanimated, which rule 6 forbids (the stub in `metro.config.js`): **needs a decision to lift rule 6** if wanted. A new haptic event needs `utils/hapticRules.ts` and `tests/haptics.test.ts`. "Move to another day" has no tap path that I could find (`rg` in `features/case`: none), so B-10 is not met for it as claimed |
| case-plan-12 legacy routes | confirmed-new | Yes: tone cards `board.tsx:172, 309, 362`; "Move to Plan", "Log this case" and "Remove" all filled (`:174, 286-296`; `AsyncButton` defaults `subtle = false`, `components/ui/Appear.tsx:282`); raw `c.date` at `:190` (audit says 186); one `Card` per pasted line `:375-400`; the status sentence with a case ID `paste-plan.tsx:446-448`; plan form `case-plan.tsx:185-205, 434-470`. Not seen in a screenshot by me either | S-084 in progress (dates; its check never reaches this screen, see §3); S-094 todo (My checklists as rows). No row for the redesign | "Against D-60" is overstated: green for complete and amber for a caution are roles 04 defines; D-60 limits purple and red and forbids colour-coded categories. "Save the plan" is pinned as a filled in-page control (`tests/screen-measures.test.ts:74`). A tap on a board card that moves it to Plan is a write on a tap with no Undo |
| case-plan-13 attending | confirmed-new | Yes: two rows and a blank page (`shots-web/attending__se__dark.png`); On / Off is a `Choice` (`attending/index.tsx:43-49`); the detail is a field, a filled Save and fold rows (`attending/[id].tsx:74-121`) | None open in 2.0. F-09 and K-24 done; K-44 todo (moved to 2.x) | No decision broken; no identifier added. Pinned: "Save preference" in 4 test files, "Ask for the attending" in 2. The same On / Off choice is in Preferences (S-570), so change both. A half-sheet with preferences needs the lock cover (rule 12). Grouping by the checklist's classifier is 80% right on held-out lines (S-004), so allow moving a line |
| case-plan-14 assembly | conflicts | Yes: opacity only, 60 ms stagger, 160 ms (`SectionMotion.tsx:72-91`). The stagger has no cap (`caseMotion.ts:44-45`); the audit's "up to 6" is the spec, not the code | S-078 done, S-136 done | A 400 ms count-up and a 500 ms bar draw break `MOTION-HAPTICS.md` §2 ("no animation longer than 200 ms outside navigation", one exception at 240); "each piece is 200 ms or under" is not true. Moving `feel("caseBuilt")` breaks `tests/haptics.test.ts:128`. A 50 ms stagger breaks `tests/motion.test.ts:39, 63`. Rise and fade at the existing tokens, with a cap of 6, conflicts with nothing |
| case-plan-15 reading card | conflicts | Yes: for one case the sheet names neither the setup nor the facts (`CaptureSheet.tsx:835-866`); it does offer near matches (`:775-779`) and lists board rows | None (S-082 done) | `/capture` and `/case/new` are budgeted at 9 controls and 30 words and are in `ENFORCED` (`scripts/surface-budget.js:43-57`); correctable tokens and a card go over, and D-77 lets no route leave the set. Auditor flagged D-61, not D-77. The crimson Crisis on the native sheet is true (`s10/shots/c-capture.png`) but deliberate and pinned (`CaseEditorSheet.tsx:385-390`, `tests/editor-layout.test.ts:148`), and is row S-146 (1) todo. A long primary label must be checked at AX5 (S-156) |
| case-plan-16 edit handles | confirmed-new | Yes: Edit, Delete, Move up, Move down under every row (`CaseSections.tsx:554-586`; `my-checklists/[id].tsx:147-183`) | None open. S-046 and S-052 done built the buttons | No decision broken. Pinned: `tests/case-list-edits.test.ts:301-312`, `tests/checklists-you-own.test.ts:320`. A minus then a trailing Delete is a confirm; the app's rule is Undo, not confirm. Drag in a scroll view with `PanResponder` has no edge auto-scroll (see S-617) |
| case-plan-17 My checklists | confirmed-has-row | Yes (`shots-web/my-checklists__se__light.png`, `__promax__dark.png`). One part is wrong: at most two filled buttons show at once, since "New checklist" turns subtle while its form is open (`my-checklists/index.tsx:70-73`) | S-094 todo ("My checklists as rows", unit U6.2, in Overflow since D-118). S-066 done left "Import always open" | No decision broken. Pinned: "New checklist" in 3 test files and 2 scripts; lock behaviour S-514 |
| case-plan-18 tool chips | partly | Border and fill: yes (`ToolChip.tsx:72-74`). Clipped at the page margin: yes (`after-tick.png`). "A name, not a number" is not a gap in the code: the result is shown when the case supplies every input (`content/caseTools.ts:87-104, 234-237`); the demo case lacks them | S-119 (3) todo (clipping at AX5) | The outline is a recorded choice (S-077, `ToolChip.tsx:35-37`). Bleed to the screen edge is new and breaks nothing |
| case-plan-19 largest text | confirmed-has-row | Yes (`pro_light_largest_case-…png`, `se_dark_largest_case-…png`, `se_light_largest_plan.png`) | S-146 (5) todo; S-119 (3) todo; S-184 todo (the sheet) | The footer string comes from `caseView` and is pinned (`tests/case-view.test.ts:120-122`); shorten in the button, and keep the spoken name equal to the visible one (WCAG 2.5.3) |
| case-plan-20 footer | confirmed-new | Yes: "Case done · log it" at every stage (`caseView.ts:77-81`), on a case for tomorrow in every case shot | None. S-119 (1) mentions the old "Start case" | Not a D-number. Pinned: `tests/case-view.test.ts:52, 67, 120-122`, `tests/one-set-ends-s534.test.ts:161`; the label is used by 9 scripts. Auditor's default (no change) is safe |
| case-plan-21 glyphs and copy | partly | `✓ Done` / `○ To do`: yes (`CasePage.tsx:392`). `→`: yes. Neither is a control, so the "glyph controls" anti-pattern does not apply as cited; B-10 is met (the words are there) | None | Pinned: `tests/case-prep.test.ts:184`, `tests/case-basis.test.ts:29`, `tests/log-flow.test.ts:509, 720`. "Edit log answers" puts back the word the U3.3 copy pass took out on purpose (`FinishCase.tsx:150-152`). The paste-plan sentence fix is sound |
| case-plan-22 finish moment | confirmed-new | Yes: a toast (`FinishCase.tsx:139-148`). The success haptic already plays (`features/LogFlow.tsx:173`) | None | Within 240 ms; no conflict. Depends on -01 and -02 |
| big idea 1 progress bar | partly | As -02, -10, -14, -22 | S-126 todo | The count-up and 500 ms draw (-14) and tappable segments (-02) are the parts that conflict; the rail already is the "flow line" (04 §1) |
| big idea 2 capture reading | conflicts | As -15 | None | D-61 and D-77 (enforced 9 and 30) |
| big idea 3 attending card | confirmed-new | As -13 | K-44 todo (2.x) is the nearest | Lock cover for the half-sheet |
| big idea 4 menu and quick-add | partly | As -06, -16 | S-118 todo | Pinned tests as -06; fold count does not fall |
| big idea 5 case clock | confirmed-has-row | `roomAt` exists (`content/caseWorkspace.ts:430`; `features/case/saveCase.ts:16-17`) | K-03 todo (moved to 3.0-1), P-06 in progress, program optional track | `roomAt` is stamped by tapping In room or Log (`CasePage.tsx:133-135, 153`), also the night before, so it is not a case start; a clock needs its own start. Never a drug prompt (D-05) |

## 3. Missed by the auditor

1. **No gate sees the legacy screens.** `/board` and `/paste-plan` redirect to the sheet unless `?manage=1` or
   `?fields=1` is set (`expo/app/board.tsx:98-104`). The surface budget (`scripts/surface-budget.js:45-57`), the date
   check (`scripts/date-text-check.js:115`) and both screenshot matrices measure the redirect. So the raw date at
   `board.tsx:190` passes the "no ISO dates" check, and S-084's close test cannot fail on it.
2. **The dark stage control reads inverted.** The selected segment is `t.surface` (#172134) on a `t.raised` track
   (#202E46): darker than its track, 1.18:1 (computed), a hole rather than a lifted thumb
   (`scratch/ultracode/s5/native/end/pro_dark_default_case-case-demo-lap-chole.png`; `Segmented.tsx:74, 95`). The audit
   calls dark "clean".
3. **The native evidence is two days old.** Same case, 22 Dec native: 0/19, 0/5, "Next: Acute cholecystitis…"; HEAD
   web: 0/17, 0/3, "Next: CBC; type and screen…". Re-shoot native at HEAD before any pixel is specified.
4. **The OR tab draws the same page and was not checked.** `CasePage` with `place="or"` puts the Crisis row between
   the two header lines, moves the stage control under the checklist, and on the SE the footer covers the first section
   header (`scratch/ultracode/s10/shots/c-or.png`; `CasePage.tsx:190, 289-294`). A new header, progress bar or chip row
   must hold there (D-55, D-74, `tests/or-compact.test.ts`).
5. **Get ready sits under the floating tab bar on native.** The 64 pt gap was tuned on the web's opaque bar; on the SE
   the "Get ready" header is behind the glass bar at rest (`s10/shots/c-plan.png`,
   `s5/native/end/se_dark_default_plan.png`).
6. **An unmatched case has a text-only empty state with no action** ("No setup matched yet. Add a plan or a checklist
   below…", `CasePage.tsx:281-286`), against rule 9. This is what every typed case Gas does not recognise opens on.
   Not verified visually.
7. **"Suggestions pending" is text-only loading** (`CasePage.tsx:187`), a listed anti-pattern. Not verified visually.
8. **The phone can sleep during the in-room checklist.** `expo-keep-awake` 58.0.4 is in `node_modules` and used
   nowhere (`rg` over `app features components services`: 0). S-086 left it "only if approved at the pause"; the
   default of "yes" in program §2 was never built.

Smaller: the assemble stagger is uncapped, so a ten-section case finishes at 700 ms (`caseMotion.ts:44-45`, 04 line
163 says at most 6).

## 4. Not verified

- Manage board, Detailed plan review, the plan form, a My checklists detail page, an attending detail page, the In
  room stage and an edit-list state: no screenshot exists; judged from code, as the auditor did.
- Whether `Link.AppleZoom`, `Link.Preview` and `Link.Menu` work with native tabs on React Native 0.88.2; which API
  gives a native pull-down menu in a header.
- Whether gesture-handler 3.3 still ships an `Animated`-based swipeable (not opened).
- Contrast figures are computed from palette values, not measured on rendered screens.
- No test, build or script was run; "pinned" means the string or pattern is asserted in the named test file.
