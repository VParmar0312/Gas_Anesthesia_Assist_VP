# Verification: audit of today-capture-onboarding

Adversarial check of
`/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-a4e59750d9de8c5f8.md`
(25 findings, 5 big ideas). Read-only, 24 Dec 2026, branch `claude/ultracode-s6` at `9226b725` (re-checked after a pause;
uncommitted: `expo/app.json`, `expo/package.json`, `expo/package-lock.json`, which add `expo-updates`).

Where this file is: plan mode allows writes to this one file only, so the table is here and not at
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/verify-today-capture-onboarding.md`. That folder exists and is
empty. Nothing in the repository was changed.

## 0. One-screen summary

- Of 25 findings: 6 confirmed and new, 5 confirmed with a ledger row already, 12 partly true or with a proposal that
  needs changing, 1 refuted (cold start), 1 in conflict with a pinned test (Crisis fill on the native sheet).
- The auditor's facts about the code are mostly right. The weak points are in the proposals: four budget or rule
  claims are wrong (Today's control count, Capture's 9-control budget, the 240 ms motion rule, the header gear), and
  three proposals shorten clinical or safety wording ("Fine", "Weight", "Nothing to remove").
- The audit was written under "no new native module" (it cites D-60 FR6 three times). The coordinator's recorded
  owner answers lift that. No decision row records it yet (last is D-122 in `ops/DECISIONS.md`), so every fallback the
  auditor chose for lack of a module (fill sweep in place of a context menu, hand-built date wheels) should be reopened.
- Biggest misses: S-447 (a new phone opens on "Your cases are locked"), the airway page duplicating two case-linked
  calculators, no real date on the native Capture sheet, and the tab bar defects on Today's first screen.

Screenshots viewed first-hand (23): native `s5/native/end/` `pro_light_default_today`, `se_dark_default_today`,
`se_light_default_today`, `se_light_largest_today`, `pro_dark_largest_today`, `pro_dark_default_capture`,
`pro_light_largest_capture`; `s10/shots/` `c-capture`, `sheet-b1`; `s3/native/u32/` `pro_capture_text`,
`pro_capture_dayrow`; `s3/native/u37/` `pro_firstrun_today`, `pro_sample_logged`; `s5/bash/ca1/` `02a`, `03a`, `06a`;
web export `today__promax__light`, `today__se__light`, `capture__se__light`, `today-airway-assessment__promax__light`,
`today-preflight__se__dark`, `today-pediatric-setup__promax__light`, `today-pediatric-setup__se__dark`.

Not verified: anything on a device or simulator (not run); whether iOS accepts a second system paste control on
Today; the third count line the auditor reports on Room preparation; whether the sample's "Next" line still repeats
the note at HEAD.

## 1. Verdict table

Paths are under `expo/` unless they start with `ops/` or `scripts/`. "Pin" = a test or script that asserts the text or
structure the proposal changes; it moves only through the table procedure of program §4.4 (rules block item 11).

| ID | True at HEAD? | Ledger row | Conflict with a decision, rule or pin | Verdict |
|---|---|---|---|---|
| tco-01 read not shown | Yes for one note: `CaptureSheet.tsx:346-355` holds the parse, `:829-851` shows only the caption and "Read as". Overstated: a board lists age and attending per row (`:882-896`), and More options → Detailed plan review (`:984`, `app/paste-plan.tsx:3`) shows what was read | None found (keywords: read strip, what Gas read, parsed fields) | No decision broken. `/capture` budget 9/30 is measured on the empty sheet (`scripts/surface-budget.js:43`, `:54`), so a strip that shows only with text leaves it. Open misreads S-817, S-819, S-820 (todo) would show as confident tokens. A hollow token that opens a picker is a sheet over a sheet | confirmed-new |
| tco-02 clipboard to case is 3 taps | Yes: `today/index.tsx:111`, `CaptureSheet.tsx:767`, `:802`. The spec's own target was 3 (`ops/v3/fable/04-DESIGN-SYSTEM.md` §6.2 "paste path = 3") | S-006 (in progress). Its spec (04 §6.1) already draws a paste icon on the capture bar; it was never built and no open item names it | Today measures 11 controls against 7 (`ops/LEDGER.md:300`); Paste makes 12. D-61 is not raised but the miss grows and D-77 keeps Today out of ENFORCED. The capture bar is one Pressable: a paste control inside it is a control inside a control. At AX5 on the SE the bar is already three lines (`se_light_largest_today.png`). Pin on `autoFocus={!note}`: `tests/editor-layout.test.ts:142`, `tests/capture-note-s5-1.test.ts:466` | partly |
| tco-03 box soup on Today | Yes (`today__promax__light.png`, `pro_light_default_today.png`; `today/index.tsx:118-121`, `:195-198`, `:609-613`, `:725`) | S-134 (in progress: fill plus border on hero and stat cards, Repeat last looks like the capture bar); S-006 (in progress) | The header gear was removed on purpose in U2.6 (S-006: "no header gear and no empty band on Today"). Pins: `tests/today-screen.test.ts:79`, `tests/prefs-entry.test.ts:37-39`, `tests/header-right-empty.test.ts:28`, `scripts/prefs-entry-check.js:17`, `scripts/header-crisis-check.js:31`. A gear brings back the bar band seen in `sheet-b1.png`. A "Next" section label goes against `today-screen.test.ts:119`; the order test `:90` pins the present order. The auditor's budget sum is wrong: Preferences and "N more" are below the fold; two extra case rows, Paste and a gear raise the above-fold count | confirmed-has-row |
| tco-04 four first-run prompts | Partly. Per path it is three, not four: sample path = welcome, training card and sheet, use question; "Not now" path = welcome, use question, inline training card (`content/onboarding.ts:20-32`, `:136-142`; `today/index.tsx:695-706`). The sheet and the inline card share `trainingAsked` and never both show | S-083, S-010 (done). No open row for merging them. S-447 (todo) is the lock on a new phone | The proposal contradicts itself: beat 3 opens "on the second launch", then "opens only on a tap". Only the tap form keeps the reason in `FirstRunSheet.tsx:10-11` (D-74). Pins: `tests/first-run-sheet.test.ts`, `tests/onboarding.test.ts:12`, `tests/sample-case.test.ts:364`, `tests/today-screen.test.ts:90`, `tests/refused-saves-s596.test.ts:47`; `scripts/swipe-check.js:73`, `scripts/file-screen-check.js:34` tap "Not now". The sheet must stay a GuardedModal (B-14b) | partly |
| tco-05 hero truncates; stage only a rail | Yes for the cut facts and "Next" line (`se_light_default_today.png`, `today__se__light.png` at HEAD; `CaseCard.tsx:166-171`, `:185-189`). The Pro Max web shot at HEAD shows both whole. "Next repeats the note" rests on `03a.png` of 21 Dec; S-384 fixed that on 22 Dec, not re-checked | S-045 (done), S-384 (done). No open row | Dropping the rail removes Flowline's first signature (04 §1 item 1: every case object carries the rail) from the flagship card. "Next: Before the case · 5 steps" undoes S-045 and S-384 (`tests/today-view.test.ts` "S-045", `tests/reads-what-was-typed.test.ts:323`). "Prep 0 of 19" mislabels the whole-checklist count as prep (`todayView.ts:105-106`) | partly |
| tco-06 sheet twitches while typing | Yes: `CaptureSheet.tsx:342`, `:351`, `:683-685`, `:830-832`, `:838`, `:949` | None found | No decision broken. One guard: a stale "No identifiers found" must not stay on screen over new text; today it deliberately falls back (D-07, AGENTS Part 2 §4) | confirmed-new |
| tco-07 half the sheet empty; title and label repeat; starters deep | Partly. Title, label and placeholder repeat (`c-capture.png`); starters are two folds deep (`:976-999`). The "empty half" exists only with the keyboard down: with autofocus the keyboard fills it and covers the day chips (`c-capture.png`) | S-184 (todo) covers the title and label at the largest text | `/capture` is ENFORCED at 9 of 9. One day chip for three (−2), four "Start from" rows for More options (+3), an always-drawn primary and "Just log it" (+2) come to about 12: "needs owner decision: D-61" is near certain, not conditional. Pins on the label and placeholder: `tests/editor-layout.test.ts:142`, `tests/capture-when-u32.test.ts:292`, `tests/store-health.test.ts:119`. The auditor's own HIG quote says to keep a label | partly |
| tco-08 nothing on Today animates | Yes (`TodayCharts.tsx:28-95`, `Skeleton.tsx:9-10`, `today/index.tsx:273-279`, `:330-336`) | S-078 (done) set the tokens. No open row | The rule is 200 ms with one exception, the rail (`ops/design/MOTION-HAPTICS.md` §2 "Rules for new work"), not "240 ms per element". The ring at 240 ms is covered by the `fill` token (04 §2.7); bars with a stagger (420 ms) are not. S-078 pins Today's first content within 5% of 592 ms | partly |
| tco-09 week bars and pace under-use data | Yes: `WeekBars` takes `letter` and never draws it, no today mark (`TodayCharts.tsx:65-95`); the count is computed and shown as a percent (`todayView.ts:156-171`, `today/index.tsx:355`) | None found | No decision broken. The view has no filed count per day (`todayView.ts:137-148`), so it needs model work. Pins: `tests/today-screen.test.ts:127-138`, the S-044 test in `tests/today-view.test.ts`, "of minimums on pace" in 4 tests | confirmed-new |
| tco-10 hold to log is hidden | Yes: only in the hint (`today/index.tsx:493`), 600 ms (`Button.tsx:154`), notice plus a separate Undo (`:479-485`) | None open that covers it. Y-19 (todo, tagged cut) is first-use tips; S-134 names Repeat last's look | A visible "General · ASA 2" line undoes the U2.6 fix pinned at `tests/today-screen.test.ts:140`. A 600 ms sweep is over the 200 ms rule unless recorded as input progress. Undo must keep S-174 (never after sending, D-13). The auditor ruled out a context menu for lack of a module; that limit is reported lifted | confirmed-new |
| tco-11 airway page | Yes: 45 chips, 15 selected in teal for no answer, state only (`airway-assessment.tsx:33-36`, `:50-62`, `:78-94`; `today-airway-assessment__promax__light.png`) | S-197 (todo: three airway titles collide); S-141 item 5 (in progress) | Keeping answers for the case duplicates what exists: `/tool/stop-bang` and `/tool/airway-assessment` are prefilled from the case (`content/caseRisk.ts:499-545`, E-17 done) and hold answers (`features/ToolPanel.tsx:133`, S-415 done). "Fine" for "No concern identified" changes clinical wording on a page that says normal findings do not rule out difficulty (AGENTS Part 2 §6). Pin on the caution text: `tests/colour-meaning.test.ts:648`. A tick per answer needs `MOTION-HAPTICS.md` §3 changed | partly |
| tco-12 pediatric page | Yes: `pediatric-setup.tsx:216-224`, `:250` (`toLocaleString`), `:298` ("?"), filled buttons at `:221`, `:326`, `:392` | S-109 (todo) is this finding | Pins: `tests/search-rows-s10.test.ts:253` ("Open pediatric sizing and doses": "the way on stays"), `tests/refused-saves-s596.test.ts:50` (the reset path), "Confirmed measured weight" in 3 tests. "Age" and "Weight" drop "completed" and "confirmed measured", which are safety wording | confirmed-has-row |
| tco-13 press treatments, no tick, border shift | Yes: 41 inline `opacity: pressed` styles in the 2.0 code against 13 files using `PressableScale`; `Button.tsx:173`, `:178`. `Field.tsx:122-123` has the same 1 → 2 pt shift on focus | None for the press. S-141 item 5 (in progress) for border plus fill on selected | `MOTION-HAPTICS.md` §2 records the button press as "immediate, no animation"; §3 lists filters as given no haptic on purpose, and `tests/haptics.test.ts` pins the table. C-7's "tint fill and 2 pt teal ring" is a border and a fill (rule 2) | confirmed-new |
| tco-14 empty Today, welcome card, two primaries when locked | Yes: `today/index.tsx:278`, `WelcomeDemo.tsx:42-58` (outside `Private`, `today/index.tsx:695`), `pro_firstrun_today.png` | Lock half: S-107 (todo) and S-447 (todo, severity 1). Empty-state half: none | The one sentence is the spec's own empty state (04 §6.1); pins `tests/store-health.test.ts:57`, `:74`. A sample action that stays "until a real case exists" changes what "Not now" means (`content/welcomeDemo.ts:15-20`) | partly |
| tco-15 filled Crisis on the native sheet | Yes (`c-capture.png`, `pro_dark_default_capture.png`; `features/CaseEditorSheet.tsx:374-389`; the auditor's path `features/log/CaseEditorSheet.tsx` does not exist) | S-146 item 1 (todo) names the mismatch from the other side | Pin: `tests/editor-layout.test.ts:148` ("the Crisis chip is the bar's only filled control"), a deliberate U2.2 fix. The sheet covers the tab bar, so this is the only way to crisis from it. D-60 and D-74 hold either way | conflicts |
| tco-16 Room preparation | Yes for four filled buttons, one of them a reset (`preflight.tsx:292-328`), and no motion on a check. The count shows twice on the first screen, not three times (`today-preflight__se__dark.png`) | None open (S-133 done was colour; S-146 item 5 is the lead line at large text) | Pins: `tests/refused-saves-s596.test.ts:49`, `tests/colour-meaning.test.ts:653-654`. A bar menu is a new kit piece or module. Cutting checkout text to two lines goes against the auditor's own "whole or not at all" | confirmed-new |
| tco-17 typed ISO date | Yes: `features/TrainingSetup.tsx:50`. The first-run sheet's "Enter the exact start date" opens the same field (`FirstRunSheet.tsx:306`), so the chip path is not free of it | S-202 (todo) is this finding | Pin: "Residency start (YYYY-MM-DD)" in 3 tests; `scripts/date-text-check.js` carries a named exception. A native date picker was ruled out under FR6; reopen | confirmed-has-row |
| tco-18 Capture at the largest text | Yes (`pro_light_largest_capture.png`: two-line title, Paste as a bare glyph, caption cut) | S-184 (todo) is this finding | None beyond tco-07's | confirmed-has-row |
| tco-19 Capture wording | Strings confirmed (`CaptureSheet.tsx:656-694`, `:765`, `:830-844`) | None open (S-379 done made the two verbs save the same facts) | Pins: "Start the case", "Build case", "Just log it" in 7 to 9 tests each and in `scripts/review-journeys.js`, `overnight-audit.js`, `swipe-check.js`, `add-to-case-check.js`. "Nothing to remove" claims more than "No identifiers found" while name misses are still being found (S-817 todo; AGENTS Part 2 §4). "Looks right, build" breaks the 3-word button rule (04 line 579) | partly |
| tco-20 the commit has no moment | Partly. It has one already: the `caseBuilt` tap and the case page assembling once (`CaptureSheet.tsx:412-413`; S-078 and S-136 done) | None open | Holding the label on "Built" before leaving delays the tap's result (`MOTION-HAPTICS.md` §1 principle 1) | partly |
| tco-21 first loop ends in "Sample logged." | Yes (`pro_sample_logged.png`) | S-083 (done). None open | Pin: `tests/sample-case.test.ts:268`. A 240 ms check is over the 200 ms rule. "The whole loop" leaves out filing, which the sample never does | confirmed-new |
| tco-22 no sentence under the date | Partly. With a calendar connected a line is there already (`today/index.tsx:673-675`, `features/schedule/DayLines.tsx:13-19`, K-35 done) | None for a summary line | Today is at 66 words against 40; a sentence adds about 7 (D-61: the miss grows). The tagline was removed on purpose (S-006, `tests/heuristic-consistency.test.ts:72`). `<Screen title={dayTitle(today)}>` is pinned in 2 tests, so it cannot be a `subtitle` prop. It would stack with the K-35 line | partly |
| tco-23 autofocus fights Paste | Yes (`CaptureSheet.tsx:767`; `c-capture.png`) | None open | Only matters once tco-02 exists: today the sheet is always opened to type. 04 §6.2 says "auto-focused". Pins as tco-02 | partly |
| tco-24 day chips; banner on the web only | Yes: `CaptureSheet.tsx:276-282`, `:836-837`; the native sheet draws no banner by design (`features/CaseEditorSheet.tsx:120`, `:569`). The opened second row falls under the keyboard (`pro_capture_dayrow.png`) | S-082 (done) built the chips; Y-11b2 (done) | A menu chip adds a tap for Today and Yesterday. Pin: `tests/capture-when-u32.test.ts`. A menu is a new kit piece or module | partly |
| tco-25 blank frame at cold start | No. The splash is held until preferences load (`app/_layout.tsx:34-36`, `:100`, `:106-108`; `services/splash.ts`), so the `null` at `app/index.tsx:9` is under it. The root view already draws the ground (`app/_layout.tsx:110`) | S-079 (in progress) | None | refuted |
| Big 1 composer and read | Rests on tco-01, 02, 06, 20 | S-006 for the paste icon | As tco-02 and tco-20. Order: mend S-817, S-819, S-820 first | partly |
| Big 2 Today as a timeline | Rests on tco-03, 05, 09, 22 | S-134, S-006 | Rail removal, gear pins, "Next" heading pin, D-61 counts | partly |
| Big 3 one first minute | Rests on tco-04, 14, 17, 21 | S-447, S-107, S-202 | As tco-04. S-447 decides what a new phone shows first | partly |
| Big 4 assessment kit | Rests on tco-11, 12, 16 | S-109, S-197 | Merge the airway page with the two calculators; keep the clinical labels | partly |
| Big 5 one touch language | Rests on tco-10, 13 | S-141 item 5 | `MOTION-HAPTICS.md` §2 and §3 need amending first | partly |

## 2. Where the auditor's facts are wrong

1. Motion rule: 200 ms outside navigation with the rail as the one exception, not 240 ms per element.
2. Today's budget: the audit counts two below-fold controls as removed. The above-fold count rises.
3. Capture's budget: about 12 controls against an enforced 9.
4. The gear: not unknown. U2.6 removed it on purpose and five pins hold it.
5. First run: three prompts on either path.
6. Cold start: the splash covers the wait.
7. Room preparation: two count lines on the first screen in the shot, not three.
8. File path: `features/CaseEditorSheet.tsx`.

## 3. Missed by the auditor

1. S-447 (todo, severity 1): on a clean install with a passcode, Today opens on "Your cases are locked" before
   anything is stored, and the sample asks for Face ID. This is the real first screen.
2. `/today/airway-assessment` is a third copy: `/tool/stop-bang` and `/tool/airway-assessment` already take the case's
   facts and keep answers; S-197 (todo) notes three near-identical titles. Merge or retire, not rebuild.
3. The native Capture sheet never shows the real date (`features/CaseEditorSheet.tsx:120`, `:569`; `c-capture.png`
   against `capture__se__light.png`). A resident sees "Tomorrow", not "Fri 25 Dec".
4. Tab bar on Today's first screen: labels cut to "Loa" and "Libr…" in the 24 Dec native shot (`sheet-b1.png`; S-166
   and S-201, todo), and on the SE the glass bar bends the Pace caption into mirrored text at the fold
   (`se_light_default_today.png`, `se_dark_default_today.png`). No fold design exists.
5. T-1's three zones leave no place for seven things Today already draws: the calendar line, `StoreHealth`, the Siri
   inbox banner, `NotMineUndo`, the end-of-day batch log (D-55), the favorites strip (up to seven wrapping outlined
   chips, `today/index.tsx:524-551`, never in a demo shot) and the Learner's search-first order.
6. Caret and selection are system blue on every field while the focus ring is teal (no `selectionColor` anywhere in
   `expo/components`; `pro_capture_dayrow.png`, `pro_dark_default_capture.png`). The web note field's focus ring is
   blue too (`capture__se__light.png`).
7. Entry points outside the app are not examined: Home Screen quick actions (S-100, todo), the Lock Screen widget and
   Live Activity track (program §7), and a native date picker, context menu and richer haptics, all ruled out by the
   module limit that is reported lifted.
8. The read strip would show known misreads as confident tokens: a duration read as an age (S-819), a relative's
   weight (S-820), a lost "yo" (S-817), all todo. Mend them first or mark a doubtful token.
