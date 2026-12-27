# Papercuts for C3 round 1, from the pictures at the close of C2 (27 Dec 2026)

Reader: a read-only subagent of the C3 lead. Code read: HEAD `f46c902f`. No tracked file changed, no build, no simulator, no fix tried.

Pictures (under `scratch/ultracode/c2/`): `R/` = `native/r3f/` (26 Dec 14:00, dev build), `B/` = `native/b1/` (26 Dec 20:23 to
20:54), `S/` = `release/solid/rev2/t/` (27 Dec 04:45 to 04:51, Release; files named `main_` are the older build of `main`, `solid2_` is the solid bar that became 81dec41f), `W/` = `end-r7/shots/` (27 Dec 08:14, web).
Points are measured from the pixels (SE 2x, Pro and Pro Max 3x, web 2x). Paths are under `expo/`.
"Same at HEAD" = the lines that draw it were read at HEAD and still draw what the older picture shows.

Order: how often a resident would see it (my judgement, not a count).

| # | Route, device, scheme, size | Picture | What is wrong (measured) | Drawn by | Smallest fix |
|---|---|---|---|---|---|
| 1 | Today, Plan, OR while locked; Pro Max dark, Pro light; default | `S/solid2_final_dark_PM.png`, `S/main_n_plan_end_light_PRO.png` | "Your cases are locked": 34 pt of space above the title (card top 342, capitals 376), 16 pt under Unlock (519 to 535), so the card looks pushed down. On the Pro Max its sentence also ends on one word, "open." | `features/AppLock.tsx:144` (a kit `Heading`, whose 12 pt top margin is `components/ui/Heading.tsx:17`, first in a Card), `:145` | Take the 12 pt back round that Heading, as `CardHeading` in `app/weekly-review.tsx:58-64` does; no-break space in "stay open". C4.3 may turn this card into a row (S-107); this is the interim. |
| 2 | Today with a case to file; Pro dark, Pro Max light; default | `R/pro_dark_default_today.png`, `R/promax_light_default_today.png` | Three icon rows in one column start their words at three edges: "Paste or type a case" 71 pt, "1 case is ready to file" 65 pt, "Search drugs…" 70 pt. The middle one is 5 to 6 pt out. | `features/FilingReminder.tsx:246` (`gap: 8`); the other two use 12 (`app/(tabs)/today/index.tsx:124`, `components/ui/useSearchWell.ts:26`) | `gap: 12` in FilingStrip; the words then start within about 1.5 pt of the others. Same at HEAD. |
| 3 | Plan "Get ready", Log "Logged (n)" and Shortcuts, capture "More options"; all phones, both schemes; default | `R/promax_light_default_plan.png`, `R/promax_light_default_log.png`, `S/main_n_plan_end_light_PRO.png` | Lists drawn by the kit's RowGroup have a 12 pt corner; the cards directly above them, and Library's own lists, have 22. On the Pro Max the straight side starts 8.7 pt below the top of the list and 17 to 20 pt below the top of the card. The design rule is 22 for a container. | `components/ui/Row.tsx:177`, `RowGroup` (`borderRadius: metrics.radius.control`); Library's twin has 22 (`features/Discovery.tsx:784`) | `radius.card` and `borderCurve: "continuous"` in RowGroup, but keep 12 under `CrisisLook`: `or/crisis/[protocolId].tsx` draws its Sources with it. One change covers every site; look at Progress, Trash and the capture sheet after it. |
| 4 | Case page and OR checklist sections; all phones, both schemes; default | `R/promax_light_default_case-case-demo-lap-chole.png`, `R/pro_dark_default_or.png` | The section head writes the chevron before the count ("⌃ 0/3"): chevron at 358 to 369 pt, count at 382 to 406. Log's count row is the other way round ("× 1 ⌄", chevron at 389 to 400), as an iOS row is. The count also stands outside the pressable, so a tap on "0/3" does nothing. | `components/flow/ChecklistSection.tsx:135` (`TurnChevron` in the Pressable), `:139` (`Fraction` after it) | Below the stacked size, draw the count inside the Pressable, before `TurnChevron`; keep the stacked form. `Fraction` is already `silent`. Same at HEAD. |
| 5 | OR with a case; SE light, Pro dark, Pro Max light; default | `R/se_light_default_or.png`, `R/pro_dark_default_or.png`, `R/promax_light_default_or.png` | Two fold chevrons one above the other miss each other by 4 pt: "Display" ends at 346.5 / 373.7 / 411.7 pt, "2 prep steps left" at 350.5 / 377.7 / 415.7. | `app/(tabs)/or/index.tsx:423` (`paddingHorizontal: 4` on the control); the other is `features/case/CasePage.tsx:361-380` | `marginRight: -4` on the Display control. Leave the padding: `tests/papercuts-c2p.test.ts:222` pins it. Check that the chip and Display still share a line on the SE. |
| 6 | Setup page checklist and tool confirmations; Pro Max dark, Pro dark; default | `B/tka_pm.png`, `B/lido_pro.png` | The tick box stands at the middle of its words, not on the first line: on a five-line item its middle is 45 pt under the first line's (865 against 820 pt); on the four-line lidocaine confirmation 34 pt (792 against 758). The case page's items were put right in C2; the kit's box was not. | `components/ui/Check.tsx` (the mark has no alignment of its own), `components/ui/styles.ts:33` (`alignItems: "center"`) | Put the mark on the first line with the arithmetic of `components/flow/TodoItem.tsx:67-70`; a one-line row must not move. Leave it as it is under `CrisisLook`, since crisis pages use this Check. |
| 7 | Log, template chips; SE light, Pro Max dark (web); default | `W/log__se__light.png`, `W/log__promax__dark.png` | The sideways row of chips is cut off by a straight edge at the page margin, 20 pt before the edge of the screen, so "Pediatr…" looks broken instead of scrolling on. | `features/log/Shortcuts.tsx:68-86` and `:89-108` (two ScrollViews inside the 20 pt page padding), `chipRow` at `:207` | `style={{ marginHorizontal: -20 }}` and `paddingHorizontal: 20` in `chipRow`, for both rows. By reading, Library's drug-class row has the same shape (`features/Discovery.tsx:617`). Not confirmed on a native picture. S-184 mentions a "clipped row" here, at the largest text and for its lost heading only. |
| 8 | Weekly review, "Logged but not filed"; Pro Max light; default | `R/promax_light_default_weekly-review.png` (also `B/star/week-pro.png`) | 31 pt of empty space under "Open the case log" (735 to 766), against about 18 pt under the last line of the next card. | `app/weekly-review.tsx:403-408` (a plain 48 pt button last in a card with 16 pt padding) | `marginBottom: -12` round the button while it is plain, and the same round its loading twin at `:416-420`, so nothing moves when the counts arrive. |
| 9 | Library, Anticoagulation; Pro light; default and largest | `R/pro_light_default_library-anticoag.png`, `R/pro_light_largest_library-anticoag.png` | The badge "REGIONAL ANESTHESIA · ASRA FIFTH EDITION" has a fill of 1.02:1 on the page in light (236,239,244 on 238,241,246), so its words start 8 pt right of the title for no visible reason; in dark the fill reads (1.37:1). | `features/Anticoagulation.tsx:44`; the same call on ABG, `features/AcidBase.tsx:77` (by reading) | `ground="page"` on both: the option C2 made for Library's badge (`components/ui/clinical.tsx:32`). No word changes. |
| 10 | Pediatric preparation, before anything is typed; Pro Max light (web); default | `W/today-pediatric-setup__promax__light.png` | The panel's second line reads "For ? months and ? kg": two placeholder question marks on a page a resident may show an attending. | `app/(tabs)/today/pediatric-setup.tsx:300` | No subtitle until both values are typed; the panel's first line already asks for them. Interface words only, no clinical content. |

## Which are firmest

- Newest native code (`S/solid2_final_dark_PM.png`, 27 Dec): 1, and Plan's list in 3. Older native picture, same at HEAD: 2, 4, 5, 6, 8, 9 and the rest of 3.
- Web only: 7 and 10. Take a simulator picture before the fix.
- 4 and 6 are the two that could pass 30 minutes, because of their tests and the one-line case. 3 and 6 change a shared kit
  piece, so crisis pages need a before and after picture that is identical.
- No test that pins the changed value was found for 3 or 9 by search; the suites were not run.

## Seen and left out

- Weekly bars start about 6 pt inside the card's text: even on both sides, and the chart is rebuilt in C6 (S-860 item 9).
- "Edit plans" on Plan and "Skip" on Today's first run end about 17 pt short of the column: they stand near the chevrons of the
  list beside them. The next candidate if one above is dropped.
- One-word last lines at default text: "copy." (setup page, Pro Max), "here." (My checklists, Pro), "setup" (case page, Pro Max).
  Each shows at one width only.
- "Reset inputs" on Apfel is offered before anything is answered: a behaviour question, not a papercut.
- Different heading styles on Plan, Log and OR (S-855 item 12), small Display chevron at the largest text (S-852 item 3), tab
  labels cut on the web (S-875 item 1), captions of Today's charts (S-885): known.
- The navy header and the cut tab labels in `R/` are gone in the 27 Dec pictures.

## Not looked at

- About 95 frames were read, most as contact sheets beside each other, not each at full size. In `native/r4` no picture was opened
  (bar probes, header out of date); `release/look` was not opened; of `release/final` only the sheet of tab bars.
- Capture, account, template chips and first-run states: web pictures only. No newest picture of Progress, filing, Wrap up or
  the In room stage was found in these folders.
- Increased contrast, Bold Text, motion, VoiceOver, and most of what is below the first screen.
