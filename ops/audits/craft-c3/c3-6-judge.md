# C3.6 "One sheet": judge's decision

I opened all 70 pictures and read the code of today's sheets. Nothing was built or run on a simulator. Heights and row counts are arithmetic from the
code and the mocks. Title widths come from `utils/factLines.ts textWidth`, contrast from the hexes in `constants/theme.ts`.

## Two facts in the code that change the brief
1. **Row order today** (`logSheetRows`, `LogConfirmCard`): Case ID; suggested procedure, airway, lines, monitoring; Date, Year in program, Age band, ASA,
   Anesthesia, Category, (Life-threatening), Site, Attending; typed airway, lines, monitoring; Emergency. So it departs from the form's order in three places,
   on purpose and pinned (`fix-d51-s191`, `log-flow:129`, `log-integrity-s4x2:219-224`). A suggested age, ASA, anesthesia, category or attending stays in form order.
   **On the SE a suggested Attending is therefore already under the pinned Log case today.** Full height alone does not meet the lead's rule; line 10 does.
2. **Crisis is filled today only on `/capture`.** The other `CaseEditorSheet` sheets draw it tinted (`subtle={!nativeSheet}`, pinned in `sheet-bar-u33`).
   Converted sheets become filled on iOS; the web and Android twin stays tinted. No mock shows this difference.

## Scores (1 to 5; 3 or below is a must-fix)
| Rubric line | Hierarchy | Density | Motion | Main reason |
|---|---|---|---|---|
| Hierarchy | 5 | 3 | 4 | One large line; density's title, procedure, ID and counts compete |
| Density | 3 | 5 | 4 | SE full, whole rows of the entry: 5, all 11, 6 (each its own sample case) |
| Typography | 4 | 3 | 4 | Density sets field labels at 12 pt |
| Colour meaning | 4 | 4 | 5 | Hierarchy moves the Suggested mark off the row; motion keeps it there |
| Native feel | 4 | 4 | 5 | Bar title and still bar; density's footer imitates a keyboard bar |
| Touch and motion | 4 | 2 | 3 | Density: Crisis face 36 pt, two targets side by side. Motion: Log case lands on Skip (it says so) |
| States | 4 | 2 | 5 | Density draws no question, fault or discard; motion draws questions, discard and Reduce Motion |
| Accessibility | 3 | 3 | 4 | All three pin Log case over unread rows at the largest text; hierarchy's first screen there has no row |
| Copy | 4 | 4 | 5 | Motion keeps every string whole; the others split "Model · x" |
| **Total of 45** | **35** | **30** | **39** | |

**Fixed points.** All three fail "nothing Suggested out of sight": at half height and at the largest text Log case is live over unseen rows. Hierarchy and
motion also reorder rows. Density breaks the 48 pt Crisis.

| Budget against today | Today | Hierarchy | Density | Motion | Pick |
|---|---|---|---|---|---|
| Taps, log a ready case / with 2 questions | 1 / 3 | 1 / 3 | 1 / 3 | 1 / 3 | 1 / 3 |
| Taps, save totals / close About | 1 / 1 | 1 / 1 | 1 / 1 (plus Next, Done as today) | 1 / 1 | 1 / 1 |
| Words, log sheet and totals (Expand goes) | base | -1 | -1 | -1 | -1 each |
| Words, About (Close, Crisis in; Done out) | base | +1 | +1 | +2 | +1 |
| `/capture` (enforced) | 9 controls, 28 of 30 words | not drawn | not drawn | not drawn | unchanged |

## Pick: **motion**, with changes
It wins on the still bar and footer, the title in the bar and whole strings. Taken from hierarchy: no footer on About, quiet section heads. From density: nothing
in the page repeats the title. Not taken from motion: its row order, half height for the log sheet, Skip in the footer, Done on About.

## Merged brief for the builders
**Bar (all sheets, one row)**
1. Native 72 pt: 16 above (grabber), 48 row, 8 below. Drawn twin 64: 8, 48, 8. Glove: row 64. Ground `theme.bg`, no white band; hairline `separator` under it, always (no scroll listener).
2. Leading Close, Cancel or Skip: plain text 17, 44 pt target or more. Trailing Crisis: today's button, 48 pt tall, filled on native, tinted on the twin. Both side slots at least as wide as Crisis, so the title is centred.
3. Title in the bar at every text size: 17/22, 600, centred, `accessibilityRole="header"`, capped at `BAR_TEXT_MAX_SCALE` 1.3 with `largeContent`, no `numberOfLines`. At the cap two lines make the row 56 (bar 80).
4. If `textWidth` says a title needs more than two lines in its slot (SE 175 pt, 153 at the cap; Pro 202), it stays in the page as today with `titleFit`. By estimate only calculators do: 7 of 51 on the SE, 4 on the Pro, 32 on the SE at the cap.
5. The procedure name stays in the page card, never in the title. Expand and Shrink go everywhere.

**Footer**
6. As today: 12, a 52 pt button, 12, hairline on top (about 76 pt) plus the safe area: SE 76, Pro 110. Ground `theme.bg`. One filled primary. Log case left, Log and file now right as plain text, half each; stacked from `ACCESSIBILITY_SCALE`.
7. Keyboard: keep the system bar (`KeyboardDone`: Next, Done) and `useKeyboardReveal`. The footer stands above it. Nothing swaps in the footer.

**Log sheet (one column, one card, today's row order and strings)**
8. Detents `[1]` in every state, questions included, so Crisis and Close never move while questions become the entry.
9. Rows 48 pt, two-line values grow, label 112 pt, Suggested on its own row. From `ACCESSIBILITY_SCALE` the label sits over the value, as today.
10. **The footer is pinned only if every row that is suggested, missing or faulty is whole in the first view.** Otherwise the same footer is drawn after the last row (today's unpinned path), so Log case is reached only past those rows. Always unpinned from `ACCESSIBILITY_SCALE`, as the drawn sheet does today.
11. Measure with `onLayout` against the pinned viewport (sheet less bar less footer) whichever way it is drawn, so it cannot flip back and forth. Until measured: unpinned. Decide again when the rows or the text size change. Expect about 7 rows whole on the SE, about 10 on the Pro.
12. Skip for now stays inside the question card. No footer while a question shows.
13. Guard: the footer is its own component, mounted with the entry, dead to taps for `BOUNCE_MS` (500) each time it appears (`useSettled()`). Add `spot.changed()` where it is missing: Skip for now, a multi-answer question's Done, a typed answer, Keep it as it is.
14. Native sheets other than `/capture` also wait 500 ms on opening, as drawn ones do (S-313): `useSettled(nativeSheet)` is true at once today. Check on the simulator that `spot` gets window coordinates inside a form sheet; if not, the 500 ms wait is the guard.

**Half or full** (half = `[0.6, 1]`, opening at 0.6; only for a sheet with no field and no button that commits; `[1]` when the window is under 700 pt tall or text is at `ACCESSIBILITY_SCALE` or more)
15. Full `[1]`: 1 capture, 2 log sheet, 3 Quick Log, 4 Wrap up, 5 Starting totals, 6 case calculator, 7 suggested calculator, 8 What they prefer, 9 Your plan as a text, 12 first run.
16. Half: 11 About this result, and the `InfoSheet` sample in 10 (its editor sample is full).

**Starting totals**
17. One row per minimum, 64 pt, title over "(minimum n)", number box right 72 x 48, tabular, right-aligned; the focused label is 600. A new inline layout of `Field`; the `label` prop stays the one string `starting-totals-screens:78` pins. A reason shows under its row. From `ACCESSIBILITY_SCALE` the field stacks as today.
18. Close test: SE, number pad up: Save totals whole and at least 3 rows whole.

**About and first run**
19. About: Close leading, Crisis trailing, no footer and no Done: nothing is confirmed there. Crisis is new because the sheet covers the case page's own. `shift-audit.js:218, 235` tap Close instead of Done.
20. First run: Skip leading, Crisis trailing, Done stays the filled primary. Crisis is new because the sheet covers Today's only Crisis chip. A pull down keeps the card, as today; typed site and attending are held in memory over Crisis.
21. Section heads: `Section` with its `groupLabel` (13/19, 600, muted), 24 above, 8 below, in About and in "What (attending) prefers". Words unchanged; "Model · x" lines stay whole.

**Discard question**
22. Where the native sheet has it today, now on the twin too: bar row Keep editing, Discard (rose tint), Crisis; the question is the first thing under the bar; form and footer hidden. The title gives its slot to Discard. A pull down or the escape gesture asks the same way.
23. Move VoiceOver focus to the question when it appears and back to the form on Keep editing. At the largest text on the SE all three buttons are whole or shortened only in Keep editing.

**Dark**
24. Ground `bg`, groups `surface`, as `/capture` today; set the route's `contentStyle` to the same ground. The twin gets a 1 pt `separator` edge. Native gets one only if the simulator picture of About at half in dark needs it.

**Pins to change by the table, none weakened:** `sheet-bar-u33` (Expand, title focus), `editor-layout` (Expand, Cancel, `pinned`), `papercuts-c2p:168-188` (title fit, keep its field-in-view numbers), `keyboard-reveal-s138:342` (drawn question), `bug-bash-taps:95-98` (`useSettled`), `app-lock:292`, `first-run-sheet:185`, `editor-audit.js`, `shift-audit.js`. The twin's title keeps the web's first focus.

## Rejected
| Idea | From | Reason |
|---|---|---|
| Suggested rows grouped first; just-answered rows first | hierarchy, motion | Changes the pinned order, and up to nine suggestions still would not fit the SE; line 10 covers every case |
| Case ID near the end or in the head line | all | Order is fixed and pinned; its fault and fix belong first |
| Log sheet at half height | all | About 4 rows show; anesthesia and attending do not |
| Half for the questions, full for the entry | motion, in part | Crisis moves about 317 pt under the hand on the last answer; S3 did not test changing detents |
| Skip for now in the footer | motion | Puts Log case where Skip was; the card already has it |
| Two columns | density | Breaks the scan down the form, and long values wrap in half a row |
| Title large in the page | hierarchy | Costs about 40 pt, nearly a row on the SE, and scrolls away (S-184 wants the mode visible) |
| 56 pt bar, 36 pt Crisis | density | Crisis is fixed at 48 |
| Next and Done in the footer | density | Buttons change places as the keyboard moves; the system bar works and is tested (S-530, S-648) |
| Discard question in the footer | hierarchy, motion | Undoes the S-138 layout that passed at the largest text on the SE; the question would not fit there |
| Done on About | motion | Two buttons for one act |
| Lighter dark ground (`surface`, `raised`) | hierarchy | Best looking, but slate chips on `raised` are 1.00:1 and vanish; only one sheet opens at half |
| Fades at bar and footer | hierarchy, density | A hairline does the job with no new drawing |
| Primary on the right | hierarchy | Moves Log case from where it is today for no gain |
| ASA answers in one row | motion | Only half height needed it; a question card change, not a sheet change |

## Not known until built
Real iOS heights (grabber, corners, the 17 Pro's top, number pad plus Done bar), `spot` coordinates in a form sheet, how often line 10 unpins on the SE, VoiceOver order.
