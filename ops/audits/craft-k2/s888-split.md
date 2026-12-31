# S-888 split

Code read: 21d48c0a (scratch/ultracode/wt/k1-r). Paths are under expo/ unless they start with scripts/ or ops/.

**At the start: 135 items**, numbered 1 to 135 with no gap. 42 are done, 15 are no longer meaningful, 78 are left, in 13 new rows.

How sure this is:
- I ran 15 test files that hold most of the "done" items, one at a time: all passed. No suite, export, browser or simulator was run.
- "By reading" means the code says so and nobody has seen it happen here. "Not measured again" means the code has not changed on this
  point and the row's own measurement stands.
- "My run" and "my sum" are the throwaway files beside this one: items.test.ts, widths.test.ts (the app's own estimate of text width), c49.ts.
- Pairs with one cure: 38 and 67; 65 and 92; 76 and 95; 87 and 96; 85 and 116.

## 1. Every item

| Item | State | Evidence | New row |
|---|---|---|---|
| 1 | still true | features/SafetyNet.tsx unchanged on this. scripts/safety-net-check.js:350-400 tries the crash by link and from Today, and accepts the OR home with its fold | S-A |
| 2 | still true | features/FilingReminder.tsx, WeeklyReminderOptIn: the permission is read again only while the reminder is on | S-G |
| 3 | done | components/ui/Row.tsx:177; tests/touch-c32.test.ts:535 | none |
| 4 | still true | features/Discovery.tsx:823 has no borderCurve; components/ui/Row.tsx:181 has | S-I |
| 5 | still true | components/ui/Row.tsx has no containerEdge; Card.tsx:45 has | S-I |
| 6 | still true | no change found. Not measured again | S-J |
| 7 | still true | list in scratch/ultracode/c3/logs/c3-r-hits2.log. Not run again | S-J |
| 8 | still true | app/(tabs)/plan/index.tsx:60-66: GET_READY_GAP is 64 on purpose (U4.1 fix 4: at 32 the first row shows under the tab bar and the first screen counts 10 controls, not 9) | S-D |
| 9 | still true | content/caseBasis.ts:66 builds the same words. Width not measured again | S-B |
| 10 | done | app/account.tsx:253 (a late answer from another screen is dropped); touch-c32.test.ts:607 | none |
| 11 | done | features/FilingReminder.tsx:371; touch-c32.test.ts:594 | none |
| 12 | done | comments put right: app/(tabs)/or/index.tsx:407; tests/helpers/assertGuard.cjs; scripts/gate.sh:28 | none |
| 13 | done | components/ui/clinical.tsx:49; touch-c32.test.ts:585 | none |
| 14 | done | features/case/CasePrep.tsx:56; tests/papercuts-c3r.test.ts:79 | none |
| 15 | still true | no change found. Not measured again | S-J |
| 16 | done | components/ui/useReducedMotion.ts:31; tests/reduced-motion-one-listener.test.ts:36 | none |
| 17 | done | the exception is gone: tests/motion-kit.test.ts:321 | none |
| 18 | done | ops/guides/MEASURE-ENGINES.md:162 says it | none |
| 19 | no longer meaningful | glide is off by default and no app page uses it: components/ui/Motion.tsx:219; only features/dev/MotionCatalogue.tsx:41 | none |
| 20 | open, not a code fault | closed on simulators (Fisher p 1.0); left for the phone | S-M |
| 21 | still true | features/log/QuickLog.tsx:117-122 | S-G |
| 22 | done | both checks run with motion on: scripts/swipe-check.js:8, second-tap-check.js:10 | none |
| 23 | done | features/log/NotMine.tsx:42; tests/floating-c37.test.ts:119 | none |
| 24 | still true | components/ui/Pressable.tsx: nothing ends a press when the page changes, except for Crisis. By reading | S-A |
| 25 | done | components/flow/model.ts:71; tests/slide-advance-c34.test.ts:546. case-stage-audit.js itself not run again by me | none |
| 26 | open, not a code fault | designed so; not among P1 to P21 of the Build A pause list (ops/OWNER-REVIEW.md) | S-M |
| 27 | no longer meaningful | designed: features/case/usePageState.ts:18 (1.5 s, so that Undo does not come up under the ticking finger, S-441) | none |
| 28 | still true | features/case/Details.tsx uses RowGroup (16 pt); components/flow/ChecklistSection.tsx:120 uses 12 pt | S-B |
| 29 | still true | features/case/CasePrep.tsx:78 | S-B |
| 30 | still true | app/my-checklists/[id].tsx:122-127 against components/flow/TodoItem.tsx:87 | S-D |
| 31 | done | taken out, and with it the exception: features/caseMotion.ts:4; tests/tick-fold-c33.test.ts:385 | none |
| 32 | still true | features/CaseSections.tsx scrolls nothing when a section folds. By reading | S-B |
| 33 | still true | CasePrep.tsx:67, app/(tabs)/or/index.tsx:445: chevron-up or chevron-down, not the turning one | S-B |
| 34 | no longer meaningful | a measurement; the row itself says late frames are no worse | none |
| 35 | built, not measured | MotionLevel at components/ui/Motion.tsx:377; tests/tick-fold-c33.test.ts:423. Run r18 had no result for it when I looked | S-L |
| 36 | done | features/LogFlow.tsx:120; tests/log-sheet-c36c.test.ts:27 | none |
| 37 | still true | content/logQuestions.ts:68 and :514 show five answers and put the rest behind Other; features/log/wrapUpModel.ts:127 shows all. Both accept the same 1 to 6 (check/s888/asa.test.ts) | S-G |
| 38 | still true | features/log/WrapUpRow.tsx: the chips wrap, six options | S-F |
| 39 | still true | app/(tabs)/_layout.tsx:67 sets no line height; the same as S-866 item 8 | S-J |
| 40 | done | components/flow/LogConfirmCard.tsx:150; log-sheet-c36c.test.ts:142 | none |
| 41 | done | scripts/second-tap-check.js:9 (gaps from 40 ms, motion on); bug-bash-taps-check.js:83 | none |
| 42 | done | scripts/motion-check.js:670 (taps while a card leaves) | none |
| 43 | no longer meaningful | ruled in T-C3.7: the wait stays 500 ms (utils/tapGuard.ts:5); a shorter one lets second taps act | none |
| 44 | done | components/motion/engine.tsx:21, engine.reanimated.tsx:39; motion-kit.test.ts:75 | none |
| 45 | done | features/CaseEditorSheet.tsx:240; log-sheet-c36c.test.ts:109 | none |
| 46 | open, not a code fault | measured in run r5; not measured on a release build | S-L |
| 47 | open, not a code fault | no record of a run | S-L |
| 48 | still true | components/flow/SwipeRow.tsx: no overflow hidden on the outer view, nor on the card | S-C |
| 49 | still true | my sum: 1.08:1 for both panels (c49.ts) | S-C |
| 50 | still true | my sum at 1.353: Delete needs 88 pt, Remove 107, Repeat 94, of 72 (widths.test.ts) | S-C |
| 51 | still true | my run: after the delete the second line takes the first one's key (items.test.ts) | S-C |
| 52 | still true | no change in SwipeRow.tsx since. Not run again (no browser) | S-C |
| 53 | done | features/library/StarSaid.tsx:29 (one short line); floating-c37.test.ts:294 | none |
| 54 | still true | components/ui/useSearchWell.ts:68-78 keeps it on one line | S-I |
| 55 | open, not a code fault | phone only | S-M |
| 56 | still true | components/shell/RowMenu.ios.tsx:42-44 closes it only with the lock | S-I |
| 57 | no longer meaningful | ruled in T-C3.7: about 90 pt of finger travel stays | none |
| 58 | still true | no change since run r7. Not measured again | S-C |
| 59 | still true | no change since run r7. Not measured again | S-C |
| 60 | still true | features/CaseSections.tsx:540 and :543; no change since it was seen. Not measured again | S-B |
| 61 | done | components/flow/swipeTurn.ts:51; tests/swipe-c35.test.ts:324 | none |
| 62 | done | features/Discovery.tsx:805; tests/row-menu-c35.test.ts:215 | none |
| 63 | done | components/flow/LogConfirmCard.tsx:167 | none |
| 64 | done | cured with 45: log-sheet-c36c.test.ts:109; the row itself closes it | none |
| 65 | still true | features/log/StartingTotalsSheet.tsx, label and value | S-E |
| 66 | done | components/ui/Field.tsx:196 (the box grows) | none |
| 67 | still true | as 38 | S-F |
| 68 | still true | features/CaseEditorSheet.tsx:342-345 fits a title only where it goes on one line; uncapped its longest word needs 632 of 343 pt. The page /tool/pads is not at fault: its title is fitted (components/ui/index.tsx:359), 341 of 343 pt (check/s888/asa.test.ts) | S-J |
| 69 | open, not a code fault | phone only | S-M |
| 70 | done | commit bf008e8d: the check goes by the way the thumb has gone, not by three frames | none |
| 71 | no longer meaningful | iOS takes no touch then. Kept open in S-899 and as question P5 (ops/OWNER-REVIEW.md:59) | none |
| 72 | no longer meaningful | the row accepts it; the old centre is still inside the button | none |
| 73 | still true | features/SheetFooter.tsx:62, MoreBelow is a button laid over the page | S-G |
| 74 | done | features/log/StartingTotalsSheet.tsx:108; floating-c37.test.ts:274 | none |
| 75 | done | the first wrong row comes into view: tests/starting-totals-screens.test.ts:187 | none |
| 76 | still true | it passes no `losing`, so features/CaseEditorSheet.tsx:164 says its own words | S-E |
| 77 | done | tests/sheet-routes-c36c.test.ts:516 | none |
| 78 | done | features/CaseEditorSheet.tsx:486; log-sheet-c36c.test.ts:167 | none |
| 79 | done | components/ui/InfoSheet.tsx:6; tests/small-rows-c36d.test.ts:37 | none |
| 80 | done | every wrong row is marked: StartingTotalsSheet.tsx:108; starting-totals-screens.test.ts:187 | none |
| 81 | done | features/log/useHeldReasons.ts:8; floating-c37.test.ts:251 | none |
| 82 | still true | StartingTotalsSheet.tsx: the row is named only at the large sizes | S-E |
| 83 | still true | features/capture/CaptureSheet.tsx:308, 670, 793: `refused` is kept until the next press | S-H |
| 84 | open, not a code fault | phone only | S-M |
| 85 | still true | my sum: the date needs 365 pt, the box has at most 311 (widths.test.ts) | S-E |
| 86 | still true | my run: name "lap chole tomorrow · Tomorrow" (items.test.ts) | S-H |
| 87 | still true | components/flow/QuestionCard.tsx:142, no cap; my sum: "Anesthesia" needs 457 of 343 pt | S-J |
| 88 | open, not a code fault | left as it is; the owner's feel check, S-890 | S-M |
| 89 | done | scripts/motion-check.js:55 (the clock starts at the press as received) | none |
| 90 | half done | small-rows-c36d.test.ts:91; features/welcome/FirstRunSheet.tsx:239 takes the first only, its Fields get no `wrong`. S-888 itself says c4131f76 closes 90; the code does not bear that out | S-E |
| 91 | done | small-rows-c36d.test.ts:117, 147, 176, 214 | none |
| 92 | still true | features/TrainingSetup.tsx:30 | S-E |
| 93 | done | utils/counted.ts:1; small-rows-c36d.test.ts:267 | none |
| 94 | still true | features/log/IncludeValues.tsx: the indent is the same at every size, while components/ui/Check.tsx puts the mark above from AX1 | S-F |
| 95 | still true | features/log/WrapUp.tsx passes no `losing` | S-F |
| 96 | still true | as 87; my sum: 451 of 343 pt | S-J |
| 97 | no longer meaningful | the bounce guard of S-409 working as designed | none |
| 98 | still true | NotMineUndo is drawn on Today, OR, the case page and in Wrap up, never on the Log tab | S-F |
| 99 | still true | FirstRunSheet gives CaseEditorSheet no `below` | S-E |
| 100 | no longer meaningful | no way to it was ever found; title and card count the same list (content/logFlow.ts:33) | none |
| 101 | done | small-rows-c36d.test.ts:176 | none |
| 102 | still true | CaptureSheet.tsx:338-344. By reading | S-H |
| 103 | still true | CaptureSheet.tsx:619 sets it, nothing unsets it. By reading; no way to it was found | S-H |
| 104 | done | refused Skip and Done: sheet-routes-c36c.test.ts:485; refused Log tapped again: :185. Refused twice in a row is not asserted | none |
| 105 | open, not a code fault | iOS gives the field its focus back; nothing in the app changes it | S-M |
| 106 | done | commit 219a302a: the filing tests wait for the answer to Submit. The e2e tests not run by me | none |
| 107 | no longer meaningful | only a driver presses two places within 10 ms | none |
| 108 | done | scripts/swipe-check.js:334 (30 tries); log-truth-s376.test.ts:163; e2e/filing-spelling.e2e.ts:854 | none |
| 109 | still true | no change since runs r12 to r14. Not measured again | S-H |
| 110 | still true | WrapUp.tsx: the footer note has no cap | S-F |
| 111 | no longer meaningful | designed: features/log/useWrapOpen.ts (a link takes the sheet down, then opens it); answers kept | none |
| 112 | still true | features/ResultDetails.tsx:25, app/(tabs)/today/pediatric-setup.tsx:255; my run shows the app's own form is "Sat 12 Dec 07:00" (items.test.ts) | S-I |
| 113 | still true | app/case-plan.tsx:415 and :437, both plain AsyncButton | S-D |
| 114 | still true | tests/small-rows-c36d.test.ts:435 always answers that the page is in front | S-K |
| 115 | still true | features/case/CaseHistory.tsx:72-92 | S-B |
| 116 | still true | features/TrainingSetup.tsx:31, plain hyphens; sum as for 85 | S-E |
| 117 | still true | features/case/DidYouMean.tsx: only the title with the long word is fitted (Button.tsx) | S-H |
| 118 | still true | features/log/WrapUp.tsx:104 draws it in the page; the button is docked in app/(tabs)/log/index.tsx:109. Not measured again | S-F |
| 119 | still true | 0 mentions in scripts/gate.sh | S-K |
| 120 | still true | small-rows-c36d.test.ts:283-289 | S-K |
| 121 | still true | features/useFieldInView.ts: REVEAL_MARGIN 8. Not measured again | S-E |
| 122 | still true | components/ui/InfoSheet.tsx has no footer. Not measured again | S-I |
| 123 | no longer meaningful | designed: no drawn sheet has a pull down; Done, Back and Crisis close it | none |
| 124 | still true | tests/import-ends-s587.test.ts:499, limit 1,000 ms, best of its rounds | S-K |
| 125 | still true | small-rows-c36d.test.ts:473 | S-K |
| 126 | done | the check was at fault, now waits 600 ms: scripts/bug-bash-taps-check.js:455 | none |
| 127 | no longer meaningful | gone with the place over the window, taken out at 6154177d (S-899) | none |
| 128 | no longer meaningful | as 127 | none |
| 129 | still true | features/CrisisHold.tsx: `down` asks spot.refused(), the dead-touch callback does not | S-A |
| 130 | done | components/ui/Toast.tsx (buttons keyed by turn); floating-c37.test.ts:204 | none |
| 131 | still true | QuickLog.tsx:119; with S-889 item 4 | S-G |
| 132 | still true | components/ui/Toast.tsx: words share the row with both buttons. Not measured again | S-G |
| 133 | still true | measured in run r17; the way out (dismissTo, then the list) is unchanged | S-A |
| 134 | no longer meaningful | a measurement of iOS's own time; nothing in the app to change | none |
| 135 | still true | 0 mentions in scripts/gate.sh | S-K |

## 2. The new rows

In the ledger since 31 Dec 2026: S-A is S-912, and so on in order to S-M, which is S-924.

| S-A Ways to Crisis, and presses that outlive their page | todo |  | [D-59: 2.0 finish line] [Place: C5.2; also C9.3, C13.2] Severity 2. Split from S-888 on 31 Dec 2026; the numbers are its items. (1) when the crisis list itself fails after being opened inside the app, OR home is shown and its Crisis lands on the failing list again; the fold on that page (All crisis protocols) still opens them. (24) a card held while the page changes still opens at the lift, about 2 s later. (129) the listener for a finger on a view that has just gone does not ask the bounce guard, so a second tap on the last 6 pt of Discard could open Crisis (SE). (133) from a page sheet, In the OR is in view for about 0.4 s before the crisis list. Close test: scripts/safety-net-check.js, which passes today when the fold opens a protocol, asks more: with the list crashed after opening it from Today or OR, Crisis itself opens the v1 protocols; unit tests fail before and pass after for 24 (page changed under a held press: no onPress) and 129 (second tap inside 500 ms: no Crisis; a first tap still opens it); 133 by a simulator recording, frames of In the OR before and after. |
| S-B Case page: rows, prep line, history and the line editor | todo |  | [D-59: 2.0 finish line] [Place: C5.2; also C5.1, C5.7] Severity 2. Split from S-888 on 31 Dec 2026; the numbers are its items. (9) the word "setup" stands alone on the second line of the From note (Pro Max). (28) the grouped rows under the checklist have their chevrons 4 pt left of those above. (29) the prep steps are written with typed glyphs, a circle and a check mark. (32) in a long section the head is off the screen when its last line is ticked, and the next head leaves by the top as it folds. (33) Display on OR and the prep line open with no fade and swap their chevron. (60) with the keyboard up, Save and Cancel of a line's editor can lie under Case done. (115) the filled red Delete stands close above the docked Case done, and each history line is said twice. Close test: tests: no typed check mark or circle in CasePrep, one right edge for all chevrons, each history line spoken once, setup kept with the word before it, Display and the prep line open as the other folds of the page do (33); a browser check at 375 x 667 that the next head is in view after the last line of a long section is ticked and that Delete and Case done are at least 24 pt apart; keyboard up on the SE simulator, Save and Cancel wholly above the dock. |
| S-C A swiped checklist line | todo |  | [D-59: 2.0 finish line] [Place: C5.2; also C5.5, C6.1, C13.2] Severity 1. Split from S-888 on 31 Dec 2026; the numbers are its items. (48) the line slides over its card's side and the page margin, not cut at the card's edge. (49) in OR-dim the panel is almost the row's own colour before the threshold. (50) between the default size and AX1 the first letters of Delete, Remove (Plan) and Repeat (the Log tab) are covered at 72 pt. (51) of two lines the same in words, phase and source, the second is drawn out of place for about 400 ms when the first is deleted. (52) browser only: a pointer that jumps 150 pt in one event can run Edit after a drag that had come back. (58) with Reduce Motion a deleted line stands at its place again for about 70 ms. (59) now and then one frame shows the next lines moved up before the Deleted note pushes them down. Close test: tests/swipe-c35.test.ts gains: line keys that hold when the first of two same lines goes (51), the word drawn whole or not at all at 1.353 (50), panel against row at least 1.3:1 in OR-dim (49); scripts/swipe-check.js: no pixel of the row outside its card (48), the jumping pointer runs nothing (52), no frame with the deleted line back in place with Reduce Motion on (58) nor with the lines moved up early (59). |
| S-D Plan, the plan form and My checklists | todo |  | [D-59: 2.0 finish line] [Place: C5.6; also C5.5] Severity 1. Split from S-888 on 31 Dec 2026; the numbers are its items. (8) about 80 pt of empty page above Get ready on Plan. (30) My checklists draws boxed lines in full ink when ticked, the case page neither. (113) a plan with a repeated sentence has two filled buttons, Keep only the form's lines and Save the plan. Close test: tests: one filled button on the plan form with a repeated sentence; a ticked line in My checklists is muted and unboxed as on the case page; the gap above Get ready is smaller with no more controls on the first screen at 375 x 667 than now, or 64 is recorded as kept. |
| S-E Starting totals and the first run: dates, reasons and discard words | todo |  | [D-59: 2.0 finish line] [Place: C6.7; also C4.3 (the first run), C13.1] Severity 2. Split from S-888 on 31 Dec 2026; the numbers are its items. (65) Starting totals shows the format code (YYYY-MM-DD) and an ISO date. (76) its discard question speaks of saved cases, and it holds totals. (82) on the web below the accessibility sizes a screen reader hears the reason without its row. (85) on the SE at the largest text the day reads "2026-12-…" in its box. (90) first run: a refused Done marks no box and says only the first of several reasons. Half is cured: the reason now stands under its box. (92) first run: "Residency start (YYYY-MM-DD)" is a format code. (99) first run at the largest text: Done stands after some 2,600 pt of form and nothing says so. (116) the example date breaks at its hyphen on the Pro Max, and at the largest text a whole date does not fit its box. (121) first run: tapped into again after a refused date, the box's lower edge is 2 to 4 pt behind the Done bar. Close test: a search finds no YYYY-MM-DD in the drawn words of the two sheets; tests: discard words name totals, every wrong box of the first run is marked and each reason is spoken with its field name, Done is announced as below at the largest text; a whole date fits at 375 pt and scale 3.571 by textWidthEstimate; box edge above the Done bar on the SE simulator. |
| S-F Wrap up | todo |  | [D-59: 2.0 finish line] [Place: C6.1; also C6.6] Severity 2. Split from S-888 on 31 Dec 2026; the numbers are its items. (38) at 375 wide the sixth ASA chip stands alone on a second row, 42 to 56 pt a case. (67) the same on the SE (one fault with 38). (94) at the largest text the facts keep the indent of the check, so the column breaks them early. (95) the discard question speaks of "edits in this window". (98) after Wrap up is closed the Log tab has no Undo for Not my case. (110) at the largest text the footer's line takes about a third of the screen (17 Pro). (118) on the Log tab after Wrap up has closed, SE, largest text: the message (Logged 1. File it from Ready to file.) runs under the docked Log a case. Close test: tests: six ASA chips on one row at 375 pt, no indent of the facts from AX1, discard words that name the answers, Undo on the Log tab after Wrap up closes; dynamic-type-check.js at 3.571 on the SE and 17 Pro: footer of the sheet at most a quarter of the screen; on the Log tab the message after Wrap up is whole above Log a case. |
| S-G Log tab, log sheet and messages | todo |  | [D-59: 2.0 finish line] [Place: C6.1; also C6.3 (131), C6.6 (2), C4.2 and C5.7 (132)] Severity 2. Split from S-888 on 31 Dec 2026; the numbers are its items. (2) Weekly review with the reminder off: "Notifications for Gas are off" stays after they are allowed in Settings, until the next tap. (21) at the accessibility sizes Undo stands both in the message and in the footer after a case is logged. (37) ASA class offers 1 to 5 and Other in the log sheet, 1 to 6 in Wrap up. (73) a swipe up that starts on "Log case is below" does not scroll the sheet. (131) at the largest text on the SE the receipt is 1,020 pt tall and its pinned footer says only Undo save. (132) a refused save on Today and OR is six lines in a narrow column beside Undo and the cross. Close test: tests: permission read again as the app comes to the front, one Undo after a log at every size, the same ASA chips in both places (both already accept 1 to 6, so no value is added or taken away), the footer names what it undoes; browser check: a drag from MoreBelow scrolls the sheet, and a refused save is at most four lines at 375 pt. |
| S-H Start a case | todo |  | [D-59: 2.0 finish line] [Place: C4.1; also C6.1] Severity 2. Split from S-888 on 31 Dec 2026; the numbers are its items. (83) the reason of a failed save shows again after Suggestions and stays after a board row is ticked. (86) "lap chole tomorrow" keeps "tomorrow" in the name of the case, though its day is right. (102) web and Android: a save that ends in the frame of a press on Crisis can still open the case page in its place. (103) `left` stays set should a leave ever not be carried out. (109) as the sheet leaves it shows its emptied form for about 0.2 s. (117) SE, largest text: "Did you mean cholecystectomy?" is capped and "No, keep it as typed" is not, so the refusal looks like the main answer. Close test: tests: "lap chole tomorrow" gives the name "lap chole" with the right day by both buttons, and the pinned reading scores do not fall; the reason is gone after any change of the form; a save resolved after Crisis moves nowhere; the two answers of Did you mean have one text size at 3.571; a recording shows no emptied form. |
| S-I Library, kit surfaces and About this result | todo |  | [D-59: 2.0 finish line] [Place: C8.1; also C13.1, C5.2 (About this result), C9.2 (pediatric setup)] Severity 1. Split from S-888 on 31 Dec 2026; the numbers are its items. (4) the Library's own group has a plain corner, the kit's a continuous one. (5) RowGroup draws no edge in increased contrast or OR-dim, unlike Card. (54) the search field's placeholder stays near its default size at the largest text. (56) with the app lock off, a result's menu left open while Gas goes to the back can stand over a page that has scrolled. (112) About this result heads its cards "12/12/2026, 7:00:00 AM"; pediatric setup has the same call. (122) on the 17 Pro its content is cut about 34 pt above the screen's bottom. Close test: tests: continuous corner and containerEdge on both groups, no toLocaleString left in features, app and components (two calls today), the menu closes when the app goes to the back; a decision or a two-line placeholder for 54; simulator picture of About this result scrolled to its end, last line and ground down to the edge. |
| S-J Words that break or are cut at the largest text | todo |  | [D-59: 2.0 finish line] [Place: C13.1] Severity 2. Split from S-888 on 31 Dec 2026; the numbers are its items. (6) /weekly-review, SE: "Noncardiac thoracic" breaks into five pieces beside "3 behind". (7) words that break on /or/crisis/malignant-hyperthermia, /log/new-case, /library/setup-lap-chole, /library/drug-1, /today/pediatric-setup, /today/preflight, v1 airway and references. (15) SE: section icon and chevron stay small, bar titles are cut, "cricoarytenoid" breaks, Save the last case as a template has small corners. (39) the web's tab labels lose the bottoms of their letters at ordinary text size. (68) a calculator with a long title (PADS) opened as a sheet from a case: the title takes more than a screen and breaks inside words. (87) log sheet: "Anesthes-ia type?". (96) log sheet: the question mark of "Attending?" alone on a line. Close test: scripts/dynamic-type-check.js --words all --scale 3.571 on 375 x 667 over the listed pages and the log sheet: no word broken that is not on the accepted list. The script opens routes only, so the log sheet (87, 96) and the PADS sheet of a case (68) need a way to be opened in it; 15 by pictures on the SE (icon, chevron, bar titles, corners); tab labels whole in the web picture. Close together with S-449, S-800 and S-866 items 8 and 9. |
| S-K Checks and tests that are missing or fail by load | todo |  | [D-59: 2.0 finish line] [Place: C13.2] Severity 1. Split from S-888 on 31 Dec 2026; the numbers are its items. (114) S-161's guard on the page being in front has no test of its own. (119) editor-audit.js and shift-audit.js are not in the gate. (120) the words for one are tested in 15 named files only. (124) the time test of a 500-row import can fail on a loaded Mac. (125) of S-255's three warnings only the first is shown to be caught. (135) second-tap-check and bug-bash-taps-check, about 5 minutes each, are not in the gate. Close test: gate.sh runs the four scripts (or a named long gate does, and the unit rules say when); each new test is shown to fail with its guard taken out (114, 125); every file of app, features and components that draws a count is walked (120); the import test passes 20 of 20 under a load of 50 with its limit still meaning something (124). |
| S-L Motion still to be measured on a simulator | todo |  | [D-59: 2.0 finish line] [Place: C13.4; also C3.7] Severity 1. Split from S-888 on 31 Dec 2026; the numbers are its items. (35) the rail's level and its float were wrong for one frame at about half of the last-line ticks; rebuilt, frames not counted since. (46) a question change costs 1.5 to 2.3 times the thread time of C3.3. (47) not seen anywhere: a tap elsewhere with the keyboard up (SE), and a folded case opened again, also with Reduce Motion on the legacy engine. Close test: simulator recording: 0 wrong frames in 44 last-line ticks on each engine (tools/rail3.py); release build: thread time of a question change noted beside C3.3's with late frames no higher; three recordings for 47 with no jump or lost tap. |
| S-M What only a phone or the owner can settle | todo |  | [D-59: 2.0 finish line] [Place: C14.2; also the pause after Build A] Severity 2. Split from S-888 on 31 Dec 2026; the numbers are its items. (20) how often iOS's pause at the first touch after a start is met on a phone. (26) owner: in the room a ticked line leaves at once, so the tick is never seen there. Keep, or hold it a moment. (55) VoiceOver on "Saved to Favorites", its focus after Control Center or Face ID, and the feel of the tick. (69) whether VoiceOver can press Log case during its 500 ms wait. (84) VoiceOver: is the reason heard as the button changes back from Saving…. (88) Starting totals as a page: is it quick enough in the hand (166 to 230 ms to its first frame). (105) owner: Library left with the keyboard up has it up again at each return. Keep, or put it away as the tab is left. Close test: not by machine: each line stands in ops/guides/PHONE-PACK.md or ops/OWNER-REVIEW.md with a yes or no question and its default, and the answer is written into the row; what fails becomes its own row. |

## 3. Count at the end

| Row | Items | Count |
|---|---|---|
| S-A | 1, 24, 129, 133 | 4 |
| S-B | 9, 28, 29, 32, 33, 60, 115 | 7 |
| S-C | 48, 49, 50, 51, 52, 58, 59 | 7 |
| S-D | 8, 30, 113 | 3 |
| S-E | 65, 76, 82, 85, 90, 92, 99, 116, 121 | 9 |
| S-F | 38, 67, 94, 95, 98, 110, 118 | 7 |
| S-G | 2, 21, 37, 73, 131, 132 | 6 |
| S-H | 83, 86, 102, 103, 109, 117 | 6 |
| S-I | 4, 5, 54, 56, 112, 122 | 6 |
| S-J | 6, 7, 15, 39, 68, 87, 96 | 7 |
| S-K | 114, 119, 120, 124, 125, 135 | 6 |
| S-L | 35, 46, 47 | 3 |
| S-M | 20, 26, 55, 69, 84, 88, 105 | 7 |
| Left | | 78 |
| Done | | 42 |
| No longer meaningful | | 15 |
| **All** | | **135** |

The same as at the start: 135.
