# Papercuts after C2 round 1, from the native matrix (26 Dec 2026)

Reader: a read-only subagent of the C2 lead (second design critic). Code under the pictures: `943b2c48`. Nothing tracked
was changed.

Pictures: `R/` is `scratch/ultracode/c2/native/r1/`. The earlier pictures, at `6cb5dc20`, are in
`scratch/ultracode/c1/native/end/`. Device widths: SE 375 pt, Pro 402 pt, Pro Max 440 pt.

Left out on purpose: items 4, 8, 11, 12 and 18 of `ops/audits/papercuts-c1-end.md` (they have their own units), text
showing through the glass tab bar (S-833 item 12), and the faults returned as ledger rows (section 3). No clinical wording
is touched by any fix below.

## 1. Ranked list (most noticed first)

| # | Unit | Screen, device / scheme / size | Picture | What is wrong | Likely file (under `expo/`) | Fix |
|---|---|---|---|---|---|---|
| 1 | C2.2 | OR and case page, all three phones, both schemes, largest | `R/se_light_largest_or.png`, `R/se_dark_largest_case-case-demo-lap-chole.png` | The pinned "Case done · / log it" ends its first line with a hanging dot, and on the SE the pinned band and tab bar take about 38% of the screen: OR shows no fact of the case. On `R/se_light_largest_log.png` "Log a case" leaves no part of the case list in view. | `components/ui/index.tsx` (`ScreenFooter`), `features/case/caseView.ts:75` | Give the pinned footer the sheet footer's cap (`FOOTER_TEXT_MAX_SCALE`, with its Large Content Viewer title), and draw a two-line label without the dot. |
| 2 | C2.5 | Library and Plan, SE and Pro (iOS 26.2), dark, default | `R/pro_dark_default_library.png`, `R/pro_dark_default_plan.png`, `R/se_dark_default_library.png`; compare `R/pro_dark_default_log.png` | The bar buttons lose their glass capsule on two tabs and keep it on the others, so the same three controls look different from tab to tab. Not seen on the Pro Max (27.2) or at the largest text. | `components/shell/NativeShellTabs.ios.tsx`, the tab stacks' bar options | Find out whether the capsule returns after a scroll or a restart; if not, draw one bar-button background on every tab. |
| 3 | C2.3 | Today, case card, SE and Pro, both schemes, default | `R/se_light_default_today.png`, `R/pro_light_default_today.png` | The "Next:" line is cut in mid-phrase: "bleeding when a…" (SE), "bleeding when acutely inflam…" (Pro). It was cut before round 1 too. The Plan card shows the same line whole. | `components/flow/CaseCard.tsx:214` (`numberOfLines={2}`) | Allow a third line on the hero card, as the Plan card has; check Today's tiles on the SE after it. |
| 4 | C2.2 | Log and case page segments, all phones, dark | `R/promax_dark_default_log.png`, `R/pro_dark_default_case-case-demo-lap-chole.png` | The chosen segment is darker than its track (28,34,43 on 40,46,56), so it reads as pressed in; in light the chosen one is the raised white one. | `components/ui/Segmented.tsx` | In dark, fill the chosen segment with a step lighter than the track. |
| 5 | C2.1 | Library and Today, all phones, both schemes, default | `R/pro_light_default_library.png`, `R/pro_light_default_today.png` | Chevrons still come in several sizes in one view: 17 on the Library tiles above 20 on the rows right below; 18 on Today's search row; and Today's "ready to file" chevron is in body ink where the search row's is muted. | `components/ui/clinical.tsx:373`, `app/(tabs)/today/index.tsx:631`, `features/FilingReminder.tsx:264`, `components/flow/LogConfirmCard.tsx:189` | Draw every way-in chevron with `Icon` (20, muted). |
| 6 | C2.2 | Case page and OR checklist, Pro and Pro Max, default | `R/pro_light_default_case-case-demo-lap-chole.png`, `R/promax_light_default_or.png` | "Edit list" is centred in a card where everything else is left-aligned, with about 25 pt of empty space above and below it; it is the first thing in the card, before any item. | `features/CaseSections.tsx:460` | Set it at the leading edge of the text column, or beside the count in the section's head. |
| 7 | C2.2 | Same cards | `R/promax_light_default_or.png` | The tick box is centred on the words and the source tag together, so it stands beside the last line of a three-line item, not the first. | `components/flow/TodoItem.tsx` (`line`, `alignItems: "center"`) | Align the box with the first line of the words (`flex-start` and the line's own offset). |
| 8 | C2.7 | Today tiles, all phones, both schemes, default | `R/pro_light_default_today.png`, `R/promax_dark_default_today.png` | The two captions stand on different lines: "3 logged · 2 filed" is about 8 pt higher than "of minimums on pace", because the ring is taller than the bars. | `features/today/TodayCharts.tsx:117` (`ChartRow`) | One height for both chart rows, with the bars on its floor. |
| 9 | C2.1 | Library, all phones, light, largest | `R/pro_light_largest_library.png`, `R/promax_light_largest_library.png` | The icon squares of Case setups, Nerve blocks and Calculators are the page's colour (236,239,244 on 238,241,246), so small icons float; the Crisis square shows. The rows have no chevron, so they read as headings. | `features/Discovery.tsx` (`ShortcutRow`, stacked), `components/ui/clinical.tsx` (`IconBox`) | Use the surface fill for a square on the page ground, or draw the icon bare at the text's edge. |
| 10 | C2.1 | Drug page and OR tools panel heads, all phones, largest | `R/se_light_largest_library-drug-1.png`, `R/se_light_largest_or-tools.png` | The head's icon does not grow (about 18 pt over a 50 pt title) and stands about 8 pt right of the title under it. | `components/ui/clinical.tsx` (`Panel` head, `IconBox` bare) | Scale the icon as `Icon` does and drop the bare box's inset when the head is stacked, so both share one edge. |
| 11 | C2.3 | OR tab and case page, all phones, default | `R/pro_light_default_or.png`, `R/se_light_default_case-case-demo-lap-chole.png` | Now that the two facts lines stand together they are about 40 pt apart, line to line: two loose sentences, not one block, and the second is as near the Crisis button as the first line. | `app/(tabs)/or/index.tsx`, `app/case/[id].tsx`, `components/ui/FactLine.tsx` | Draw the second line 4 pt under the first (a small negative top margin on `FactLine`, or one group in the header). |
| 12 | C2.3 | Drug page, all phones, largest | `R/pro_dark_largest_library-drug-1.png` | "Diprivan · / Induction / / sedation": the line under the title ends once with a hanging dot and once with a hanging slash. | `features/DrugDetail.tsx:257` | Pass the line through `useFactLines` and keep the slash with a no-break space at draw time only; leave the content string as it is (rule 24). |
| 13 | C2.2 | Capture sheet with a note in the box, SE light, largest | `R/extra_se_light_largest_pasted.png` | Paste, when off, is a heavy grey word larger than the caption under it with a tiny icon: it reads as a section heading. | `features/capture/CaptureSheet.tsx` (`PasteText`) | Scale the icon with the word and drop the weight to the caption's while it is off, or leave Paste out once there is a note. |
| 14 | C2.2 | Capture sheet, Pro, both schemes, largest | `R/pro_light_largest_capture.png`, `R/pro_dark_largest_capture.png` | The sheet opens already scrolled, so its title reads "case" ("Start a" is under the bar). | `features/CaseEditorSheet.tsx` (the keyboard reveal), `features/capture/CaptureSheet.tsx` | Do not scroll on the first focus when the field is already in view above the keyboard, or cap the sheet's title so it is one line. |
| 15 | C2.2 | Capture sheet, all phones, default | `R/pro_light_default_capture.png`, `R/se_light_default_capture.png` | Three left edges in one sheet: Cancel at 21 pt, Paste's icon at 22, the title, field and "When" at 17. This is what is left of papercut 6. | `features/CaseEditorSheet.tsx` (bar, `paddingHorizontal: space.xs`), `utils/pasteButton.ts` | Pull Cancel left by its own 4 pt padding; the paste icon needs a measured inset or Gas's own button. |
| 16 | C2.3 | OR tools, all phones, both schemes, default | `R/pro_light_default_or-tools.png`, `R/promax_dark_default_or-tools.png` | The first row of each panel has about 35 pt of empty space above its title; the rows after it have about 19. | `app/(tabs)/or/tools.tsx`, `components/ui/clinical.tsx` (Panel body, `padding: 16`, plus the row's own 12) | No top or bottom padding on a panel whose body is `PanelRows`. |
| 17 | C2.3 | Today and Plan case card, Pro and Pro Max, largest | `R/promax_light_largest_plan.png`, `R/promax_light_largest_today.png` | "0/17" stands alone between the title and the facts with nothing to say what it counts, and the card's words are 8 pt from its edge where the card above has 16. | `components/flow/CaseCard.tsx` | At these sizes write it as words ("0 of 17 done") after the facts, and use the page's 16 pt side unless a word would break. |
| 18 | C2.3 | Weekly review cards, all phones, default | `R/se_light_default_weekly-review.png` | The heading in each card has about 32 pt above it against 20 pt under the last line, so every card looks pushed down. | `app/weekly-review.tsx`, the kit's `Heading` | No top margin on a `Heading` that is first in a card. |
| 19 | C2.2 | OR tab, "Display", Pro and Pro Max, largest | `R/promax_light_largest_or.png` | On a line of its own "Display" starts 4 pt right of the facts under it and the title above it. | `app/(tabs)/or/index.tsx` (`RoomRow`, `paddingHorizontal: 4`) | No leading padding once the control has wrapped under the chip. |
| 20 | C2.3 | Library tiles, SE, both schemes, default | `R/se_light_default_library.png` | The tiles are one height now, but three of the four carry an empty line at the foot, about 18 pt, for one long subtitle. | `features/Discovery.tsx` (the Crisis tile's subtitle, `tileLines`) | A subtitle that fits one line ("Step by step"; interface copy), then `tileLines` is not needed. |

Nothing in this set shows C2.4 (loading and empty states) or C2.6 (splash): no picture has an empty, loading or launch state.

## 2. For C9 (crisis and v1 screens; not for C2)

| Screen, device | Picture | What |
|---|---|---|
| `or/crisis/mh`, all phones, largest | `R/pro_light_largest_or-crisis-mh.png`, `R/promax_dark_largest_or-crisis-mh.png` | The amber notice runs about 12 pt past the page column on both sides; the badge, the button and the title keep the column. |
| `or/crisis/mh`, all phones, largest | `R/promax_light_largest_or-crisis-mh.png` | The badge leaves one word on line two: "CALL FOR / HELP". Already on the C1 list; now confirmed on all three phones. |
| `or/crisis/mh`, Pro and Pro Max, default | `R/pro_light_default_or-crisis-mh.png` | "2. Oxygenate and change to non- / triggering anesthesia" breaks inside "non-triggering". A no-break hyphen at draw time only; the string stays as it is (rule 24). |
| `or/crisis/mh`, all phones, default | `R/pro_light_default_or-crisis-mh.png` | Every action has the same shield beside its number; the icon says nothing about the step and takes 40 pt from the title. |
| `or/crisis/mh`, all phones, default | `R/promax_dark_default_or-crisis-mh.png` | The hairline under an action's title is inset on both sides; since round 1 the other lists run it to the card's edge. |
| `or/crisis/mh`, SE, default | `R/se_light_default_or-crisis-mh.png` | "Action acknowledged" of step 1 is under the tab bar, so the first tick needs a scroll. |

## 3. Returned as ledger rows, not listed above

- OR tab after the text size goes from the largest to the default while Gas is open: the first checklist item runs past the
  card and off the screen (`R/promax_dark_default_or.png`), and "Display" stays under a full-width Crisis button on all
  three phones (`R/se_dark_default_or.png`, `R/pro_dark_default_or.png`).
- Tab bar labels cut on the first picture after launch (`R/se_light_default_today.png`): "Libr…", and the feet of "Plan"
  and "Log".
- Plan card on the Pro at default text: "Attending B" goes to a second line it did not need (`R/pro_light_default_plan.png`).

## 4. Seen and left out, with the reason

- Crisis is a filled red button on the capture sheet and a pale pill in the bar: meant (U2.2 fix, `CaseEditorSheet.tsx`).
- No Build case or Just log it on the empty capture sheet, where the earlier SE picture has them: they show only once the
  box has text (`CaptureSheet.tsx`); `R/extra_se_light_largest_pasted.png` shows both.
- The SE capture pictures show no keyboard: a simulator setting (hardware keyboard), not checked further.

## 5. Not looked at

- Anything below the first screen of a route; press states, motion, VoiceOver, increased contrast, Bold Text, glove mode.
- The wrap-up sheet, first-run and no-case states, setup pages, the catalogue and the v1 screens: not in this set.
- Sizes are read from the pictures in pixels, not from the running app, and no fix was tried.
