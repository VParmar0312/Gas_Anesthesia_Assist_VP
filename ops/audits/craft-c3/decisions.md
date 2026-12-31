# Lead's decisions for C3 units (27 Dec 2026, written before any builder starts; they win over the scout briefs)

Briefs: `ops/audits/craft-c3/c3-<unit>.md`, corrected by `cross-check.md` there, read at b5299271.

## Order
- C3 starts when C2 is on `main`. The owner named C3 for this session, so K1 is not run here. K1 must close before Build A:
  the `build-a` tag is not set in this session unless K1 is closed. T-C3.P says so.
- R1 C3.R · R2 C3.1 alone · R3 C3.2 then C3.3 · R4 C3.4 · R5 C3.5 · R6 C3.6a, b, c, d in sequence, then C3.7.
- Before R2: the "before" pictures (Today, case page, drug page, Log, a sheet, a toast) and numbers (Today and case page
  first content, legacy bundle bytes) are taken on the base commit.
- `features/log` and `features/case` files are capped at 400 lines (`source-helper.test.ts:180, :188`). A unit that adds to
  WrapUp, quickLogState or CasePage first moves code out in a move-only step.

## C3.R
- S-877: probe the old code first (20 slowed starts); build the hold only if a label is cut. S-872 here, tone only, no word
  changed. safety-net-check stays out of the gate and is run once for this unit. S-860 (12), (13) to C13.4. S-870 (12) to C10.
  S-869 (8) to C5.2; the delete window does not change. `package.json` (item 7) is the lead's.

## C3.1
- `engine: null` draws the static branch; the root installs `legacy` or `reanimated`. An engine that throws while loading
  gives `engine: null`, with a test: Crisis must open.
- The readout calls `requireOptionalNativeModule("GasSystem")` from `expo` in its own file, imported by nothing in the crisis
  graph. It never imports `components/native` (native-pairs.test.ts:268-277).
- C3.1 owns every static branch (Appear, Rise, Toast), the four crisis mounts, the tapGuard dim, and the header groups of
  `components/ui/index.tsx`, which re-provide the motion scope as they do the palette, with a test on the drawn header.
- Launch = process start to the first frame after Today's first layout; layout is recorded beside it. The lock state is stored
  and medians are taken within one state only.
- `GAS_MOTION_ENGINE` leaves the runtime fingerprint before Build A: appended entry `2.0.0-n2`, `app.json` in the same commit
  (lead). Recorded entries are never edited.
- S-823 stays open: its fix is baked into a binary and rule 25 forbids the app code. The question goes to the owner before Build A.
- `react-native-keyboard-controller` is not installed (S3 no-go). Its name stays in the lint ban and the bundle check only.
- Unknown engine value: Metro stops with an error. Both checks go inside existing gate steps, so "13 of 13" stays true.
- app/appstore/crisis/index.tsx keeps its v1.0.0 Animated press: one named exception (D-12). Zoom is not built (S4).
- NATIVE_IMAGE_EFFECTS is deferred: the comment is corrected and a row opened.

## C3.2 to C3.5, C3.7
- The scouts' written defaults are taken. S-443: only Pressable and useLeaveGuard move; a new row holds the other seven.
- C3.4: Advance in Wrap up is the fold to one row, because Wrap up has no question swap. No haptic on a segment.
- C3.5: no zoom, no previews, no menu on private rows (the phone check of S4b comes first). Library rows: Save/Remove favorite.
- C3.7: opaque toast (GAS2-C0B-3 default a); `NATIVE_GLASS` stays false; Y-11e stays open for the owner.

## C3.6
- Mechanism A, a form sheet route (what S3 tested). Option B (experimental FormSheet) was never spiked and is not used.
- One sheet at a time. A sheet whose state cannot be lifted without a loss stays drawn, is named, and Y-11b stays open.
- Nothing typed is lost: Crisis from a sheet holds the draft in memory. No private text in a route parameter.
- Crisis stays filled on a native sheet until the owner answers. Half height never on the SE or at accessibility sizes.
- Expand/Shrink go on every platform by the table; `editor-audit.js` changes with them and is run by hand.
- The simulator list adds, on iOS 27.2: the locked return, the keyboard at half height, link landing in the tabs.
- The block image viewer stays as it is.

## Added 27 Dec 2026, during round 1
- C3.6: the judge's merged brief (`c3-6-judge.md`, lines 1 to 24) is taken as written and wins over the scout's brief. Line 10
  (Log case is pinned only when every suggested, missing or faulty row is whole in view) closes S-887.
- Nothing that leads to Crisis may depend on the motion engine: the SafetyNet fallback, the /appstore/crisis header, every Crisis
  chip and button, and "Crisis protocols" on the lock cover stand in a StaticScope (C3.1), and no later unit takes them out.
- Files that may use a content motion (swap, roll, advance) are an allowlist in `motion-kit.test.ts`; a unit adds its file with a reason.
- S-877 is built in C3.R: the fault was an invisible line, not a cut label.

## Added 29 Dec 2026, after the recheck of the briefs (`refresh.md`, 71 corrections, none refuted)
`refresh.md` wins over the scout briefs and `cross-check.md`; these rulings and `c3-6-judge.md` win over `refresh.md`.
- **Sheets over a case page stay drawn** (log sheet, both calculators, What they prefer, Your plan as a text, About this result).
  Crisis from a native sheet there would close the case page under it, with text typed and not saved. They get the new bar, footer
  and discard question. Quick Log stays drawn too (its state lives in the Log tab). Y-11b stays open and names them.
- **A line that holds a dose does not glide or fade.** When a line is deleted the rest take their places at once (S-889 item 1 is fixed
  by a stable row key, not by a motion). The hand-over from a skeleton fades only on pages with no clinical number.
- **The stable row key is C3.3's first step.** C3.5 no longer has it.
- **C3.0, before C3.2:** a move-only split of WrapUp.tsx, CasePage.tsx and quickLogState.ts, and the case page screen of
  `scripts/perf-check.js`. No later unit repeats the split.
- C3.2: one press only. PressableScale stays the name at every call site and takes MotionPress's behaviour; Highlight, busy, a rest
  opacity and "disabled, not dimmed" are its variants. `accessibilityRole="button"` stays in Button.tsx. RowGroup's inner corner
  (S-888 item 3) is C3.2's.
- C3.3: the FlowBar assembles with the first section (index 0). No ink of the tube eases.
- C3.6: the twin-wide bar, footer and discard question come first (6a), with the native branch brought level (Next and Done on number
  pads, onShown, the unpinned message, the 500 ms wait). S-887 is fixed there on the drawn log sheet. At least one page sheet, or a
  synthetic failing case, keeps the app-lock checker honest. The Crisis pin of CaseEditorSheet has about 8 characters left: shorten
  code there, never the test. Detents that follow the text size are set from the page and proved on a simulator, else `[1]`.
- S-882 stays in C3.7: tried there; if it is iOS's own fault it goes to C13.1 with the evidence.
- C3.1's last ruling: **Assemble round the checklist sections of a case Capture has just built stays**, although their lines hold
  doses: section 3.4 of the plan names it, it plays once, and no number changes while it plays. It is the one named exception
  in `motion-kit.test.ts`. The Earlier event rows on OR, favourites and case chips that lead to Crisis are static (C3.1).

## 30 Dec 2026, C3.4 as built

- Advance is 120 ms out, then 120 ms in, not the plan's 120 ms out under a 160 ms rise: two questions share one place, and no text may
  lie over another at any frame. 240 ms in all, the most a movement may take (D-146).
- The leaving question takes the touches on it and does nothing; the arriving one takes none until it can be seen. The bounce guard is
  armed as a control starts to leave. All three stay: a bounce on Change ASA changed a saved answer without them.
- Swap is a veil in the page's colour over the new body, never two bodies. The case page's body is cut, as it holds doses.
- On the web a section head is named as it is drawn ("0/3 done"); the iPhone keeps "0 of 3 done".

## 30 Dec 2026, C3.5 as built

- Both engines draw one panel and ask one owner (`swipeTurn.ts`) whether a drag may act. The engine only moves the row.
- A row swiped to the left goes on out and its line is cut; it comes back after 400 ms if its line is still there (a refused save).
- S-835: the pushed case page on an iPhone has no action to the right.
- The system's menu stands on the Library's results alone, with Save or Remove favorite, no preview and no zoom. It goes when Gas
  is covered or locked (seen on both engines, simulators), so `NATIVE_PREVIEW_LINK` stays true. With the app lock off nothing covers
  the page and an open menu stays, over Library titles alone.
- Under gesture-handler a swipe must end the press itself. The library ends React Native's touch only if its recognizer is on the
  page's surface, and after a cold start on the OR tab it was not (S-894): the lift ran Edit and ticked the line. A press under which
  a drag began does nothing (`Dragged`, components/ui/Pressable.tsx), counted as the drag begins and not by a draw.
- S-893, found by the reviewer and older than the unit: opening a line's editor now arms the bounce guard.

## 30 Dec 2026, C3.6a as built

- One bar for both kinds of sheet, on the page's ground: Close, the title in the middle, Crisis. A title that needs more than two
  lines there stays in the page. There is no Expand and no Shrink: the drawn sheet has one height.
- Log case is pinned only while every suggested, missing or faulty row is whole in the first view. Otherwise it stands after the
  last row: on the SE with a suggested attending it is one scroll away. It takes no press for 500 ms each time it appears.
- What is typed and not sent, or half chosen, in the log sheet is held in memory by case and question for half an hour of the same
  day (`content/answerHold.ts`). Close, the escape gesture and Android's back ask; Crisis and the lock keep it; an erase and Discard
  forget it. The drawn sheets have no drag down and no scrim tap, so those two cannot ask.
- Lead's ruling, after the reviewer: Crisis closes the keyboard, the field lost the focus and by the code its unfinished words could be
  saved as the case's answer. On the simulator (SE, base ae714b96, 3 tries on each engine) they were not saved but lost. Now they are
  held, and are no answer until sent (`features/useJustLeft.ts`): 20 of 20 tries on both phones and engines. A tap elsewhere in the sheet still saves a valid answer, as Z-02b asks.
- The discard question opens at its first line at every text size, and Keep editing goes back to the same place.
- Left as they are, for the owner to overrule: Log case after the last row on the SE; Quick Log's counting lines staying over the
  keyboard (about 130 pt of form left on the SE).
- From the simulator run: on the 17 Pro an entry with a three-line procedure ended whole just over the end of the screen, Log case 28 pt
  under it, and nothing said so. While the button of the log sheet is out of sight a bar at the sheet's end says "Log case is below" ("More
  below" where the button has another name, or two stand one over the other). A press goes down by 0.6 of a view, no further than
  the end, so that at the largest text no row is passed unseen. It lies over the page, so nothing moves as it goes. VoiceOver has none.
- Found by the simulator run in 5c4b9837, never on main: for its first half second the bar "Log case is below" had `pointerEvents: "none"`, and
  a press went through it to the Emergency switch under it, unseen (17 Pro), or to Category (SE). Rule: what lies over live content takes
  every touch and holds back only what it does. `pointerEvents: "none"` is for what has nothing live under it.
- "Case done" and "Log case" stand at one place. Where nothing is asked, a second tap 600 ms or more after the first logged the case while the
  sheet was still arriving. Log case takes no press for 800 ms from when the modal starts to slide up (`Rising`); at once with Reduce Motion, after the footer's own 500 ms.
- Close and Keep editing stand at one place too: the second tap of a double one no longer closes the discard question.

## 30 Dec 2026, C3.6b as built

- Starting totals is the route `/starting-totals` on the iPhone, a form sheet at detent [1]; drawn on the web and Android from the same form.
- The pattern: `content/sheetHold.ts` (memory only, half an hour of the same day, emptied by `forgetSheets()` at an erase) and
  `features/useSheetRoute.ts`. The sheet is open while there is a draft and its page is mounted; nobody keeps an "open" of their own. The page
  goes by itself once the draft is gone. Close, then push: `hold.done(said, href)`; the page under it pushes once it has focus,
  within 5 s or not at all.
- To convert a sheet: a one-line route file; its Stack.Screen in OWN_PAGE_SHEETS, `name` before `key`; its name in PRIVATE; the named lists of
  `app-lock.test.ts` and `splash-launch.test.ts`. A new route needs `CI=1 npx expo customize tsconfig.json` in a checkout that has
  generated route types, or the type check there fails.
- Fields in a list are rows of 64 pt (`inline` on Field), stacked from the accessibility sizes.
- A box of several lines grows with its words on the web too, as on the iPhone: on /capture a long note pushes Build case down.
- A draft older than half an hour is refused at the next open but stays in memory until then, as Start a case's does. Accepted.
- Discard takes a press as soon as it is drawn (C3.6a, simulators): it stands 150 pt or more from Close, so that is no bounce. Accepted.

## 30 Dec 2026, C3.6a on the simulators

- 0051b9c6 passed on the SE and the 17 Pro, both engines (scratch/ultracode/c3/native/r9c), but for S-896 (VoiceOver's move finds no view), which
  is older than C3.6 and gets a commit of its own after C3.6b.
- A second press where Log case comes to stand is refused at about 0.62 s and logs from about 0.85 s: the wait as designed.
- Discard is not to look like Crisis (S-888 item 78). It becomes a quiet control in the danger colour with no filled or outlined pill; its touch
  target and place stay. C3.6c does it for both branches.
- Not run there: a hardware keyboard, Discard's timing on /capture, VoiceOver itself, OR-dim on Wrap up. The cost is measured with C3.6b.

## 30 Dec 2026, C3.6b is held for S-897

- main does not move to d7a20db2: at the largest text on the SE a refused Save covers Starting totals. It goes with the fix, at a new sha, gated again.
- In a sheet of iOS's own no button of the pinned footer draws its own reason: it gives it to the form (`onError`), at every text size, so there is one
  behaviour. `tests/sheet-route-c36b.test.ts` reads every file that has such a sheet. Wrap up is held to it as C3.6c makes it one.
- Not done: letting the footer go into the page as it grows too tall. The button is then drawn anew and its reason is lost.
- A drawn sheet has its own RevealContext (useShowIn): what stood in one asked the page under it to scroll.
- Accepted from the run: after the lock the list of totals is at its top again; the sheet's address, opened with nothing held while Gas is on Today,
  stays on Today; with the lock on, iOS's own shrinking picture shows the open sheet for about 0.2 s (S-891).
- The reason of a refused Save: in the form, once for each try; at a row it goes when the row is put right, at the top it stays until the next press,
  so nothing above the box being typed in goes. From the accessibility sizes it names its row.
- C3.6b went into main at 180d067a on 30 Dec 2026. The first gates (r11, side by side on a loaded Mac) were red in one step each: the 500-row speed
  test on reanimated (1,060 ms for 1,000; 3 of 3 passed alone) and one Reduce Motion check on OR on legacy (2 of 2 passed on the same export). Nothing
  was changed; both gates were run whole again, one after the other, and were green (r11b). Not run: a failed save on a simulator.

## 30 Dec 2026, C3.6c

- Wrap up and the first-run sheet are pages of their own on the iPhone. The second review passed; the merged patch was landed.
- Assemble is out: it was never seen under the closing sheet, and to play it later the page would first stand blank or whole.
- Their held answers do not lapse while Gas runs (`lapses: false` in content/sheetHold.ts): before, the Log tab and Today kept them without a limit, a
  crisis can outlast half an hour, and a night has a midnight in it. They are given only where they still belong: to a case still to be logged, over a
  setting not stored since. Starting totals and Start a case keep the half hour of the same day.
- A Log that the phone refuses after Crisis took the sheet is said on the Log tab by StoreHealth, which stops with the next save, and in the sheet
  when it is opened again. A second notice there was tried and taken out: it stayed when the case had been logged another way. Skip on Today's card forgets what was typed in the sheet.
- S-898: a page that closes itself does so by name, never by "back": the page in front may be Crisis by then.

## 30 Dec 2026, S-900: a line of expo-router is patched

- A tab first shown by a link or a button with parameters got them back after its page had taken them away. The fault is the router's
  (58.1.2, build/useScreens.js) and it is in main too: Wrap up opened by itself at each return to Log. (Library's keyboard,
  first put down to it, is iOS giving a field its focus back: S-888 item 105.)
- Patched in the library (expo/scripts/patch-router.js, "postinstall"), not in the three pages: every page that takes a parameter is open to
  it, also from outside links, and each would need a rule of its own. It is the first patch of a package in this repository; it stops the
  install when the router's code is another, and a test fails where it is missing. It goes when the library puts it right.
- package-lock.json has "hasInstallScript", as npm writes it: else a plain `npm install` changes the lock, and testflight.py refuses to run.

## 30 Dec 2026, C3.6c on the simulator (r12 b9211527, r13 02ee8736, r14 1f821e6c)

- SE and 17 Pro, iOS 26.2, both engines, synthetic data. Passed: the ways each page sheet closes; answers and typed words over Crisis, the
  lock and the app switcher; double Log; the wrap link, also from a locked cold start; the first run at the largest text; the refused Done;
  Discard beside Crisis in light, dark, glove and increased contrast (seen by the lead); the log sheet's title; a case from a note.
- Not run: a refused Log, `template` links, S-901 on SE reanimated, the locked /first-run and /starting-totals links on the 17 Pro, cost,
  a phone. OR-dim beside the native filled Crisis cannot be shown: OR-dim is the OR tab's alone, whose log sheet is drawn.
- The app switcher shows Wrap up in full while the app lock is off (lockSession.ts, as before C3): on the owner's list with S-891.
- Two faults of main were found by these runs and fixed in the same step: S-900 (Wrap up opened by itself), S-901 (Repeat last and Today's
  search once in a run). S-899 (a press on Crisis lost as a sheet slides away) is open and goes to C3.7.

## 30 Dec 2026, C3.6d (small rows of the sheets)

- About this result stays drawn and has no Done: nothing is confirmed in it. It loses iOS's pull down and gains Close and Crisis.
- First run, the exact start: Done keeps it; the separate Save is gone. A Year chosen after it clears it, as both answer one question and
  the box is seen to go: accepted by the lead (the critic asked). A start stored elsewhere later wins over the one typed here.
- Accepted: on the web only, a sheet put away in the very moment a Program length is pressed loses a typed exact start; nothing wrong
  is stored.
- S-161 is closed by its test for a link or notification during a save; the half of the guard that asks whether the page is in front has no
  test of its own (S-888 item 114).
- Moved out of T-C3.6: S-157 (2), (8), (9) and S-846 (1), (4) to C13.1; papercuts 5, 18 and 21 to C13.1; S-834's picture to K1.R.

## 30 Dec 2026, gate r15 (bda6389b)

- Legacy RED 12 of 13: motion-check, the thumb of /catalogue's Sample view 1.6 pt outside its track at frame 3, none of it drawn. The chosen
  label turns bold and the thumb takes its 2 pt a frame or two after it set out. Measured on 54 new pages: 5 times still so in a fourth frame,
  0 pt drawn in 108 slides. Not a fault of the app; the check allowed three frames. It now goes by the way the thumb has gone (bf008e8d).
  With the clamp of Segmented.tsx taken out it fails in two places, 16.7 and 27.2 pt.
- So C3.6c, S-898, S-900 and S-901 go to main together with C3.6d, by the gates r16 and the simulator run r16.

## 30 Dec 2026, gates r16 and r17, simulator run r16

- r16 (56e1f1b8): legacy RED 12 of 13, S-324's end-to-end test went to the list while the answer to Submit was leading there (r13 too); reanimated RED 12 of 13,
  the time test of an import at 1.09 s on an overloaded Mac (0.7 s alone). The first is mended by waiting for the answer (219a302a): with the mock's answer held back 300 ms
  all end-to-end tests pass, so filing itself bears a slow server. The second is left as it is.
- Rule for the rounds to come: while a gate runs, no more than one builder works, and none while its unit tests run.
- Simulator r16 at bf008e8d (what ships is the same at 219a302a): A to H passed, nothing blocks; S-888 items 121 to 123.
  Not run: VoiceOver, a phone, a development build with the newer engine or on the 17 Pro.

## 31 Dec 2026, C3.7a (S-899, S-888 item 71: Crisis while a sheet slides)

- What iOS does (simulator r17, SE, touches through UIKit's own queue, agrees with the simulator's real tap): from the moment a sheet begins to
  slide until it stands or has gone, UIPresentationController has the scene ignore touches: 601 ms coming up, 528 ms going out. No view gets
  them, one laid over the window neither. Runs r12 to r16 handed touches straight to `sendEvent`, past this gate: their figures for a press DURING
  a slide are not real. Their results at rest stand.
- First built at 24e712f4 with an unseen place for Crisis over the window. Tests and browser were green, the simulator showed that it is never
  touched. Taken out again before any gate. Lesson: what rests on iOS handing over a touch goes to the simulator before it is reviewed twice.
- What stays: a finger already down on Crisis as the sheet goes opens the list at once; so does one that comes down between React letting the sheet go
  and iOS beginning its slide, or just before while JavaScript is busy with the save (features/deadTouch.ios.ts; r17: such a touch still names the
  sheet's own Crisis, 7 of 7, so it is matched by tag, and the page under the sheet keeps its own Crisis); a double tap opens the list once; and Crisis's own press drops a page the
  closing sheet had asked for (Wrap up, Open case page), which came up over the crisis list when the router was slow.
- What is left of S-899 and item 71 is iOS's own, in every app with sheets. The one cure is a sheet that does not slide. That trades the look of every
  sheet for half a second, so it is asked at the Build A pause, with the default as it is.
- features/deadTouch.ios.ts listens on an emitter inside React Native. A React Native update must keep tests/crisis-press-c37a.test.ts green,
  which reads the library's own files.

## 31 Dec 2026, the fresh read of the whole round (b9b9ba1a to 24e712f4)

- Four readers who had built none of it, and a judge who tried to refute them. Kept: two faults of severity 2 made by this round, one older, three small.
- Fixed at once: the first run's drawn sheet stayed readable over Today while Gas was locked (S-173 came back with C3.6c; Android only, the test's
  stand-in hid it); Wrap up's held answers were dropped when the Log tab showed Progress in between; Repeat last, a template, a case to correct and
  Wrap up asked for from Today did nothing while the Log tab stood on Progress (S-902, older); two tests that could not fail (S-059, S-004); the unused haptic
  event detentCrossed.
- To C3.7 with its new tap guard: the second tap of a double one on what opens a drawn sheet, where that sheet's Crisis comes to stand.

## 31 Dec 2026, C3.7 (T-C3.7, S-895, T-C3.D)

- The message and the receipt stand on one component, FloatingSurface, opaque in every theme. Glass is a switch that stays off (GAS2-C0B-3 a, S-878).
- The bounce wait stays at 500 ms. At 250 ms seven taps of the checks act a second time at gaps of 300 to 450 ms, one of them starting a crisis event.
- A swipe acts at about 90 pt of finger travel (72 of the row): left, as it is harder to do by accident.
- In Starting totals a reason that has gone keeps its room until the box is left, so nothing moves under the finger.
- The read of C3.7 failed it once: a double tap on Undo brought back two cases (the message kept its button from one case to the next). Each message now has
  new buttons, and the cure of the empty frames between two questions has a guard that fails on the real old lines.
- S-895: a control that opens the crisis list hears the touches themselves (AnyFinger), so it answers while another finger holds the screen. Only these controls: a row
  that acted under a resting hand would act by accident.
- The design documents were read against the code by four readers and a judge: 85 corrections, all in, read again by one who did not write them.
  FLOWLINE-2.md section 12 names what of the plan's section 3 is not built. No unit has the menus that repeat the swipe actions, nor the 12 pt bottom inset.
- S-895, after simulator r18 and a fresh read: no clock decides whether two reports are one press. Each finger is followed by its identifier. A press that began before
  a finger came down on Crisis does nothing when it is lifted, on any control: a hand resting on Calculators opened them over the crisis list. It is compared with what was read as its finger came down, once: React Native can say "pressed in" twice for one touch. Price: a finger that lands on
  Crisis and slides off also ends that other press. A finger that moves more than 10 pt scrolls and does not press, except where React Native itself still counts it.
- Tests of touches with more than one finger run on React Native's installed touch code (tests/helpers/touchPhone.ts), not on made-up events: the made-up ones had one finger each
  and passed all of this.
