# Audit: Log, Progress, weekly review and ACGME filing (area "log-progress-filing")

Date: 24 Dec 2026. Read-only audit of branch `claude/ultracode-s6` at `9226b725`. No repository file was changed.

Where this report is: plan mode allowed one writable file, so the full report is here and not at
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/audit-log-progress-filing.md`. One `mkdir -p` of that
scratchpad folder ran before the plan-mode notice arrived; the folder is empty.

All paths are relative to `/Users/viren/Developer/Gas-TestFlight/` unless they start with `/`.

## One-screen summary

- The area is correct, careful and complete in function. It is not yet a designed logbook. The Log tab does not show the
  log (it is folded behind "Logged (139)"), Progress is 25 or more identical bordered cards with two buttons each, and
  the filing screen is one long column of notices and same-weight buttons around an inline web view.
- Motion is almost absent here: every reveal is a 160 ms opacity fade, bars and the ring are drawn at their final value,
  the segmented thumb jumps, swipes give no feedback until release.
- The two moments that should feel best, "logged" and "filed after read-back", are a white toast with text links and a
  small green card on an empty page.
- Largest text: the first screen of Log and of Weekly review is only a title and chrome.
- Biggest wins, in order: (1) an always-open, month-sectioned Logged list with search and native row actions; (2) a
  Progress board of rows with a pace tick on each bar and one detail screen; (3) a filing screen with a four-step rail,
  the ACGME page in its own pane and a designed read-back moment; (4) a log receipt that animates the minimums it moved;
  (5) a native More menu, animated segmented thumb and a floating primary.
- Not verified: no native screenshot of Progress exists (`scratch/ultracode/s6/shots/native/s7/progress.png` shows the
  Touch ID prompt, not Progress); the live filing flow was judged from code and from one native shot of the held state;
  Apple HIG pages could not be read by the fetch tool this session, so no HIG wording is quoted.

## 1. What was looked at

Screenshots opened (30), all synthetic:

| What | Files |
|---|---|
| Log, native, Pro, light | `scratch/ultracode/s5/native/end/pro_light_default_log.png` |
| Log, native, SE, dark | `scratch/ultracode/s5/native/end/se_dark_default_log.png` |
| Log, native, SE, largest text | `scratch/ultracode/s5/native/end/se_light_largest_log.png` |
| Wrap up sheet, native, dark, empty | `scratch/ultracode/s5/native/end/pro_dark_default_log?wrap=1.png` |
| Log, native, 24 Dec, with backup line | `scratch/ultracode/s10/shots/c-log.png` |
| Log, held case | `scratch/ultracode/s6/shots/native/held-log-se.png` |
| Filing, held case, native SE | `scratch/ultracode/s6/shots/native/held-file-se.png` |
| Filing, web copy-fields | `ops/review-pack/screens/file-id__promax__light.png` |
| Filing, filed state (web, 440 wide) | `scratch/ultracode/s5/bash/senior/filed.png` |
| Progress (web, 440 wide) | `scratch/ultracode/s5/bash/senior/tofin-progress.png` |
| Logged list open, 520 cases (web) | `scratch/ultracode/s5/bash/senior/years.png` |
| Receipt, single and tally (web) | `scratch/ultracode/s5/bash2/review-s5-p/t3-receipt.png`, `t4-tally.png` |
| Wrap up with cases (web) | `scratch/ultracode/s5/bash2/senior/b-wrap.png` |
| Quick Log sheet at largest text (web strip) | `scratch/ultracode/s5/bash2/large/o_quick375.png` |
| Weekly review, native | `scratch/ultracode/s5/native/end/pro_light_default_weekly-review.png`, `pro_dark_default_weekly-review.png`, `se_dark_largest_weekly-review.png`, `scratch/ultracode/s10/shots/review.png` |
| Web export of HEAD | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/log__promax__light.png`, `log-new-case__se__light.png`, `log-new-case__promax__dark.png`, `log-rotations__promax__light.png`, `log-rotations__se__dark.png` |
| Today entry points | `scratch/ultracode/s10/shots/u2.png`, `sheet-f.png` |
| Wrong-content shots (noted) | `scratch/ultracode/s6/shots/native/s7/progress.png`, `sheet1.png` (Touch ID prompt) |

Code read: `expo/app/(tabs)/log/index.tsx`, `new-case.tsx` (outline), `rotations.tsx` (outline), `expo/app/weekly-review.tsx`,
`expo/app/file/[id].tsx` (lines 180-222, 340-445, 930-1303), `expo/features/LogFlow.tsx`, `CaseList.tsx`,
`CaseImport.tsx` (outline), `ExportCases.tsx` (outline), `LogNotices.tsx` (outline), `expo/features/log/ProgressView.tsx`,
`MinimumCard.tsx`, `QuickLog.tsx`, `QuickLogSheet.tsx`, `Receipt.tsx`, `LogLists.tsx`, `Shortcuts.tsx`, `WrapUp.tsx`,
`YearInGas.tsx`, `BackupNudge.tsx`, `expo/features/filing/MatchCardView.tsx`, `AcgmeTab.tsx` (outline),
`expo/components/flow/CaseCard.tsx`, `SwipeRow.tsx`, `expo/components/ui/Segmented.tsx`, `Toast.tsx`,
`PressableScale.tsx`, `Appear.tsx`, `clinical.tsx` (Progress), `expo/features/today/TodayCharts.tsx` (PaceRing),
`expo/services/haptics.ts`, `expo/utils/hapticRules.ts`, `ops/prompts/ULTRACODE-PROGRAM.md` §3.

## 2. Flows walked (taps, reading load, dead time)

| Flow | Steps today | Taps | Friction |
|---|---|---|---|
| Repeat the last case | Log tab, scroll to Shortcuts, "Same as last case", Save in sheet | 2 plus a scroll | Shortcuts are below the fold on every phone once one case is ready to file (`se_dark_default_log.png`: the row is cut by the footer) |
| Log an own template at once | Press and hold its chip | 1 hold | No visible sign that holding does anything; the hint is VoiceOver only (`Shortcuts.tsx:74-76`) |
| Log 3 copies | "Copies of the last case", pick 3, "Log 3 like last case" | 3 | The count row looks like a disclosure, then opens a grid of numbered buttons (`Shortcuts.tsx:139-171`) |
| See what a case was | Log, "Logged (139)", scroll, tap card | 2 plus scroll | The log is closed by default (`CaseList.tsx:76-77, 157-165`); no search; 30 at a time behind "Show more cases" (`CaseList.tsx:131, 246-252`) |
| File one ready case | Tap the Ready card, (first time: sign in, open the form, "This is the case entry form"), "Submit in Gas", then the list check, "Next ready case" | 2 at best, 5 or more the first time | "ACGME's page can take up to a minute to answer" is body text, no progress (`file/[id].tsx:1130`); "Checking the form and filling it…" is text only (`:1044-1046`) |
| Find cases for a deficit | Progress, scroll to the minimum, "Find cases", starter row, Save | 4 plus scroll | Deficits are first, but each card is about 190 pt tall, so one fits on the first screen (`tofin-progress.png`) |
| Export | "⋯", "Export cases" accordion, "Export CSV" | 3 | The menu is an inline card of nine same-weight controls (`log/index.tsx:69-95`) |
| Weekly review | Today card, read, "File ready cases on ACGME (n)" | 2 | Works. Past weeks cannot be opened |

## 3. Scores (1 to 5; 3 or below is a must-fix in the program's rubric)

| Line | Score | Why |
|---|---|---|
| Hierarchy | 3 | One teal primary holds, but the Ready card, the Logged row, the backup line, the shortcuts and the template chips all carry the same weight; Progress has no hero beyond a 13 pt summary line |
| Typography | 3 | Roles exist; section labels are bold body with counts in parentheses, the numerals on Progress are good, paceLine is a five-part middot sentence at 13 pt |
| Colour | 4 | Disciplined. Leaks: system-red tab badge on Log; rose tone on a non-crisis match row; every bar is slate so status lives only in words |
| Native feel | 3 | Native tabs and headers are in; inside the screen: a "⋯" text glyph button, an inline menu card, a hand-built segmented control with no thumb travel, an opaque footer slab over a floating glass tab bar, a web view boxed inside a scroll view |
| Motion | 2 | Opacity fades only; nothing in this area "explains" (rule 7): no fill, no count, no thumb travel, no row leaving |
| States | 3 | Weekly review has skeletons; filing, Progress and the detailed form load as text ("Loading…", "Please wait."); empty Log is two lines of text |
| Craft | 3 | Largest text is safe but the first screen is empty of content; border and fill together on case cards; rails with no progress |
| Delight | 2 | The log receipt and the read-back are the product's payoff and are the plainest surfaces in the area |

## 4. Per screen

### 4.1 Log tab, Cases (`expo/app/(tabs)/log/index.tsx`)

Works:
- One filled teal, pinned in thumb reach (`index.tsx:102-110`); the receipt and Undo sit above it and survive scrolling
  (`QuickLog.tsx:175-184`).
- List order is right: to confirm, held, Ready to file, Logged (`CaseList.tsx:135-143`).
- Ready to file is capped at three (D-121) so a long queue does not bury the page (`LogLists.tsx:21`).
- Delete goes to a 30-day trash with Undo (`CaseList.tsx:94-109`).

Does not work:
1. The log is hidden. "Logged (139)" is a closed disclosure row (`CaseList.tsx:157-165`). On the first screen a resident
   sees one card, one closed row and a paragraph about backups (`c-log.png`). A logbook's main view should be the list.
2. Opened, the list is the weakest view in the area (`scratch/ultracode/s5/bash/senior/years.png`): a wrapping row of
   filter chips, then for each case a bordered card, a tag line, and two full-width-ish bordered buttons whose labels
   are machine IDs ("Repeat G-5ZSL2", "Delete G-5ZSL2") (`CaseList.tsx:222-243`). With 520 cases that is over a thousand
   identical buttons. It is drawn with `.map` inside the screen's scroll view, 30 at a time (`CaseList.tsx:179`).
3. No search and no date grouping. The only filter is private tags (`CaseList.tsx:168-173`).
4. The Ready card looks like every other card and names its action in 13 pt grey: "Next: file on ACGME"
   (`pro_light_default_log.png`). With one ready case there is no file control at all (`LogLists.tsx:231-237`). The red
   tab badge says "1 thing to do"; the screen does not point at it.
5. Each card draws a rail with `done={0} total={0}` (`LogLists.tsx:43-44`, `CaseList.tsx:202-203`): a progress rail
   with no progress is decoration, and it is the same slate bar on every card.
6. Case cards on Log have a hairline border and a surface fill (`CaseCard.tsx:115-117`); rule 2 asks for one. In dark
   (`se_dark_default_log.png`) the outlined card beside the fill-only "Logged" row shows the two styles side by side.
7. "⋯" is a text glyph in a bordered square (`index.tsx:61-67`), a named anti-pattern (glyph controls). It opens an
   inline `Card` holding four buttons and three accordions (`index.tsx:69-95`): card inside card, and "Export, import &
   backups" (to `/about`) duplicates the Export and Import accordions right under it.
8. The segmented control is hand-built; the selected thumb changes by swapping `backgroundColor` (`Segmented.tsx:95`),
   so it jumps, and there is no selection haptic. Switching unmounts one view and mounts the other
   (`index.tsx:97-129`) with no transition, and scroll position is lost.
9. The pinned footer is an opaque bar with a top hairline stacked on the floating glass tab bar
   (`pro_light_default_log.png`, bottom 400 px): two bars. On the SE it cuts the first shortcut mid-line
   (`se_dark_default_log.png`).
10. The backup line is two paragraphs of body text and two bordered buttons on the page background, between Logged and
    Shortcuts (`BackupNudge.tsx:33-55`, `log__promax__light.png`). It reads as stray copy and pushes Shortcuts down.
11. Shortcuts: "Same as last case · General · 3 to <12 years · ASA 1" wraps to two lines; "Copies of the last case × 1"
    is a stepper dressed as a disclosure; template chips, "Save the last case as a template" and "Manage your templates"
    are three more bordered shapes (`Shortcuts.tsx:120-197`).
12. Largest text on the SE: the whole first screen is the title on two lines, the stacked segmented control, "⋯" and the
    footer; no case is visible (`se_light_largest_log.png`).
13. The title "Resident case log" is three words on a tab named Log.
14. The tab badge is system red (`pro_light_default_log.png`). Red is for crisis and destructive actions (D-60). Where
    the badge colour is set was not found in `expo/app/(tabs)/_layout.tsx`; not verified.
15. Empty state is "Logged / Cases you log appear here, newest first." (`CaseList.tsx:146-150`): correct and bare.

Proposals:

**P1. Logged becomes the page: an always-open, month-sectioned list.** Impact 5, effort L.
- Component: `LogList` (new, `features/log/`), a `SectionList` that is the Log tab's scroller; today's header parts
  (notices, Wrap up row, filing queue) are its `ListHeaderComponent`. The `Screen`'s own scroll view must give way on
  this route; that is the cost.
- Section header: sticky, "December 2026" in a section-header role (15/20, 600, muted) with the month's count at the
  trailing edge in tabular numerals.
- Row (`LogRow`, 60 pt min, 76 pt with a second line): leading 28 pt status glyph in slate (see P3), title 17/22 600,
  one facts line 15/20 muted ("General · ASA 2 · 12 to <65"), trailing day "Tue 22" 15/20 tabular muted. Hairline
  separators inset to the text. One surface per month (rule 2: fill, no border).
- Actions: a tap opens what the case needs next, as now (`logListsModel.openTarget`). Row actions move off the page:
  swipe (P4) plus a trailing 44 pt "more" icon button that opens the system action sheet (React Native's
  `ActionSheetIOS`) with Repeat, Edit, Delete. That keeps the rule that every swipe action is also reachable by a tap
  (the comment at `CaseList.tsx:6-7`, B-10). Labels say "Repeat", not "Repeat G-5ZSL2"; the ID stays in the
  accessibility label.
- Search: a search field at the top of the list (procedure label, attending, site, technique, age band, case ID), with
  the tag filter as a second scope row. A native header search bar is the better form; whether expo-router 58 exposes
  it on this stack was not verified.
- Paging: `SectionList` windowing replaces "Show more cases (30 of 139 shown)".
- States: skeleton of one header and five rows while the store loads; empty state per P9; a search with no result says
  "No case matches" with a Clear button.
- Motion: none on scroll. A new case's row fades and rises 6 pt into place once (`Rise`, 160 ms) when the tab is next
  seen; Reduce Motion instant.
- Keeps: D-121 (Ready to file still shows three), D-61 (measure the tab-root budget before and after; the list adds
  words to the first screen, so record the number), D-07.

**P2. A filing queue, not three more cards.** Impact 5, effort M.
- One grouped surface titled "Ready to file" with the count in the numeral role at the trailing edge, and a tinted
  text button "File" beside it (not filled: "Log a case" stays the one primary). The button is there from one case, not
  from two.
- Rows are compact (`LogRow`), three shown, then "Show all 45" as the last row of the same surface.
- "To confirm on ACGME" and "Check your ACGME list first" become the same grouped surface with a caution glyph and
  their own header; today they are separate stacks of large cards.
- Swipe right on a ready row: "File" (opens `/file/[id]`).
- Evidence: `LogLists.tsx:193-240`, `pro_light_default_log.png`, `years.png`.

**P3. A status glyph instead of the empty rail.** Impact 3, effort S.
- Slate SF Symbols on iOS (Lucide on web), 22 pt in a 28 pt box: to finish = `exclamationmark.circle` in the caution
  ink (as the owed line already is); ready = `tray.and.arrow.up`; awaiting read-back = `clock`; held =
  `questionmark.circle`; filed = `checkmark.seal`; changed since filing = `pencil.circle`. Names to be checked against
  the app's icon map (`components/ui/icons.ts`); not verified.
- Colour stays slate (rule 4: categories by icon). The rail stays on Today and Plan where it carries real progress.
- Evidence: `LogLists.tsx:43-44`, `CaseCard.tsx:125-127`.

**P4. Swipe rows that answer the finger.** Impact 4, effort M.
- Today: the row slides, a label fades in, and the action runs on release; nothing marks the threshold
  (`SwipeRow.tsx:47-55, 61-66`); the row then snaps back even after Delete (`:51`).
- Spec (`Animated` and `PanResponder` only): the panel shows an icon over a label. At the threshold the panel fill
  goes from the tone's tint to its ink with white text (two stacked layers cross-faded, opacity is native-driver
  safe), the icon scales 1 to 1.15 with `Animated.spring` (tension 300, friction 18), and one light impact plays. Going
  back under the threshold reverses it with no second haptic. On release past the threshold for Delete, the row
  translates out over 200 ms ease-in, then the list closes the gap (`LayoutAnimation` preset, 200 ms, guarded by
  `useReducedMotion`; `tests/reduced-motion.test.ts:38` already polices this). Under the threshold it springs home.
- Haptic: add `swipeArmed: "light"` to `utils/hapticRules.ts`. No haptic on crisis pages is untouched (not used there).
- React Native's docs confirm `spring`, `stagger`, `sequence`, `parallel` on `Animated`
  (https://reactnative.dev/docs/animated) and that the native driver covers transform and opacity but not layout
  (https://reactnative.dev/docs/animations).

**P5. More becomes a native menu.** Impact 4, effort S to M.
- Replace the "⋯" square and the inline card with an `ellipsis.circle` item in the native header, beside the gear,
  opening a menu: Tonight's board, Rotation schedule, Detailed form, Import, Export and backup, Older log. Floor that
  needs nothing new: `ActionSheetIOS.showActionSheetWithOptions` on iOS and the current sheet on web. A true pull-down
  menu from a header bar item depends on what react-native-screens 4.31 exposes through expo-router 58; not verified.
- Export, Import and Older log stop being accordions inside a card and open the Data screen (P17).
- The segmented control then takes the full width, which also fixes the stacked layout at largest text
  (`se_light_largest_log.png`).
- Evidence: `index.tsx:47-96`.

**P6. Segmented control with a travelling thumb.** Impact 3, effort S.
- One absolutely positioned thumb behind the labels; `translateX` animated over 200 ms, `Easing.out(Easing.cubic)`,
  native driver; the label weight change stays. Selection haptic on change (`answerChosen` kind "selection" exists).
  The two views cross-fade 160 ms; keep both mounted so each keeps its scroll offset. Reduce Motion: instant.
- When stacked (largest text) the thumb moves on Y.
- Evidence: `Segmented.tsx:76-111`, `index.tsx:97-129`.

**P7. A floating primary instead of a footer slab.** Impact 3, effort M.
- The "Log a case" button floats 12 pt above the tab bar as a full-width control with the kit's one floating shadow
  (`Toast.tsx:11`), no hairline and no opaque band; content scrolls under it and fades through a 24 pt gradient of the
  page colour. The receipt floats above it in the same stack.
- A glass backing (iOS 26 material) would need a native module that is not in `expo/package.json`
  (`expo-glass-effect` and `expo-blur` are absent); adding one means a new TestFlight build. Not required for this
  proposal.
- Applies to every `ScreenFooter` on a tab root; verify glove mode and largest text.
- Evidence: `pro_light_default_log.png`, `se_dark_default_log.png`, `components/ui/index.tsx:80, 502-518`.

**P8. Shortcuts as a quick-log tray with hold-to-log.** Impact 4, effort M.
- One horizontal row of tiles (140 by 72 pt, surface fill, 12 pt radius): "Same as last", "Usual for <rotation>", own
  templates, starters, and a last "New template" tile. Each tile: name 15/20 600, facts 13/18 muted on one line.
- Tap opens the confirm sheet (as now). Press and hold on a complete tile logs it: a teal fill sweeps the tile from the
  leading edge over 450 ms (`scaleX` from the leading edge, linear); release before the end cancels and the fill
  retreats in 120 ms; at the end the success haptic plays (`caseSaved`) and the receipt appears. A starter that lacks
  ASA or age opens the sheet instead (D-121) and shows no fill.
- A one-time coach line under the tray, "Hold a template to log it at once", shown until the first hold.
- Copies: the "Copies" row goes. Hold on "Same as last" opens the action sheet "Log 2", "Log 3", "Log 5", "Other…";
  the tally grid stays reachable from "Other…".
- "Save the last case as a template" is the "New template" tile; "Manage your templates" is an Edit row in More.
- Evidence: `Shortcuts.tsx:59-200`, `QuickLog.tsx:213-238`.

**P9. A designed empty Log.** Impact 3, effort S.
- A 120 pt line drawing in the `PlanArt` style (a logbook page with three rows filling), one sentence ("Log a case and
  it is here, ready to file."), and nothing else: the pinned primary is the one action (rule 9).
- Evidence: `CaseList.tsx:146-150`.

**P10. The backup line as one quiet banner row.** Impact 2, effort S.
- A single row in a grouped surface: icon, "139 cases, no backup yet", detail "iCloud backups leave cases out", a
  tinted text button "Back up" and a close cross. Place it under the list header, not between Logged and Shortcuts.
  Words unchanged in meaning; check against `ops/design/MICROCOPY.md`.
- Evidence: `BackupNudge.tsx:33-55`.

**P11. Section labels and the title.** Impact 2, effort S.
- A section-header role for "Ready to file", "To finish", "Shortcuts", with counts as trailing tabular numerals
  instead of "(1)". Title "Log" with a subtitle that carries state: "139 cases · 1 to file" (rule 8 budget: fewer
  words than now). The title string lives in `content/onboarding` (`logView`).
- Evidence: `LogLists.tsx:74, 151, 172, 213`, `QuickLog.tsx:218`.

**P12. Tab badge colour.** Impact 2, effort S. Make the Log badge slate or teal, not system red; needs the native tabs
API to allow it (not verified). Decision touched: D-60 (it supports the change).

### 4.2 The moment of logging: receipt, Quick Log sheet, LogFlow, Wrap up

Works:
- Undo is always present and outlives scrolling; the count line says what moved ("187 → 190 of 100")
  (`Receipt.tsx:56-75`, `t4-tally.png`).
- LogFlow asks only what is owed, one card at a time, with a selection tick per answer (`LogFlow.tsx:113-118`) and a
  success haptic on save (`:173`).
- "Log and file now" beside the primary (`LogFlow.tsx:261-283`).

Does not work:
1. The receipt leads with the machine label: "Saved G-XZ5MM · General · 12 to <65 years · ASA 2"
   (`Receipt.tsx:63`, `t3-receipt.png`). The procedure is what the resident recognises.
2. The count line is a sentence of arrows and middots in body text (`t4-tally.png`). It is the best data on the screen
   and is drawn as prose.
3. The toast fades in over 160 ms and that is all (`Toast.tsx:67-71`).
4. Wrap up is a hand-built sheet with "Close", "Expand" and "Crisis" as header text buttons
   (`pro_dark_default_log?wrap=1.png`, `WrapUp.tsx:342-356`, `nativeSheet={false}`). "Expand" as a word is not how a
   sheet grows on iOS; a grabber and detents are.
5. Wrap up's voice: "Owes nothing." under each ready case (`WrapUp.tsx:242`, `b-wrap.png`). A senior resident would say
   "Ready".
6. Quick Log sheet at largest text is a long column of chip groups; the save button is far below
   (`o_quick375.png`). "Case date (YYYY-MM-DD)" is a typed ISO field (`QuickLogSheet.tsx:236-240`), a named
   anti-pattern.
7. Answer chips in To finish are `Button subtle` (`LogLists.tsx:89-96`), the same shape as every secondary button.

Proposals:

**P13. The log receipt, redesigned (signature moment 1).** Impact 5, effort M.
- Component: `LogReceipt` replaces the toast body for a save (the `Toast` stays for delete and notes).
- Layout: leading 28 pt check in a teal-tint circle; title "Logged · Tonsillectomy" 17/22 600; under it up to two
  "minimum movers": name 13/18 muted, a 4 pt bar, and "187 → 190 / 100" in tabular numerals; if more moved, "+2 more"
  opens Progress. Trailing column: "Undo" and, when it can be filed, "File" as tinted text buttons. Close cross kept.
- Motion: the receipt rises 8 pt and fades in over 200 ms ease-out; the check scales 0.6 to 1 with
  `Animated.spring`; each bar fills from the old share to the new over `metrics.motion.fillMs` (240 ms) ease-out,
  staggered 60 ms (`Animated.stagger`); the trailing number steps through the integers over the same 240 ms (a
  listener on the animated value setting text, at most 6 steps). After 6 s the movers fold away (200 ms) and the title,
  Undo and File stay until closed or the tab is left, as now (`QuickLog.tsx:41`). Nothing loops. Reduce Motion: final
  state at once.
- Bar width is layout; animate `scaleX` on a full-width fill anchored at the leading edge so the native driver can run
  it. `transformOrigin` support in React Native 0.88 was not verified; the fallback is a translateX of a clipped fill.
- Haptic: success, already played by the save (`LogFlow.tsx:173`); none added.
- A milestone (`reachedBy`, `Receipt.tsx:60`) gets one extra line with a `checkmark.seal` and the sentence it has now,
  and the bar draws full. No confetti.
- Largest text: the movers go under the title and only Undo stays pinned, as today's split does
  (`QuickLog.tsx:157`).
- Student role: no movers (`Receipt.tsx:56`).

**P14. Wrap up as a native form sheet.** Impact 3, effort M. Use the route-level iOS form sheet the Capture and Log
sheets already use (`CaseEditorSheet.tsx:119-131`, `nativeSheet`), medium and large detents, grabber, no "Expand"
word. Copy: "Ready" for "Owes nothing."; "Ready. Logged when you tap Log." Evidence above.

**P15. A real answer chip.** Impact 2, effort S. One `AnswerChip` (pill radius, tint when chosen, 48 pt target, 64 in
glove mode) for To finish, Wrap up and FinishChips, so an answer never looks like a navigation button. The kit has
`Chip.tsx`; check whether it already fits before adding a component.

**P16. Dates are picked, not typed.** Impact 3, effort M. Replace "Case date (YYYY-MM-DD)", "Academic year starts
(YYYY-MM-DD)", "Starts", "Ends" with a date control. No date-picker module is in `expo/package.json`; adding
`@react-native-community/datetimepicker` is a native change and needs a new TestFlight build. Without it: a month grid
built in the kit (7 columns, 44 pt cells), shown in a sheet. Evidence: `QuickLogSheet.tsx:236-240`,
`rotations.tsx:103, 163-164`, `log-rotations__promax__light.png`.

### 4.3 Progress (`features/log/ProgressView.tsx`, `MinimumCard.tsx`)

Works:
- Deficits first, grouped Behind, Not known, On pace, Met (`ProgressView.tsx:271-285`).
- Honest about what the counts are (`:212-216`, `:233`), and about cases that do not count yet (D-88, `:242-244`).
- "Find cases" ties a deficit to starters and case setups (`MinimumCard.tsx:85-117`). That is a real feature few
  logbooks have.
- The numerals on each bar are in the numeral role (`clinical.tsx:442-444`).

Does not work:
1. No hero. The panel title is "0 recorded cases" with a 13 pt summary of up to six middot-joined counts
   (`ProgressView.tsx:171-203`). The question "am I on track to graduate?" is answered in small grey text.
2. Box soup. Every minimum is a bordered card with a bar, a long line and two bordered buttons, "Find cases" and "Set
   my target" (`MinimumCard.tsx:54-80`). About 25 minimums means about 50 identical buttons. One card fits on the first
   screen (`tofin-progress.png`).
3. `paceLine` packs status, expectation, forecast, need per month, this year's count and the ACGME section number into
   one 13 pt line (`MinimumCard.tsx:120-141`), for example "Behind by 3 (expected 12 by today) · forecast 18 at this
   rate · 0.8 a month to reach the minimum · this year 4 · ACGME PR 4.4.c.5.a".
4. Every bar is the same slate and has no mark for where the resident should be today, so behind and on pace look
   alike until the line is read (`clinical.tsx:446-457`). `r.expected` is already computed.
5. Bars and the ring are drawn at their value; nothing fills (`TodayCharts.tsx:28-60`, `clinical.tsx:455-456`).
6. Above the first minimum sit a panel, a disclosure row, a "starting totals" entry, a heading, sometimes a caution
   notice and a meta line "Residency 1 Jul 2024 to 1 Jul 2027 · 82% through · deficits first" (`:171-270`).
7. Loading is a dash: "— recorded cases" and an empty panel (`:176, 182`). No skeleton.
8. Year in Gas: a tap picks a day and the sentence under the buttons changes, but the picked mark is not drawn
   differently (two paths only, `YearInGas.tsx:89-92`), so the chart does not show what is selected. "Earlier" and
   "Later" are two bordered buttons.
9. The section heading "Experience progress & requirements" is long enough to need its own scale cap (`:240`).
10. No native screenshot of Progress exists, so dark, largest text and the real fonts were not seen. Recommended first
    step for the builder: capture it.

Proposals:

**P18. Progress board: a hero and rows (the area's main redesign).** Impact 5, effort L.
- Hero (`ProgressHero`): a 112 pt ring (10 pt stroke, slate track, teal arc) with "18" in the large numeral role and
  "of 27 met" under it inside the ring; beside it three stat rows, each a numeral and a word: "4 behind", "5 on
  pace", "18 met". A stat is a button that scrolls to its group. Under the hero one sentence at 15 pt: "Furthest
  behind: Noncardiac thoracic, Pediatric under 3 months." (exists at `:207-209`).
  Teal on the ring is a borderline use of "teal is the action" (D-60); the ring is already teal on Today
  (`TodayCharts.tsx:49`), so this follows what ships. If the owner wants teal strictly for controls, the arc goes
  slate ink. Needs owner decision only if changed: D-60.
- Rows (`MinimumRow`) in grouped surfaces by standing, replacing cards: title 17/22 600 with "12 / 20" trailing in
  tabular numerals (unit "/ 20" in the lighter weight, rule 3); a 6 pt bar; one status line 13/18: "Behind by 3 ·
  needs 0.8 a month" or "On pace" or "Met". A chevron. 76 pt tall, so five or six fit on a first screen instead of
  one.
- Pace tick: a 2 pt by 12 pt mark on the bar at `expected / end`, in the text colour. Fill short of the tick is
  behind; at or past it is on pace. A legend line under the hero: "The mark is where the pace expects you today."
  Spoken value adds "expected 12 by today". No new colour is needed, which keeps D-60.
- Detail (`/log/minimum/[id]`, a pushed screen): the bar at full width, then a grouped list: Expected by today,
  Forecast at this rate, Needed per month, This academic year, From ACGME (if any), ACGME PR section (the citation,
  with the existing `CitationPanel`), then "What fills it" (today's `WhatFills`), then "Your target"
  (`TargetControl`). Everything in today's `paceLine` survives; nothing is deleted, it is one tap away. This is a
  progress page, not a drug page, so D-86 does not apply.
- Motion: on first appearance the ring's arc draws from 0 to its share over 600 ms `Easing.out(Easing.cubic)`
  (animate `strokeDashoffset` on an `Animated.createAnimatedComponent(Circle)`, JS driver; react-native-svg 15.16 is
  installed), the centre numeral steps up over the same time, and the first eight bars fill over 240 ms staggered
  40 ms (rule 7: "the rail fills"). Once per visit, not on every re-render. Reduce Motion: drawn at value.
- States: skeleton hero (ring outline and three bars) and five skeleton rows while `known` is false; the unread
  messages (`NOT_COUNTED`, `TARGETS_UNREAD`) stay as they are.
- Order above the list: hero, "Pace and forecast" setup card only when no residency start, the caution about cases
  not counted yet, then the groups. "What these counts are, and are not", starting totals and the bar key move to the
  end of the list with the citation. The standing notice's words are unchanged (S-059).
- Largest text: rows stack the count under the title, as `CaseCard` does from scale 1.6.
- Evidence: `ProgressView.tsx:141-168, 171-287`, `MinimumCard.tsx:54-141`, `tofin-progress.png`.

**P19. Year in Gas you can scrub.** Impact 3, effort M.
- Draw the picked day as a third path in the accent ink, 2 pt wider (`YearInGas.tsx:89-92`).
- Drag across the chart to move the pick (`PanResponder`); a selection tick on each new day that has a case. "Earlier"
  and "Later" become two icon buttons (chevrons, 48 pt) at the ends of the read-out line; they stay for VoiceOver and
  for people who cannot drag.
- Month totals at the trailing edge of each line in tabular numerals.
- Marks draw in by month over 30 ms each on first appearance (opacity per row); Reduce Motion instant.

**P20. Insights under Progress (new function).** Impact 3, effort M. A third group after the minimums: cases per
week for the last 12 weeks (bars), technique mix (general, neuraxial, regional, MAC) and ASA class mix as one stacked
bar each with a legend of numerals, age bands. All from the stores already read here. Slate tints only. Each chart has
a one-sentence summary above it and a spoken label, as Weekly review's bars do (`weekly-review.tsx:252-256`).

### 4.4 Weekly review (`expo/app/weekly-review.tsx`)

Works:
- The best-composed screen in the area: grouped sections with a fill and no border (`:129-136`), numerals at the
  trailing edge in tabular figures (`:56-78`), skeletons that keep the loaded shape (`:341-352`), an action that names
  its count.
- Bars have a spoken sentence (`:252-256`).

Does not work:
1. The chart is 44 pt tall with no values, no mark for today, and future days drawn the same as empty past days
   (`pro_light_default_weekly-review.png`, taken on a Tuesday: Wednesday to Sunday look like zeros).
2. "1 logged this week" puts the number inside a heading string (`:242`), not in the numeral role; "3 last week (-2)"
   uses a hyphen in brackets.
3. Inside one section: a filled teal button and a bordered button stacked (`:329-339`), with a line of explanation
   between the rows and the buttons.
4. One week only; no way back to earlier weeks.
5. Largest text on the SE: the title on two lines and the subtitle on three fill the whole first screen
   (`se_dark_largest_weekly-review.png`). The subtitle is "Week of Mon 21 Dec to Sun 27 Dec".
6. Bars are drawn at height; nothing grows.
7. It is a dashboard. A weekly review is a small ritual with an end: finish what is owed, file what is ready, look at
   the pace. The screen has all three and no sense of being done.

Proposals:

**P21. A better week chart.** Impact 3, effort S. 72 pt tall; the count above each non-zero bar (12 pt tabular);
last week as a thin outline bar behind each day; today's letter in the text colour and bold, future days with no
baseline mark; bars grow from the baseline over 240 ms staggered 40 ms. Headline: numeral "1" in the large numeral
role with "logged this week" beside it, and "2 fewer than last week" under it.

**P22. Week paging.** Impact 3, effort M. Chevrons either side of the date range, or a horizontal swipe, to earlier
weeks; "This week" returns. Subtitle shortened to "21 to 27 Dec" and capped at one accessibility step so it stays on
one line.

**P23. The review as three steps with an end (big idea).** Impact 4, effort M. Keep the page; add a three-part rail
at the top: Finish (n), File (n), Pace. Each part scrolls to its section and shows a check when its count is zero.
When Finish and File are both zero the header line reads "This week is logged and filed." with the `checkmark.seal`
and a light haptic the first time it becomes true that week. "Open the case log" becomes a plain chevron row.

### 4.5 ACGME filing (`expo/app/file/[id].tsx`, `features/filing/*`)

Works:
- The safety model is strict and visible in the code: Submit only when every field matches (`MatchCardView.tsx:170`),
  filed only after read-back (`file/[id].tsx:1171-1199`), "Gas will not resend it" on an uncertain submit (`:1113-1119`),
  Stop after this case in a run (`:965-969`).
- Mismatches first, matches folded (`MatchCardView.tsx:134-169`); "Show me" scrolls ACGME's page to the field.
- Submit is pinned (`:173-189`); success haptic on filed (`file/[id].tsx:468`), warning on a real mismatch (`:654`).

Does not work:
1. No sense of place. The steps (sign in, fill, review, submit, read back) are told through a subtitle and a changing
   stack of cards. In the held state the subtitle and the card title say the same thing: "Check your ACGME list
   first" twice (`held-file-se.png`).
2. Same-weight controls. In the open state the page can show "Edit this case", "Already on ACGME", "Hide ACGME's
   page", "Copy the values instead", "Forget the ACGME pages Gas learned", "Forget remembered spellings", all bordered
   full-width buttons (`file/[id].tsx:1201-1267`). Two of them are maintenance.
3. The ACGME page is a 560 pt box inside the scrolling screen (`:1226-1235`, `AcgmeTab.tsx:98`): a scroll inside a
   scroll, and the one place where the app is literally web-like.
4. Loading and waiting are text: "Loading…" (`:199`), "Checking the form and filling it…" (`:1044-1046`), "ACGME's
   page can take up to a minute to answer." (`:1130`), "Submitting…" as a button title (`MatchCardView.tsx:176`),
   "Opening the next ready case…" (`:1183-1185`). Text-only loading is a named anti-pattern.
5. The match card is a column of toned cards, one per field (`MatchCardView.tsx:54-95`). What Gas intends and what the
   page holds are not side by side; the row shows a reason line or the page value.
6. A row to check is drawn in the rose tone (`MatchCardView.tsx:56-61`). Rose and red are for crisis and destructive
   actions (D-60). Whether the owner counts a field mismatch as an error that may be red is not recorded; needs owner
   decision: D-60, or change the tone to amber with a different glyph.
7. The filed state, the product's proof, is a small green-edged card on an empty page: "Filed · ACGME case 50471 /
   Gas found this case on your ACGME list." and a filled button (`filed.png`, `file/[id].tsx:1171-1199`).
8. A batch run shows "progress" as bold text in a blue card (`:958-972`); no bar, no count of done against total
   drawn as numerals.
9. First-time setup is three numbered text lines in a blue card (`:1017-1032`).
10. Web fallback (`file-id__promax__light.png`): one card and one button per field, about ten cards down the page.

Proposals:

**P24. A filing rail and a calmer page.** Impact 5, effort L.
- `FilingRail`, pinned under the header: four steps, "Fill", "Review", "Submit", "Read back". A done step shows a
  check; the current step is teal and bold; later steps are muted. It maps onto `flow.step`: open and checking = Fill;
  filled or unhealthy = Review; submitting = Submit; submitted = Read back; filed = all checked. The connecting line
  fills over 240 ms when a step completes (the Flowline motif, rule 7). The held and by-word states show the rail with
  "Read back" current and a caution glyph.
- Subtitle is the case only: "G-ARAK5 · Tue 22 Dec". The state is the rail.
- One state card under the rail, per step, with one primary. Secondary actions are a grouped list of two rows: "Edit
  this case" and "Already on ACGME".
- Maintenance moves to the header's "more" menu: Copy the values instead, Forget the ACGME pages Gas learned, Forget
  remembered spellings, Show or hide ACGME's page.
- Waiting states: a skeleton for the first load; for "Checking the form and filling it" a row with the system
  activity indicator and the sentence; for the slow page a determinate-looking but honest line: the indicator plus
  "ACGME is answering. This can take up to a minute." and, after 20 s, "Still waiting on ACGME." Nothing loops beyond
  the system spinner.
- Batch run: "Filing 3 of 12" with the two numbers in the numeral role and a 6 pt bar; "Stop after this case" stays.
- Keeps D-13 and D-72: no change to when Submit is offered or to read-back.

**P25. ACGME's page in its own pane.** Impact 4, effort L.
- The web view leaves the scroll view. It lives in a bottom pane with three heights: a 56 pt peek bar ("ACGME ·
  signed in" or "ACGME · sign in needed", with a chevron), half, and full. "Show me" raises it to half and scrolls to
  the field (the script exists, `file/[id].tsx:1074-1078`). When sign-in is needed it opens at full.
- Built with `Animated` and `PanResponder` (height by translateY on a full-height pane, native-driver safe),
  200 ms ease-out between stops, or as a second native sheet if the form-sheet route allows a persistent one; not
  verified.
- The web view must stay mounted while hidden, as now (`AcgmeTab.tsx:98-100`); the session never leaves the device
  (D-13).
- Risk: keyboard handling inside the pane (`useTypingThere.ts` already measures room); test on the SE.

**P26. Match card as a comparison list.** Impact 4, effort M.
- One grouped surface. Header row: the summary sentence and a count pill "9 of 11 match". Each open row: field name
  13 pt muted; two values on one line, "Gas" and "ACGME's page", the differing one in bold; a trailing "Show me" text
  button. Tone by glyph and a 3 pt leading edge, not a filled card. Matching rows fold to "9 matching fields" as now;
  matches Gas did not make stay open (`MatchCardView.tsx:135-137`).
- "Use ACGME's spelling" and "Change in Gas" stay as the row's actions.
- When the page is read again, a row that now matches cross-fades to its check over 160 ms and the pill counts up;
  when all match, the pinned "Submit in Gas" becomes enabled with a light haptic. Add `filingReady: "light"` to
  `hapticRules.ts`.

**P27. The read-back seal (signature moment 2).** Impact 5, effort M.
- On `flow.step === "filed"` (first time for this case): the rail's last step checks; a 72 pt `checkmark.seal` in the
  success tone scales 0.8 to 1 with `Animated.spring` and fades in over 200 ms; title "Filed" in the title role; "ACGME
  case 50471" with the number in tabular numerals; one line "Read back from your ACGME list at 10:24." Then the
  minimum movers from P13 (what this filing confirmed), then the queue: "44 left" with the filled "Next ready case"
  button, or "Nothing else is ready to file." with a row back to Log.
- In a Submit-all run the seal shows for 900 ms before the next case opens; "Stay on this case" remains
  (`file/[id].tsx:1181-1187`).
- Haptic: success, already there (`:468`). Reduce Motion: no scale, no fade.
- Whether expo-symbols can play a symbol effect on the seal (its `animationSpec` prop) was not verified; the spring
  scale needs no such API.
- "Changed since filing" keeps its amber card and never plays the seal.

**P28. First-time setup as a three-step coach.** Impact 3, effort S. The blue card becomes the rail's "Fill" state
with three rows that check themselves: "Sign in on ACGME's page" (checks when a signed-in page loads, if that can be
told; otherwise stays manual), "Open the form for adding a case", "Tap: This is the case entry form". One primary.
Evidence: `file/[id].tsx:1017-1032`.

**P29. Web copy-fields as one list.** Impact 2, effort S. One grouped surface, each row "Case ID · G-BN46Y" with a
trailing copy icon button and a brief "Copied" swap of the icon for 1.2 s, plus "Copy all as text". Evidence:
`file-id__promax__light.png`, `features/filing/CopyFields.tsx`.

### 4.6 Detailed form, rotations, import, export, backup

Does not work:
1. The detailed form opens with "This form saves to your older log. After you save, bring the case into your log to
   file it on ACGME." (`log-new-case__se__light.png`). It explains the app's storage to the resident, and "Log a case"
   here means something different from "Log a case" on the tab.
2. The caution about identifiers takes the top third of the form on every visit; the first field starts at 790 of
   1334 px on the SE (`log-new-case__se__light.png`).
3. Field labels carry rules in brackets: "Age at procedure (completed months; 0 is valid)", "Procedure category (no
   identifying details)" (`log-new-case__promax__dark.png`).
4. Rotations is a plain form: a bold line, an ISO date field, a filled "Add 13 blocks", then two sections of
   paragraphs (`log-rotations__promax__light.png`, `rotations.tsx:83-167`). The year has no picture. The filled teal is
   a setup action many will use once.
5. Import and export are accordions inside the More card (`index.tsx:92-94`); the import review is a long run of cards
   (`CaseImport.tsx:261-380`). Loading states: "Loading case log / Please wait." (`new-case.tsx`, outline lines
   241-242 of the tail).

Proposals:

**P17. A Data screen.** Impact 3, effort M. One pushed screen from More: "Export" (CSV, printable summary, full
backup) as three rows with icons and "Last made 12 Dec"; "Import" (case list, calendar) as rows that open a
three-step sheet: choose, review, done. The review step opens with count pills ("42 to add", "3 already here", "2 not
read") that filter the list below; rows, not cards. The backup reminder (P10) links here. Haptic on import exists
(`caseImported`).

**P30. Detailed form tidy.** Impact 2, effort M. Rename the entry "Add an older case"; drop the storage sentence in
favour of one line under the title, "For cases from before Gas. It joins your log when you bring it in."; rules move
from labels to helper text under the field; the identifiers caution keeps its words and becomes a compact row after
the first save on this phone. The last change touches a privacy notice: needs owner decision: D-07. Loading becomes a
skeleton.

**P31. Rotations with a year strip.** Impact 3, effort M. A 13-segment strip across the top (the current block in
the accent, past blocks filled slate, future outlined) that scrolls the list to a block when tapped; rotation rows
with a slate service icon, name, dates as "1 Jul to 28 Jul"; "Add 13 blocks" becomes the empty state's one action and
a quiet row afterwards; date entry per P16; an empty state with a small line drawing.

## 5. Cross-cutting

| Topic | Finding | Proposal |
|---|---|---|
| Motion | Only `Appear` (opacity 160 ms) and press dimming are used in this area (`Appear.tsx`, `PressableScale.tsx:17-24`). | P4, P6, P13, P18, P21, P24, P27 give seven places where motion explains a change. All use `Animated`; none loops; each honours `useReducedMotion`. |
| Haptics | Used on answers, saves, filed, mismatch, import (`hapticRules.ts:25-44`). Missing on segmented change, swipe threshold, hold-to-log, "ready to submit". | Add `swipeArmed` light, `filingReady` light; reuse `answerChosen` selection for the segmented control. Update `tests/haptics.test.ts`. |
| Press states | `PressableScale` dims to 0.75, cards shrink 3 % (`PressableScale.tsx:17-24`). Rows in new lists should highlight with a fill, as iOS rows do, not dim. | A `pressedFill` on `LogRow` and `MinimumRow`: surface to raised over 90 ms. |
| Loading | Text-only in filing, Progress and the detailed form. | Skeletons with the loaded shape, as Weekly review has (`weekly-review.tsx:341-352`). |
| Largest text | Safe, but first screens hold no content (`se_light_largest_log.png`, `se_dark_largest_weekly-review.png`). | Shorter titles (P11), one-line capped subtitles (P22), More in the header (P5). |
| Density | Log first screen on the SE shows one case (`se_dark_default_log.png`). | P1 and P2 show the queue plus about four logged rows. Record the D-61 budget number before and after. |
| Colour | Red tab badge; rose match row. | P12; P26 with the D-60 question. |
| Copy | "Owes nothing.", "older log" on a form, IDs in button labels, "(-2)". | P14, P30, P1, P21. Check each against `ops/design/MICROCOPY.md`. |

## 6. Big ideas

1. **The Log is a logbook.** Month-sectioned, searchable list as the tab's body, a compact filing queue on top, native
   row actions (P1, P2, P3, P4).
2. **Progress board with a pace tick.** A ring hero, rows not cards, a mark on every bar for where today's pace
   expects the resident, one detail screen per minimum (P18).
3. **Two signature moments.** The log receipt that fills the minimums it moved (P13) and the read-back seal on filing
   (P27). Both reuse one "minimum mover" component.
4. **Filing with a rail and a pane.** Four steps always in view, ACGME's page in its own pane, a side-by-side match
   list (P24, P25, P26).
5. **Hold to log.** A quick-log tray where holding a complete template logs it, with a sweep that shows the hold
   (P8); and a weekly review that ends (P23).

## 7. Suggested order for the builder

| Step | Proposals | Why first | Build needed |
|---|---|---|---|
| 0 | Capture native Progress and filing shots (light, dark, largest, SE and Pro) | No current native evidence exists for either | Dev build |
| 1 | P5, P6, P11, P3, P12 | Small, visible, low risk | Web preview, then dev build |
| 2 | P13, P27 (shared mover), P21 | The moments | Dev build |
| 3 | P18, P19 | Largest visual gain | Dev build |
| 4 | P1, P2, P4 | Largest structural change; touches `Screen` | Dev build; TestFlight batch after |
| 5 | P24, P26, P28, then P25 | Filing; prove on the mock host | Dev build with the mock |
| 6 | P8, P14, P15, P17, P22, P23, P29, P30, P31, P16, P20, P7, P9, P10 | As time allows | P16 with a native picker needs a new TestFlight build |

## 8. Decisions and open points

| Item | Where | Choices | If nothing is decided |
|---|---|---|---|
| Rose tone on a field to check | `features/filing/MatchCardView.tsx:56-61` | (a) amber with a different glyph; (b) keep rose as "error" and record that in D-60 | Build (a) |
| Teal arc on the Progress ring | `features/today/TodayCharts.tsx:49` | (a) keep teal as on Today; (b) slate ink | Keep (a) |
| Compacting the identifiers caution on the detailed form | `expo/app/(tabs)/log/new-case.tsx` | (a) full notice always; (b) compact after first save | Keep (a); needs owner decision: D-07 |
| A native date picker module | `expo/package.json` | (a) add the community picker (new TestFlight build); (b) kit-built month grid | Build (b) |
| Tab-root word budget for Log after P1 | D-61 | Measure and record; do not raise the budget | Record the miss if over |

## 9. Not verified

- Progress and the live filing flow on a device (no native shots; `s7/progress.png` is the Touch ID prompt).
- Whether expo-router 58 native headers on this stack expose a pull-down menu item or a native search bar.
- Whether the native tab bar's badge colour can be set, and where the badge is set in code.
- `transformOrigin` in React Native 0.88 and symbol effects in expo-symbols 58.
- Apple HIG wording: the fetch tool returned only page titles for
  https://developer.apple.com/design/human-interface-guidelines/playing-haptics,
  https://developer.apple.com/design/human-interface-guidelines/segmented-controls and
  https://developer.apple.com/design/human-interface-guidelines/charting-data, so nothing in this report rests on them.
- No measurement was taken (frame rate, words per screen, contrast); none is claimed.
