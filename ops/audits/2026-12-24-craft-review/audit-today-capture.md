# Audit: Today, Capture, first run and the Today workspaces

Area `today-capture-onboarding` of Gas 2.0. Read-only design audit, 24 Dec 2026, branch `claude/ultracode-s6` at `9226b725`.
Paths are repository-relative unless they start with `/`.

Where this file is: plan mode allowed writes to this one file only, so the report is here and not under
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/` (the task's path). That folder was created (empty) by one
`mkdir -p` before the plan-mode notice arrived; nothing else was written anywhere.

## 0. One-screen summary

- Today, Capture and first run are correct, safe and careful at the edges (loading, lock, unreadable store, largest
  text). What they are not yet is designed as one object: Today is seven outlined boxes of equal weight, Capture is a
  form with half a sheet of empty ground, and first run is four separate cards that arrive at different times.
- The product's best trick, a pasted note turning into a prepared case, is invisible until after the commit. The sheet
  shows "No identifiers found" and a button. Nothing shows what Gas read.
- Motion in this area is close to zero: one 90 ms press on the hero card and a 160 ms fade on notices. The ring, the
  bars, the skeleton swap, the day chips and the checks all change in one frame.
- Touch feedback is uneven: five different press treatments on one screen, no selection tick on any chip, and
  press-and-hold on Repeat last has no visible affordance.
- The three workspaces (pediatric, room, airway) are the most web-like screens in the app: wrapping chip rows, a left
  bar callout, stacked filled teal buttons, and airway answers that are lost when the page closes.
- Highest return for the build sessions: (1) Paste on Today plus a live "what Gas read" strip, (2) a rebuilt Today
  first screen with a timeline hero and one week module, (3) one first-run sheet, (4) an assessment-row kit for the
  workspaces, (5) a single press, selection and hold language.

Scores, 1 to 5 (3 or below is a must-fix under the program rubric):

| Line | Score | Why, in one line |
|---|---|---|
| Hierarchy | 3 | Seven same-weight bordered boxes on Today; the native sheet's loudest element is Crisis, not the task |
| Typography | 3.5 | Roles exist but most text here uses raw sizes (`size={13}`, `{15}`, `{17}`); clinical lines truncate mid-clause |
| Colour | 4 | Disciplined teal / slate / rose; two slips (teal on "Unassessed", filled crimson Crisis on the native sheet) |
| Native feel | 3 | Tabs and the form sheet are native; inside them it is bordered buttons, wrapping chips and callouts |
| Motion | 2 | Nothing on Today or in Capture animates beyond a press and a notice fade |
| States | 3.5 | Loading and error are thorough; empty and first-run are plain text and stacked cards |
| Delight | 2 | No signature moment; the case assembling after capture is the only one, and it happens off this area |
| Craft | 3 | Radii 12 / 22 mixed, 1 → 2 px selected border shifts layout, labels flip while typing |

## 1. What was looked at

Screenshots viewed first-hand (33): native `scratch/ultracode/s5/native/end/` `pro_light_default_today`,
`se_dark_default_today`, `se_light_default_today`, `se_light_largest_today`, `pro_dark_largest_today`,
`pro_light_default_capture`, `pro_dark_default_capture`, `pro_light_largest_capture`, `se_dark_largest_capture`;
`scratch/ultracode/s10/shots/` `c-capture`, `sheet-b1`; `scratch/ultracode/s6/shots/native/s7/` `sheet1`, `sheet4`, `w1`;
`scratch/ultracode/s3/native/u32/pro_capture_text`, `u37/pro_firstrun_today`, `u37/pro_sample_logged`;
`scratch/ultracode/baseline/native/pro_light_default_today`; `scratch/ultracode/s5/bash/ca1/` `02a`, `03a`, `06a`;
`scratch/ultracode/s5/bash/large/st_typed375`; `ops/review-pack/screens/first-launch__se__light`; web export
`/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/` `today__promax__light`, `today__se__dark`,
`capture__promax__dark`, `capture__se__light`, `pre-chart__se__light`, `today-pediatric-setup__promax__light`,
`today-pediatric-setup__se__dark`, `today-preflight__se__dark`, `today-preflight__promax__light`,
`today-airway-assessment__promax__light`.

Code read in full: `expo/app/(tabs)/today/index.tsx`, `airway-assessment.tsx`, `preflight.tsx`, `pediatric-setup.tsx`
(lines 150 to 447), `expo/features/capture/CaptureSheet.tsx`, `expo/features/welcome/FirstRunSheet.tsx`,
`WelcomeDemo.tsx`, `expo/features/TrainingSetup.tsx`, `expo/features/today/TodayCharts.tsx`, `todayView.ts`,
`expo/features/FilingReminder.tsx` (to line 260), `expo/components/flow/CaseCard.tsx`,
`expo/components/ui/PressableScale.tsx`, `Button.tsx`, `Choice.tsx`, `Card.tsx`, `Skeleton.tsx`, `EmptyState.tsx`,
`expo/utils/hapticRules.ts`, `expo/services/haptics.ts`, `expo/features/caseMotion.ts`, `ops/design/MOTION-HAPTICS.md`,
`ops/prompts/ULTRACODE-PROGRAM.md` §3.

Not verified: any animation or haptic on a device (no simulator run, by the task's rules); the native first-run sheet
(only web shot `06a.png` exists); the sheet-to-case transition after "Build case"; whether the header gear was moved to
the foot of Today by a recorded decision; iOS behaviour of a second system paste control placed on Today.

Outside sources, fetched 24 Dec 2026 from Apple's Human Interface Guidelines:
- Onboarding: "design a flow that's fast, fun, and optional"; "Teach through interactivity"; prefer "a collection of
  context-specific tips instead of a single onboarding flow". https://developer.apple.com/design/human-interface-guidelines/onboarding
- Sheets: "large is the height of a fully expanded sheet and medium is about half"; "Display only one sheet at a time".
  https://developer.apple.com/design/human-interface-guidelines/sheets
- Haptics: "Selection. Indicates that a UI element's values are changing"; "Use haptics consistently"; "Avoid overusing
  haptics". https://developer.apple.com/design/human-interface-guidelines/playing-haptics
- Motion: "Aim for brevity and precision in feedback animations"; "generally avoid adding motion to UI interactions that
  occur frequently"; "Make motion optional". https://developer.apple.com/design/human-interface-guidelines/motion
- Loading: "Show something as soon as possible … placeholder text, graphics, or animations as content loads".
  https://developer.apple.com/design/human-interface-guidelines/loading
- Text fields: placeholder text "disappears when people start typing", so keep a label.
  https://developer.apple.com/design/human-interface-guidelines/text-fields

No claim is made here about what any other named app does; none was opened.

## 2. Flow walks

| Flow | Steps today | Taps | Words read before acting | Dead time |
|---|---|---|---|---|
| A. Note on the clipboard → prepared case | Today → capture bar → sheet + keyboard → Paste → Build case → (Looks right if identifiers were removed) → case | 3, or 4 with the identifier review | 17 on the empty sheet (Cancel, Crisis, Start a case, Note or board, placeholder, Paste, On-device identifier check, When, three days, More options) | Sheet rise; keyboard rises though the next act is Paste; 300 ms debounce before the read shows (`CaptureSheet.tsx:342`) |
| B. Type a few words | capture bar → type "lap chole" → Start the case | 2 + 9 keys | same | 300 ms after the last key before the button says "Start the case" (`:351`, `:683`) |
| C. Log yesterday's twin | Repeat last (tap) → Log tab confirm card; or press and hold 600 ms | 1 + the Log tab's taps, or 1 hold | 3 | Hold has no visible progress (`Button.tsx:154`); result is an inline notice plus a separate Undo button (`today/index.tsx:479-485`) |
| D. First run, sample path | Try the sample note → Build case → log the sample (4 taps, `CaptureSheet.tsx:567`) → back to Today → Set up → role, site, attending, year → Done → pick a use mode | about 12 taps, 2 typed fields, 4 separate prompts | about 120 across the four cards | Each prompt appears only after the last is dismissed (`content/onboarding.ts:20-32`, `:136-142`) |
| E. First run, "Not now" | Not now → use-mode row → inline training card with a typed `YYYY-MM-DD` field → Save or Skip | 3 + a typed ISO date | about 90 | none |
| F. STOP-Bang | 8 answers, each a row of three chips; result is under the eighth row | 8 | 8 questions + 24 chip labels | Scroll of about three screens to see the score; answers are lost on leaving (`airway-assessment.tsx:33-36`) |
| G. Pediatric sizes | type age, type weight; sizes fill below | 2 fields | Subtitle, a 4-line notice and a filled button come before the first field (`pediatric-setup.tsx:216-224`) | none |

Flow A is the core loop's front door and should be 2 taps: Paste on Today, then Build. Flow D is the first impression
and should be one continuous minute, not four interruptions.

## 3. Today (`/today`)

Built as: `Screen` with the date as title; `CaptureBar` (outlined pressable, 1.5 pt teal border, radius 12,
`today/index.tsx:99-131`); hero `CaseCard` (radius 22, hairline border, `PressableScale`); `FilingStrip` (slate fill,
radius 22); `RepeatLast` (subtle `Button`); Crisis chip; two `StatCard`s (radius 22, hairline) with an SVG ring and
bars; `SearchBar` (radius 12, hairline); a full-width "Preferences, backups & about" button.

### What works
- The date as the title, in the app's own form ("Tue 22 Dec"), and nothing else in the header (`pro_light_default_today.png`).
- The first screen holds capture, next case, filing, repeat and Crisis on an SE (`se_light_default_today.png`).
- Loading is honest: sized skeletons keep the stat tiles from moving, and no false zero is drawn (`today/index.tsx:141-168`, `:352-369`).
- The filing strip is now slate with a clipboard, not amber (`sheet-b1.png`; older `s5` shots still show amber).
- One Crisis chip, outside the lock, moved up at accessibility sizes (`se_light_largest_today.png`).

### What does not
1. **Box soup, flat hierarchy.** From top to bottom: outlined bar, outlined card, filled pill, outlined button,
   rose chip, two outlined tiles, outlined bar, outlined button. Seven of nine have the same hairline and the same
   white ground; three of them (capture, search, Preferences) are full-width bars that differ only by icon
   (`today__promax__light.png`). Rule 2 ("grouped lists, not boxes") and the anti-pattern "a control that looks like
   every other control" both apply.
2. **The hero reads as a paragraph, not a glance.** Facts end in an ellipsis ("Attendin…", "Atte…") and the "Next:"
   line cuts a clinical sentence mid-clause: "resuscitate first; expect bas…" (`pro_light_default_today.png`,
   `se_dark_default_today.png`; `CaseCard.tsx:166-171`, `:185-189`). With the sample, "Next:" repeats the note itself
   (`03a.png`). `0/19` is small, muted and unexplained.
3. **Stage is invisible.** The card knows `planned | preparing | room | toFinish` (`todayView.ts:107`) and draws it
   only as the colour and fill of a 4 pt rail. The product's own Prep / In room / Log model is not on Today.
4. **Stat tiles under-use their data.** `WeekBars` receives each day's letter and never draws it; today is not marked;
   filed and logged are not told apart in the bars (`TodayCharts.tsx:65-95`). The ring is 36 pt with a 4 pt stroke and
   "87%" beside "of minimums on pace"; the count behind the percent (`paceSummary.onPace` / `total`,
   `todayView.ts:156-171`) is computed and not shown. Two tiles of unequal width with ragged content.
5. **Nothing moves.** Skeleton to content is a hard swap; the ring and bars are drawn at their final value; "N more
   cases" opens in one frame (`today/index.tsx:330-336`); the held-log notice is the only fade.
6. **Five press treatments.** Capture bar opacity 0.7, stat card 0.75, filing strip 0.75, search 0.7, all instant and
   without scale (`:122`, `:199`, `:614`; `FilingReminder.tsx:252`); the hero alone has the 90 ms dim and 3% shrink
   (`PressableScale.tsx:17-24`); kit buttons dim instantly (`Button.tsx:173`).
7. **Hold to log is undiscoverable.** It exists only in the accessibility hint (`today/index.tsx:493`). 600 ms with no
   progress; the answer is a notice plus a separate full-width Undo button, while a `Toast` with Undo exists in the kit
   (`components/ui/Toast.tsx:43`).
8. **Preferences as a full-width button at the foot** (`today/index.tsx:725-730`) spends a control and a row on a
   destination iOS puts in the bar. The 17 Dec baseline had a gear in the header (`baseline/native/pro_light_default_today.png`).
9. **Empty Today is one muted sentence**: "No case yet. Paste tomorrow's note above." (`:278`). No icon, no action,
   though `EmptyState` exists (`components/ui/EmptyState.tsx`).
10. **Largest text**: the capture bar becomes a three-line 60 pt headline with a 22 pt icon beside it; the hero's count
    runs under the tab bar (`pro_dark_largest_today.png`, `se_light_largest_today.png`). It holds, but the first screen
    is two controls.

### Redesign

**T-1. Three zones instead of nine boxes** (impact 5, effort L).
- Zone 1, the composer (see §4 C-1 for its inside): one raised surface, radius 22, no border, `t.surface` on `t.bg`,
  padding 16. Leading `square.and.pencil` in teal, the placeholder "Paste or type a case" in the body role at
  `t.muted` (a field's voice, not bold ink), and a trailing system Paste capsule. Height 56, glove 64.
- Zone 2, "Next": a section label in the `label` role, then the hero (T-2) and, under it in the same grouped surface,
  up to two more cases as compact rows with hairlines; "3 more" as the last row with a chevron. No "N more cases"
  button.
- Zone 3, "Log": one grouped list. Row 1 "1 case ready to file" (clipboard symbol, chevron). Row 2 "Repeat last ·
  Tonsillectomy" with the second line "General · ASA 2 · hold to log" (T-5). Row 3 "Log today's cases" when it applies.
  Then the week module (T-3) as its own surface.
- Crisis chip stays one chip, in its current slot under zone 2 (D-74 unchanged).
- Search stays for the Learner order and otherwise moves to the last row of the page as a plain row.
- Preferences becomes the header's trailing symbol button (`gearshape`, 44 pt, the same glass capsule the bar already
  draws for the feedback button in `sheet-b1.png`). Not a Crisis control, so D-74 is not touched. Not verified: whether
  a ledger row moved the gear down on purpose; check `S-006` before building.
- Surface budget: this removes two controls from the first screen (More button, Preferences) and adds one (Paste).
  D-61 is not raised.

**T-2. Hero case card with a stage track** (impact 5, effort M).
- Eyebrow: "Tomorrow" in `secondary`. Title: `title2` 22/28, two lines.
- Facts as three quiet tokens on one line, never cut: "General", "ASA 2", "12 to <65 y". The attending moves to the
  second line and is the first thing dropped. Build with the existing `NumberChip` tone, slate, 13 pt.
- A three-step stage track across the card's foot: Prep · In room · Log. The current step in ink with a 6 pt teal dot
  and its count ("Prep 0 of 19"); later steps muted. This replaces the bare `0/19` and the vertical rail.
- "Next" becomes the name of the next section and its size, not a checklist sentence: "Next: Before the case · 5
  steps". A clinical line is shown whole or not at all (rule 8; and no dose line is ever shortened).
- Motion: when a count changes while Today is in view, the dot's fill animates over `fillMs` 240 ms, ease-out, once.
  Reduce Motion: instant.
- Press: the existing `PressableScale scale`.
- States: skeleton with the card's exact height (eyebrow bar 30%, title bar 60%, track bar 100%), cross-faded to the
  card over `settleMs` 160 ms.

**T-3. One week module** (impact 4, effort M).
- Full width, radius 22, padding 16. Left: "This week" in `label`, then "2 logged · 1 filed" in the numeral role.
  Right: seven columns, each 28 pt wide: a bar (max 36 pt), the day letter under it in `caption`. Today's letter in
  ink with a 4 pt dot; other letters muted. A filed case is a solid teal segment, a logged-not-filed case an outlined
  one, so the bar itself says what is owed.
- Under a hairline in the same surface: the pace line, "13 of 15 minimums on pace" with the ring at 28 pt leading and
  a chevron. The percent stays in the spoken label.
- The whole upper half opens Weekly review; the pace row opens Log (two rows, two targets, as now).
- Motion: bars rise from 3 pt to their height over 240 ms, ease-out, 30 ms stagger, once per appearance of fresh data;
  the ring's dash runs 0 to its value over 240 ms. Total 420 ms, inside the document's 240 ms per-element rule
  (`ops/design/MOTION-HAPTICS.md` §2). Reduce Motion: drawn at value.
- Largest text: the columns drop under the words; letters hide before bars.

**T-4. One touch language** (impact 3, effort S).
- Every Today surface uses `PressableScale` (`scale` on cards and rows, no scale on chips). Delete the five inline
  `opacity: pressed ? …` styles.
- `Button` gets the same 90 ms timing so a kit button does not snap while a card eases.
- Choice chips keep a constant 2 pt border box (transparent when not selected) so selecting does not move the row by
  2 pt (`Button.tsx:178`).

**T-5. Hold to log that shows itself** (impact 4, effort M).
- The Repeat last row carries the hint in its second line ("hold to log").
- While held, a teal fill sweeps the row's ground from the leading edge over the 600 ms hold (Animated, linear;
  released early it runs back in 120 ms). This is the input's own progress, as the slider thumb is, not decoration.
- At completion: `caseSaved` (already played), the row's title cross-fades to "Logged · Tonsillectomy" for 1.2 s, and
  a `Toast` with Undo rises above the tab bar in place of the inline notice and the separate Undo button.
- Reduce Motion: no sweep; the row dims while held and the toast appears.
- A native context menu ("Log it now", "Check the copy first") would be the iOS-standard form, but no context-menu
  module is installed (`expo/package.json`) and D-60 FR6 puts each new native dependency to the owner. Keep the fill.

**T-6. A sentence under the date** (impact 3, effort S). One line in `secondary` that answers the screen's question
before any card is read: "1 case tomorrow · 1 to file" / "Nothing planned · 2 logged this week". It is derived from
`todayView` and replaces no control. Behind the lock it reads "Locked".

**T-7. Designed empty state** (impact 4, effort S). When there is no case: `EmptyState` inside zone 2 with the
`square.and.pencil` symbol in a 46 pt slate tile, title "No case yet", detail "Paste tomorrow's note or type a few
words, and Gas prepares the page.", and one action, "Try a sample note", until a real case exists (it replaces the
separate welcome card, §5).

## 4. Capture (`/capture`, `/pre-chart`)

Built as: `CaseEditorSheet` in a native form sheet at one detent (`app/_layout.tsx:56-60`, `sheetAllowedDetents: [1]`);
bar with Cancel and Crisis; title; `Field` multiline with autofocus; accessory row (system paste button or text
button, plus a caption); `Choice` day chips; after text: "Read as" chips, Suggestions chip, calendar attending,
attending preferences; `RowGroup` More options; primary buttons in the pinned footer above the keyboard.
`/pre-chart` redirects here (`app/pre-chart.tsx`).

### What works
- A real native sheet with a grabber, the footer above the keyboard, the draft held across Crisis and links
  (`CaptureSheet.tsx:606-633`).
- The system paste control, so no clipboard prompt (`:802-814`), and Paste never overwrites typed text (`:379-381`).
- De-identification on every entry path before anything is kept (`:373-381`), with a review step that names what was
  removed (`:905-946`).
- One filled primary; "Just log it" is subtle (`pro_capture_text.png`).

### What does not
1. **The read is invisible.** After a paste the sheet shows the raw note, "No identifiers found" and a button
   (`02a.png`, `pro_capture_text.png`). The parse already holds procedure, ASA, age band, technique and attending
   (`shown.parsed.fields`, `shown.parsed.plan`, `:346-355`), and none of it is shown until the case page. The resident
   commits blind, and the app's cleverest moment has no picture.
2. **The sheet twitches while typing.** `shown` is `undefined` whenever `text !== settled` (`:351`). So on every key the
   primary's title falls back to "Build case" and returns to "Start the case" 300 ms after the last key (`:683-685`);
   the "Read as" row unmounts and remounts (`:838`); the caption flips between "On-device identifier check" and "No
   identifiers found" (`:830-832`); the calendar attending and preferences rows come and go (`:949`, `:960`).
3. **Half the sheet is empty and the useful starts are two folds deep.** With the keyboard down, 55% of the sheet is
   blank ground (`pro_light_default_capture.png`, `pro_dark_default_capture.png`). Templates and "my checklists" sit
   behind More options → Starters (`:976-999`).
4. **Crisis is the loudest thing on a calm sheet.** On the native sheet it is a filled crimson block, and in dark a
   filled pink block with dark text, larger than the title (`c-capture.png`, `pro_dark_default_capture.png`). The web
   sheet and every stack bar use the rose-tint chip (`capture__se__light.png`, `w1.png`). The code keeps the fill on
   purpose and a test pins it (`CaseEditorSheet.tsx:386-389`, `tests/editor-layout.test.ts`).
5. **Title and label say the same thing twice**: "Start a case" then "Note or board" then a placeholder
   (`c-capture.png`). At the largest text the title alone is two 70 pt lines, Paste loses its word and shows a bare
   glyph, the caption is cut by the fold and no action is on screen (`pro_light_largest_capture.png`); on an SE the
   field and keyboard are all that is left (`se_dark_largest_capture.png`).
6. **Autofocus fights Paste.** The keyboard rises on open (`:767`), covering the day chips on an SE (`c-capture.png`),
   when the commonest next act is the Paste button.
7. **Jargon.** "Note or board", "Read as: Few words / Note / Board", "On-device identifier check", "Build case" beside
   "Start the case" beside "Just log it" beside "Log it" (`:658-694`, `:839-844`).
8. **Day is a chip row that grows a second row** ("Other day" opens seven more chips, `:276-282`), and the drawn sheet's
   date banner with its illustration exists only on the web (`capture__se__light.png` against `c-capture.png`).
9. **No selection tick** on the day or read-as chips, though the app's rule gives a sheet's answers the selection
   haptic (`hapticRules.ts:34-35`).

### Redesign

**C-1. Paste on Today: two taps from clipboard to case** (impact 5, effort M).
- Today's composer carries the system paste capsule on its trailing edge (the same `Clipboard.ClipboardPasteButton`,
  `acceptedContentTypes: ["plain-text"]`, capsule corner, teal ink on the surface). A tap opens `/capture` with the
  text handed over in memory through the existing `holdCapture` path, never in the URL, and the sheet opens with the
  keyboard down, the note read and the primary lit.
- Tapping the rest of the composer opens the sheet focused for typing, as now.
- The handed-over text goes through `change()`, so the D-07 path is unchanged.
- Not verified: that iOS draws a second system paste control acceptably outside the sheet. Fallback: a plain "Paste"
  text button on the composer that opens the sheet, where the system control is already under the thumb.

**C-2. "What Gas read": the signature moment** (impact 5, effort M).
- A strip directly under the field, always present once there is text, titled "Read" in `label`.
- Each recognised fact is a token: Procedure ("Lap chole"), Technique ("General"), ASA ("2"), Age ("12 to <65 y"),
  Attending (a logged name only, D-79), Day ("Tomorrow"). Slate fill, ink text, the fact's kit icon leading.
  A fact from the on-device read is slate; only a fact that came from Suggestions is purple with "Suggested" (D-51, D-60).
- A missing ACGME fact is a hollow token with a dashed hairline: "ASA ?". Tapping it opens the same one-question
  picker the log sheet uses, so it can be answered here or left for later.
- Identifiers removed: one amber token with the caution icon, "2 removed", which opens the existing identifier strip.
  When none: a quiet shield symbol and "Nothing to remove" in `caption`, in the same place.
- Board: the strip becomes the count line, "4 cases", and the rows list as now.
- Motion: a token that appears fades and rises 6 pt over 160 ms (`Rise`, already in the kit), 40 ms apart, at most six.
  A token whose value changes cross-fades. Reduce Motion: instant. No haptic while typing.
- This replaces the "Read as" chip row for the common case: the strip's leading token is the kind ("Few words" /
  "Note" / "Board · 4") and tapping it opens the three choices as a menu. Net control count on the filled sheet goes
  down by two.

**C-3. Stop the twitch** (impact 4, effort S).
- Keep the last settled read on screen while typing: `shown = preview` with a `stale` flag when `text !== settled`,
  drawn at 60% opacity; commit still re-reads the exact text (`:465`, unchanged).
- The primary's title is chosen from the last settled kind and never falls back mid-word.
- Drop the debounce to 150 ms for fewer than 200 characters; keep 300 ms above that.
- Rows that depend on the read reserve their height once shown.

**C-4. Sheet anatomy** (impact 4, effort M).
- Bar: Cancel (plain, leading), the title centred in the bar in `cardTitle` capped at the bar scale ("Start a case" /
  "Log a case" / "Add to this case"), Crisis trailing as the rose-tint capsule the stack bar uses. The in-content
  title goes. Changing Crisis from filled to tint needs the owner's yes because a test pins the fill; D-60 and D-74
  are kept either way.
- Field first, no separate label; the accessible label stays "Note or board" and the placeholder carries the example:
  "Paste a note or a board, or type: lap chole, ASA 2".
- Accessory row directly under the field: Paste (when empty) · Day as one menu chip ("Tomorrow ▾", opening Yesterday,
  Today, Tomorrow and the seven earlier days as a native-looking list) · the shield caption trailing.
- Empty state of the sheet body, in the blank half: a grouped list "Start from" with Repeat last, the two most recent
  templates and "All starters". These rows replace the More options row on the empty sheet, so the empty sheet stays
  at 9 controls at 375 × 667. If the count has to rise, that is "needs owner decision: D-61".
- Footer: the primary is always drawn, disabled at 50% until there is text, so the sheet's goal is visible from the
  first frame; "Just log it" beside it as a plain text button, not a second bar.
- Autofocus only when the sheet was opened by tapping the composer's text, not by Paste, a starter or a kept note.
- Detent stays `[1]`: the note needs the height, and the HIG's medium detent "is about half". No change.

**C-5. The commit** (impact 4, effort S).
- On tap: the primary's label cross-fades to a check and "Built" over 160 ms, `caseBuilt` plays (it does today), the
  sheet dismisses, and the case page assembles its sections (`markJustCaptured`, already built).
- A board of N: "Built 4" and the push goes to Plan, as now.
- Failure: the label returns, `saveFailed` plays, the reason appears in the footer above the button (as `AsyncButton`
  does today).

**C-6. Words** (impact 3, effort S).

| Now | Proposed |
|---|---|
| Note or board (label) | none visible; placeholder "Paste a note or a board, or type: lap chole, ASA 2" |
| On-device identifier check / No identifiers found | "Names and dates are removed on this phone" / "Nothing to remove" |
| Read as: Few words · Note · Board | token "Read as a note ▾" in the strip |
| Build case / Start the case | "Build case" everywhere (one verb) |
| Just log it / Log it | "Log it" everywhere |
| Build all | "Build 4 cases" |
| Looks right | "Looks right, build" |

**C-7. Selection tick and chip states** (impact 3, effort S). Day and kind changes play `answerChosen` (selection), as
the log sheet's answers do. Selected chip: tint fill and 2 pt teal ring; unselected: fill only, no hairline (rule 2).

**C-8. Largest text** (impact 3 overall, 5 for the people who use it; effort S). With the title in the capped bar and
no label, the field is the first thing on the sheet at AX5. Paste keeps its word by wrapping the accessory row; the
shield caption drops to its own line under it. The footer already caps at 2× (`Button.tsx:18-19`).

## 5. First run and welcome

Built as: `app/index.tsx` redirects to the start tab once preferences load (returns `null` until then). On Today, four
things can appear in turn: `WelcomeDemo` (slate `Card` with a 4 pt leading bar, a filled and a subtle button),
`UseQuestion` (a section with a grouped list of four rows), the "About your training" card that opens
`FirstRunSheet` (a page-sheet modal with Skip, fields, chips and a pinned Done), and `TrainingQuestion` (a slate card
with chips, a field, a typed ISO date, three buttons and a footnote).

### What works
- The product working comes first: one tap types a sample note in (`WelcomeDemo.tsx:50-56`). That is the HIG's "teach
  through interactivity".
- Everything is optional and says so; the sample never counts or files.
- `UseQuestion` is already a native grouped list with second lines (`03a.png`).
- The first-run sheet uses CA-year chips, not a date (`06a.png`).

### What does not
1. **Four prompts, four moments.** Welcome card, then (after it) the use question, then (after the sample is logged)
   the training card and its sheet, or (after "Not now") the inline training card. Each is gated on the last
   (`content/onboarding.ts:20-32`, `:136-142`), so Today changes shape four times in the first session.
2. **The welcome card is a callout with two bars**: leading 4 pt bar, title, sentence, filled button, outlined button
   (`pro_firstrun_today.png`). While Gas is locked there are two filled teal buttons on screen, Unlock and Try the
   sample note (same shot): rule 1 breaks. Ledger row S-107 already names the lock card as a second primary.
3. **The copy is hard to parse**: "See a made-up case that never counts. Dismiss it or log a real one and it goes."
   (`WelcomeDemo.tsx:46-49`).
4. **The inline training card asks for an ISO date by keyboard**: "Residency start (YYYY-MM-DD)"
   (`TrainingSetup.tsx:50`), with a help line that explains the format. That is the program's own anti-pattern, and it
   is the path a resident takes after "Not now".
5. **The inline training card is the densest thing on Today**: a 40-word paragraph, three chips, a field, a date field,
   two more chips, Save, "Set this rotation", Skip and a footnote (`TrainingSetup.tsx:110-159`).
6. **Cold start draws nothing** until preferences load (`app/index.tsx:9`). Not measured; on a phone it is a blank frame
   between the splash and Today.
7. **No arrival.** After the sample is built and logged, the app says "Sample logged." in a notice
   (`pro_sample_logged.png`). The first complete loop has no moment.

### Redesign

**O-1. One first minute** (impact 5, effort L). Three beats, each one screen the resident already needs.
- Beat 1, Today's empty state (T-7): the composer, and under it the empty state with "Try a sample note". No card.
- Beat 2, the sample runs through the real sheet (C-2 shows the read) and the real case page. The sample banner on the
  case page stays as it is.
- Beat 3, when the sample is logged or dismissed, or on the second launch if it was skipped: one sheet, "Make Gas
  yours", two short pages inside one native sheet (a page control of two dots, Back in the bar on page 2).
  Page 1 "You": role as a three-segment control; for a resident, CA year as a three-segment control and programme
  length as a two-segment control; main site and usual attending as two fields. Page 2 "What comes first": the four
  use modes as the grouped list that exists now, each with its second line, a tick on the chosen row.
  Bar: Skip leading (keeps everything chosen so far and sets both flags), "Next" then "Done" trailing as the one
  filled action in the pinned footer.
- This folds `UseQuestion`, the training card, `FirstRunSheet` and `TrainingQuestion` into one surface. Today never
  shows an inline first-run card again. The exact start date stays behind "Enter the exact start date" and opens
  three wheels or segmented fields for day, month, year built from kit pieces; no date-picker module is installed
  (`expo/package.json`), and adding one is a native dependency for the owner (D-60 FR6).
- The sheet opens only on a tap ("Set up Gas" as the empty state's second, plain action, and a row in Preferences),
  never by itself, so Today's Crisis chip is never covered unasked (the reason given in `FirstRunSheet.tsx:10-11`).
- Haptics: `answerChosen` on each segment and row; `draftSaved` (light) on Done.
- Motion: page 1 to page 2 is a 200 ms horizontal cross-slide of 24 pt with a fade; Reduce Motion: a swap.

**O-2. The sample's arrival** (impact 4, effort S). When the sample is logged, the notice becomes a short, designed
receipt on the case page: a check drawn in 240 ms, "That is the whole loop: paste, prepare, log." and one action,
"Start a real case", which opens Capture. `caseSaved` already plays. Nothing loops, nothing falls from the sky.

**O-3. Lock state keeps one primary** (impact 3, effort S). While locked, Unlock is the filled action and any
first-run action below it is plain. This closes S-107's second half.

**O-4. Cold start** (impact 2, effort S). `app/index.tsx` draws the ground colour and the tab bar's shape instead of
`null`, so the first frame after the splash is the app's own. Measure the gap first on a device (not measured here).

**O-5. Words** (impact 3, effort S). Welcome: title "See it work", detail "A made-up case. It never counts and you can
dismiss it." Sheet intro: "Optional. It fills your first case for you." (kept).

## 6. Workspaces

### 6.1 Airway and OSA assessment (`/today/airway-assessment`)

Built as: a caution notice, a slate panel of seven three-chip `Choice`s, a paragraph, a slate panel of eight
three-chip `Choice`s, a `Result` or a caution notice, a Clear button, citations (`airway-assessment.tsx:39-117`).

What works: the clinical honesty ("No combined difficult-airway score is calculated", "Unanswered is not No") and the
score withheld until all eight are answered.

What does not:
1. **Forty-five chips, fifteen of them teal for a non-answer.** Every question opens with "Unassessed" or "Unanswered"
   selected in the action colour (`today-airway-assessment__promax__light.png`). Teal then means "nothing chosen",
   against rule 4.
2. **Each row wraps to two lines even on a Pro Max**, so the seven observations alone are more than two screens.
3. **The result is under the last question**, out of sight while answering; an incomplete set shows an amber caution
   with an em dash in its copy.
4. **Answers live in component state only** (`:33-36`): leave the page and they are gone; they cannot be put on a case.
5. No selection tick, no progress, no motion when the score arrives.

Redesign, **W-1 assessment rows** (impact 4, effort M):
- A new kit piece, `AssessRow`: the question as the row's title (wrapping), and on the trailing edge a two-segment
  control: "Yes | No" for STOP-Bang, "Fine | Concern" for the observations. Nothing selected is the unanswered state;
  tapping the selected segment again clears it. The spoken value is "Unanswered" until one is chosen, so the rule
  "unanswered is not no" holds and is visible as emptiness, not as teal. The observation wording shown on screen
  keeps "No concern identified" and "Concern identified" in the row's second line once chosen, so no clinical wording
  is lost.
- Rows sit in one grouped surface per section with hairlines: 7 + 8 rows, about one and a half screens.
- A result bar pinned above the tab bar: "STOP-Bang 3 of 8 answered" with a thin progress line, and when complete,
  the score in `numeralLarge` ("5 / 8") with the risk words beside it and the source line under it. It is a result,
  not an action: slate ground, no teal fill.
- A concern on any observation adds one line to the bar: "2 concerns noted".
- Haptic: `answerChosen` per answer. Motion: the bar's line fills 240 ms per answer; the score cross-fades in 160 ms.
- Persistence and case link: keep the answers for the open case when the page was opened from one (as the pediatric
  page does with `caseId`), and offer "Add to case notes". This is a new function and needs a ledger row; no
  identifier is involved.
- Copy: the incomplete state reads "Answer all eight to see the score." (no dash).

### 6.2 Room preparation (`/today/preflight`)

Built as: a session card, a progress bar, four slate panels of checks, the machine-checkout panel (chips, explanatory
paragraphs under every check, a citation panel inside the panel), a case-type chip set, optional panels, a field with
a filled "Add item", a filled "Start new preparation session", and a caution notice holding two more filled buttons
(`preflight.tsx:88-331`).

What works: persistence per session, the stale-day guard, the plain disclaimer, panels told apart by icon and not
colour.

What does not:
1. **Stacked filled teal.** "Add item" and "Start new preparation session" are both filled, and the confirm step adds
   "Confirm new session" and "Keep current session", both filled (`:292-328`). A step that clears every check is
   drawn as the primary action. Anti-pattern "stacked full-width teal bars"; rule 4 (destructive is red).
2. **The count is said three times in the first screen**: "0 / 23 items checked" in the card, "Session checks 0 / 23"
   above the bar, and per panel later (`today-preflight__promax__light.png`).
3. **A card, then a bar, then panels with header bands**: three kinds of container before the first check.
4. **Checks answer with nothing**: no tick animation, no haptic, a static bar (`components/ui/Check.tsx` has no
   Animated; `Progress` sets a width).
5. The checkout rows carry a muted paragraph each, so the list reads as prose.

Redesign, **W-2** (impact 3, effort M):
- Header block, no card: "Started Thu 24 Dec, 10:43" in `secondary` and one progress line with "0 of 23" in the
  numeral role; the disclaimer as one `caption` line. The progress line pins under the bar on scroll.
- Sections as grouped lists with a header row that shows the section's own count ("Machine & monitoring 0 of 2") and
  folds when complete, with the case page's existing fold and `sectionComplete` light tap.
- Check: the box fills and the tick draws in 160 ms; the progress line advances 240 ms. No haptic per check (the
  written rule, `MOTION-HAPTICS.md` §3), one light tap when a section completes.
- Checkout "how" text moves into a detail line under the title at `caption`, two lines, expandable on tap of an info
  symbol. The words do not change.
- "Add a local item" becomes the last row of "Your local checks" with a leading plus symbol; its button is plain.
- "New session" moves to the bar's trailing menu (ellipsis symbol) and confirms with a destructive action in rose:
  "Clear 14 checks and start again". No filled teal on this page at all: it is a checklist, like the OR tab's case.
- Stale session: one full-width notice at the top with the single action "Start today's session".

### 6.3 Pediatric preparation (`/today/pediatric-setup`)

Built as: a subtitle, a slate notice with a leading bar, a filled "Open pediatric sizing and doses", then the panels:
context (two fields), sizes and doses, review (checks and a filled Save), text modules, a rose crisis panel, a subtle
reset and its confirm, citations (`pediatric-setup.tsx:211-416`).

What works: the careful ownership of numbers per case; sizes computed live from the two fields; the reminder to check
against the chart.

What does not:
1. **The first action on the page leaves the page.** A four-line notice and a filled button to another screen come
   before the two inputs (`today-pediatric-setup__promax__light.png`). The page's own task starts on the second screen
   of an SE (`today-pediatric-setup__se__dark.png`).
2. **Two full-width text boxes for two short numbers**, stacked, with the unit in the label.
3. **Placeholders as content**: "For ? months and ? kg" (`:298`).
4. **A machine date**: `Saved ${new Date(shownSavedAt).toLocaleString()}` (`:250`) against rule 8 ("Fri 18 Dec").
5. **Three filled teal buttons** down the page: Open sizing, Save preparation session, and the confirm (`:221`, `:326`,
   `:392`).
6. The crisis panel's button is a filled red bar in the middle of a preparation page (`:374-379`): red is right, a
   filled bar is loud for a link.

Redesign, **W-3** (impact 4, effort M):
- Inputs first, as one surface with two numeral fields side by side: "Age" with unit "mo" and "Weight" with unit
  "kg", the value in `numeralLarge`, the unit lighter (rule 3), decimal pad, Next on the keyboard moving from age to
  weight. The age-band badge appears under the pair as soon as the age is valid.
- Under it, live: "Sizes and doses" as number chips in a two-column grid (tube size, depth, blade, mask, LMA, then the
  weight-based doses), each with its one source line (D-86 is kept: nothing folds). Before both numbers exist the
  section shows a skeleton of the grid with the line "Enter age and weight", never "?".
- Each value cross-fades (160 ms) when an input changes.
- "Vital signs by age and the full sizing table" becomes a row with a chevron under the grid, not a filled button.
- Save is the one filled action, pinned in the footer when the page is dirty, titled "Save for this case" when a case
  opened the page; saved state says "Saved Thu 24 Dec, 10:43" through `stampTitle`.
- The notice at the top goes; its one useful sentence is the subtitle.
- Crisis preparation: keep the rose panel and its words; the link becomes the rose-tint chip.
- Reset moves to the bar's trailing menu with a rose confirm.

### 6.4 Kit pieces these three share
`AssessRow` (title + trailing two-segment answer), `ResultBar` (pinned, numeral + words + progress line),
`NumeralField` (large value, light unit, side by side), `MenuChip` (one chip that opens a short list), and a bar
trailing menu for destructive page actions. Each belongs in `expo/components/ui` with a `/catalogue` entry, and each
replaces a pattern used elsewhere in the tools.

## 7. Findings

Kind is one of visual, motion, interaction, flow, feature, state, copy, a11y. Impact is for the resident, 1 to 5.

| ID | Screen | Kind | Problem | Evidence | Proposal | Impact | Effort | Decision |
|---|---|---|---|---|---|---|---|---|
| tco-01 | Capture | feature | What Gas read from the note is not shown before the commit | `CaptureSheet.tsx:346-355`, `:830-851`; `02a.png`, `pro_capture_text.png` | C-2 read strip with fact tokens | 5 | M | none |
| tco-02 | Today → Capture | flow | Clipboard to case is 3 to 4 taps and raises a keyboard that is not needed | Flow A; `today/index.tsx:111`; `CaptureSheet.tsx:767`, `:802` | C-1 Paste on Today's composer, text handed over in memory | 5 | M | none; fallback named |
| tco-03 | Today | visual | Seven same-weight outlined boxes; three look-alike full-width bars | `today__promax__light.png`; `today/index.tsx:112-123`, `:188-200`, `:605-615`, `:725` | T-1 three zones, grouped lists, gear in the bar | 5 | L | check S-006 for the gear |
| tco-04 | First run | flow | Four prompts at four moments; about 12 taps and 2 typed fields | `content/onboarding.ts:20-32`, `:136-142`; `today/index.tsx:695-706`; `pro_firstrun_today.png`, `03a.png`, `06a.png` | O-1 one two-page sheet opened by a tap | 5 | L | none |
| tco-05 | Today | visual | Hero truncates facts and a clinical sentence; stage shown only as a 4 pt rail | `pro_light_default_today.png`, `se_dark_default_today.png`; `CaseCard.tsx:166-189`; `todayView.ts:107` | T-2 tokens, stage track, "Next: section · n steps" | 5 | M | none |
| tco-06 | Capture | interaction | Labels and rows flip on every typing pause | `CaptureSheet.tsx:342`, `:351`, `:683-685`, `:830-838`, `:949` | C-3 keep the last read while typing | 4 | S | none |
| tco-07 | Capture | visual | Half the sheet empty; title and label repeat; starters two folds deep | `pro_light_default_capture.png`; `CaptureSheet.tsx:752`, `:765`, `:976-999` | C-4 anatomy: title in bar, field first, "Start from" rows, always-drawn primary | 4 | M | D-61 only if the empty sheet passes 9 controls |
| tco-08 | Today | motion | Nothing on Today animates; skeleton swaps hard; ring and bars static | `TodayCharts.tsx:28-95`; `today/index.tsx:273-279`, `:330-336`; `Skeleton.tsx:9-10` | T-2, T-3 motion: 160 ms cross-fade, 240 ms fills, 30 ms stagger, Reduce Motion instant | 3 | M | none (within `MOTION-HAPTICS.md` §2) |
| tco-09 | Today | visual | Week bars drop the day letters, today and filed against logged; pace hides its count | `TodayCharts.tsx:65-95`; `todayView.ts:38-44`, `:156-171`; `se_light_default_today.png` | T-3 one week module with letters, today mark, filed / logged, "13 of 15" | 4 | M | none |
| tco-10 | Today | interaction | Hold to log has no visible affordance or progress; answer is a notice plus a button | `today/index.tsx:479-502`; `Button.tsx:154` | T-5 hint line, sweep fill over the hold, Toast with Undo | 4 | M | none (context menu would need FR6) |
| tco-11 | Airway | interaction | 45 wrapping chips, 15 teal for a non-answer; result off screen; answers lost on leaving | `today-airway-assessment__promax__light.png`; `airway-assessment.tsx:33-36`, `:50-62`, `:78-106` | W-1 `AssessRow`, pinned `ResultBar`, keep for the case | 4 | M | new ledger row for persistence |
| tco-12 | Pediatric | visual | A notice and a filled button to another page precede the inputs; "?" placeholders; machine date; three filled buttons | `today-pediatric-setup__promax__light.png`, `__se__dark.png`; `pediatric-setup.tsx:216-224`, `:250`, `:298`, `:326`, `:392` | W-3 numeral pair first, live grid, one pinned Save | 4 | M | none (D-86 kept) |
| tco-13 | Today, Capture | interaction | Five press treatments; no selection tick on chips; selected chip grows 1 → 2 pt | `today/index.tsx:122`, `:199`, `:614`; `FilingReminder.tsx:252`; `Button.tsx:173`, `:178`; `Choice.tsx:124-136` | T-4, C-7 one `PressableScale`, `answerChosen` on sheet chips, constant border box | 3 | S | none |
| tco-14 | Today | state | Empty Today is one muted sentence; welcome is a callout with two bars; two filled primaries while locked | `today/index.tsx:278`; `WelcomeDemo.tsx:42-58`; `pro_firstrun_today.png` | T-7 `EmptyState` with one action; O-3 one primary when locked | 4 | S | none (closes part of S-107) |
| tco-15 | Capture | visual | Crisis is a filled crimson (dark: pink) block, the loudest thing on the sheet | `c-capture.png`, `pro_dark_default_capture.png`; `CaseEditorSheet.tsx:376-389` | C-4 rose-tint capsule, as the stack bar | 3 | S | owner yes: a test pins the fill (`tests/editor-layout.test.ts`) |
| tco-16 | Preflight | visual | Four filled teal buttons incl. a destructive reset; count said three times; checks answer with nothing | `preflight.tsx:95-122`, `:292-328`; `today-preflight__promax__light.png` | W-2 pinned progress, folding sections, reset in the bar menu in rose, tick 160 ms | 3 | M | none |
| tco-17 | First run | interaction | Typed ISO date "Residency start (YYYY-MM-DD)" on the inline card | `TrainingSetup.tsx:49-65` | O-1 CA-year segments; exact date as three wheels or fields | 4 | S | a date-picker module would be FR6 |
| tco-18 | Capture | a11y | At the largest text the title fills the sheet, Paste loses its word, no action in view | `pro_light_largest_capture.png`, `se_dark_largest_capture.png` | C-8 title in the capped bar, wrapping accessory row | 3 | S | none |
| tco-19 | Capture | copy | "Note or board", "Read as", "On-device identifier check", four verbs for two actions | `CaptureSheet.tsx:658-694`, `:765`, `:830-844` | C-6 table | 3 | S | none |
| tco-20 | Capture | motion | The commit has no moment of its own | `CaptureSheet.tsx:410-420` | C-5 label to check, then dismiss and assemble | 4 | S | none |
| tco-21 | First run | motion | The first full loop ends in "Sample logged." | `pro_sample_logged.png` | O-2 receipt with one action | 4 | S | none |
| tco-22 | Today | copy | No sentence answers "what is next" before the cards | `today/index.tsx:671` | T-6 summary line under the date | 3 | S | none |
| tco-23 | Capture | interaction | Autofocus raises the keyboard over the day chips when Paste is the next act | `CaptureSheet.tsx:767`; `c-capture.png` | C-4 focus only when opened for typing | 3 | S | none |
| tco-24 | Capture | visual | Day is a chip row that grows a second row; the date banner exists on the web only | `CaptureSheet.tsx:276-282`, `:836-837`; `capture__se__light.png` | C-4 one day menu chip in the accessory row | 2 | S | none |
| tco-25 | Launch | state | `app/index.tsx` draws nothing until preferences load | `app/index.tsx:9` | O-4 draw the ground and bar shape; measure first | 2 | S | none |

(`tco-` is short for `today-capture-onboarding-` in this table; the returned findings use the long form.)

## 8. Big ideas

1. **The composer and the read.** Today's capture bar becomes a composer with Paste on it, and the sheet shows what
   Gas understood as tokens that appear as it reads: procedure, technique, ASA, age band, day, and what was removed.
   Clipboard to prepared case in two taps, with the product's intelligence on screen before the commit. (C-1, C-2, C-3, C-5)
2. **Today as a timeline, not a dashboard.** One hero with a Prep · In room · Log track, the next cases as rows in
   the same surface, one "Log" list for what is owed, and one week module where each day's bar says logged against
   filed. The screen answers "what is next for me" in one sentence under the date. (T-1, T-2, T-3, T-6)
3. **One first minute.** Empty state → the sample through the real sheet and the real case → a short receipt → one
   two-page "Make Gas yours" sheet. Four cards become one surface; no ISO date is ever typed. (O-1, O-2, T-7)
4. **An assessment kit for the tools.** `AssessRow`, a pinned `ResultBar`, `NumeralField` and a bar menu for
   destructive actions turn the three workspaces from web forms into instruments, and the same pieces serve the other
   calculators. Airway answers can be kept for the case. (W-1, W-2, W-3)
5. **One touch language.** Every surface presses the same way (90 ms dim, 3% shrink on cards), every answer in a sheet
   ticks, a hold shows its own progress, and every commitment ends in a toast with Undo. Small, cheap, and the thing
   people feel first. (T-4, T-5, C-7)

## 9. Build order for the sessions

| Order | Unit | Contains | Why here |
|---|---|---|---|
| 1 | Touch language | T-4, C-7, tco-13 | Small, touches the kit once, every later unit inherits it |
| 2 | Capture read | C-3, C-2, C-6, C-5 | Highest value per day of work; C-3 first because C-2 sits on a stable read |
| 3 | Capture anatomy | C-4, C-8, C-1 | Needs the owner's answer on the Crisis fill and a device check of Paste on Today |
| 4 | Today | T-2, T-3, T-1, T-6, T-5, T-7 | Hero and week module first as components in `/catalogue`, then the layout |
| 5 | First minute | O-1, O-2, O-3, O-5 | Depends on T-7 and C-2 |
| 6 | Workspace kit | W-1, W-3, W-2 | Kit pieces first, one page per commit |

Each unit keeps the existing gates: largest text on SE and Pro Max, dark, OR-dim, increased contrast, glove mode,
Reduce Motion instant, no haptic on crisis pages, surface budgets not raised.

Questions for the owner (they belong in `ops/OWNER-REVIEW.md` when a session picks this up):
1. Capture's Crisis on the native sheet: filled (as now, pinned by a test) or the rose-tint capsule used in every
   stack bar? If nothing is decided, it stays filled.
2. Preferences as a header symbol on Today instead of the foot button? If nothing is decided, it stays at the foot.
3. Keep airway answers for the open case and offer "Add to case notes"? If nothing is decided, they stay unsaved.
