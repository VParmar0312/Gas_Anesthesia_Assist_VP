# C2.P Screen papercuts: builder brief (part of T-C2.2 and T-C2.3; written by the lead, 26 Dec 2026, at e213297b)

Twelve small faults seen on iPhone pictures after round 1, with the ledger notes that say the same thing. The list with
pictures is `ops/audits/papercuts-c2r.md` (read rows 3, 6, 7, 11 to 15, 17 to 20). `R/` there is
`scratch/ultracode/c2/native/r1/`: open the picture of each fault before you change it. Paths are under `expo/`.

**Another builder (C2.2) changes the kit at the same time.** Do not edit `components/ui/**` except `FactLine.tsx`, nor
`constants/theme.ts`, nor `app/catalogue.tsx`. In `TodoItem.tsx` change only the row's layout, never its line colour. In
`CaseEditorSheet.tsx` leave the footer and its text-size context alone. If a fault needs a kit change, leave it and say why.

| Fault | Where | Do |
|---|---|---|
| 3, S-866 item 5: "Next:" cut mid-phrase on Today | `components/flow/CaseCard.tsx` | A third line on the hero card. Measure Today on the SE at default text: "ready to file", Repeat last and Crisis stay whole on the first screen; the Today budget (12 controls, 57 words) does not rise |
| 6: "Edit list" centred in a left-aligned card | `features/CaseSections.tsx` | At the leading edge of the text column, 44 pt target kept, less empty space round it. Its label ("Edit list: ...") and title stay |
| 7: tick box beside the last line of a long item | `components/flow/TodoItem.tsx` | The box, the eye and the pair of answer buttons stand on the first line of the words; target sizes stay (64 in glove mode). Suggested rows and the stacked layout (AX1 up) keep their shape |
| 11: two facts lines 40 pt apart | `FactLine.tsx`, `app/(tabs)/or/index.tsx`, `app/case/[id].tsx` | One block: 4 pt between them, the usual gap after |
| 12, S-866 item 1: "Diprivan · / Induction / / sedation" at the largest text | `features/DrugDetail.tsx` | Break only between facts, no hanging dot or slash. Draw time only: the content string and the spoken text do not change. Clinical page: nothing else on it changes |
| 13: Paste, when off, reads as a heading | `features/capture/CaptureSheet.tsx` | The caption's size and weight while it is off; its name, role and disabled state stay |
| 14: the capture sheet opens already scrolled at the largest text | `features/CaseEditorSheet.tsx`, `CaptureSheet.tsx` | No scroll on the first focus when the field is already in view above the keyboard. `keyboard-reveal-s138`, `field-in-view-s581`, `field-in-sheets-s611` and `keyboard-done-s526` keep what they guard. The web cannot show this: say what the lead must look at on the simulator |
| 15, S-866 item 12: three left edges in the capture sheet | `CaseEditorSheet.tsx` (bar), `utils/pasteButton.ts`, `CaptureSheet.tsx` | Cancel's word on the 16 pt column. Paste off and Paste live start at one edge as nearly as the measured share allows; never invent a measurement |
| 17: "0/17" alone, 8 pt sides at the largest text | `CaseCard.tsx` | From AX1 words after the facts ("0 of 17 done"); 16 pt sides unless a word would then break. The spoken name says the count once |
| 18: weekly review heads pushed down | `app/weekly-review.tsx` | No extra top space on a heading that is first in a card. If only `Heading` in the kit can do it, wrap it here |
| 19: "Display" 4 pt in when it stands on its own line | `app/(tabs)/or/index.tsx` | No leading padding once it has wrapped. Crisis does not move |
| 20: an empty third line on Library's tiles (SE) | `features/Discovery.tsx` | A Crisis subtitle that fits one line ("Step by step"), then `tileLines` goes |
| S-855 item 4: Today's capture bar, three lines at the largest text, a line plus a fill | `app/(tabs)/today/index.tsx` | Fewer lines without cutting a word; say in notes if the words themselves must stay (B-20d) |
| S-855 item 6: the note field's focus line runs past the page margin on `/capture` | `CaptureSheet.tsx` | Inside the margin; focus moves nothing |
| S-853: the filled primary's teal beside the accent's on the weekly review | `app/weekly-review.tsx` | One teal per meaning: a filled mark is `accentFill`, a text or line is `accent`; `tests/colour-meaning.test.ts` counts accents per file (table procedure) |

**Count before and after:** for each row the measured number it is about (lines, points between, edge positions), at 375 x
667 and 440 x 956, default and 3.571x. **Tests:** one new file, `tests/papercuts-c2p.test.ts`; each test fails on the old code.
**Never:** a changed clinical word, a moved Crisis control, a raised budget, a tool behind a tap (D-75).
