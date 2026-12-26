# Papercuts for C2.R, from the END native matrix (25 Dec 2026)

Reader: a read-only subagent of the C1 lead. Code under the pictures: `6cb5dc20`. Nothing tracked was changed.

Pictures: `N/` is `scratch/ultracode/c1/native/end/` (native simulator), `W/` is `scratch/ultracode/c1/shots/c1-4/after/`
(web export, used where the native set has no picture: the SE in light at default text, the Pro Max in dark at the
largest text, and the no-case states of Plan and OR). Device widths: SE 375 pt, Pro 402 pt, Pro Max 440 pt.

Left out on purpose: everything in `ops/spikes/c0b/PAPERCUTS.md` items 1 to 21 (S-833) and in S-851, S-853, S-855,
S-857, S-859, S-860, S-861, S-862. No clinical wording is touched by any fix below. Crisis and v1 screens are in
section 2 and are not for C2.R.

## 1. Ranked list (most noticed first)

| # | Screen, device / scheme / size | Picture | What is wrong | Likely file (under `expo/`) | Fix |
|---|---|---|---|---|---|
| 1 | Log, OR with a case; Pro light, Pro Max dark, SE dark largest | `N/pro_light_default_log.png`, `N/promax_dark_default_log.png`, `N/pro_light_default_or.png`, `N/se_dark_largest_log.png` | The pinned button ("Log a case", "Case done · log it") sits flush on the floating tab bar: 0 to 1 pt under it against about 8 pt above it, so button and bar read as one lump. | `components/ui/index.tsx` (Screen's pinned footer; `ScreenFooter` at :85), set by `features/log/QuickLog.tsx:175` and `features/case/FinishCase.tsx` | Give the pinned footer 8 pt of bottom padding when the native tab bar floats under it. |
| 2 | OR tab with a case; Pro light, Pro Max dark | `N/pro_light_default_or.png`, `N/extra_pro_light_default_or_active-events.png` | The case's two facts lines are split: "Tomorrow · Planned · Attending B" is above the Crisis row and "General · ASA 2 · 12 to <65 years" below it (below the whole Active events panel when one is open). The case page shows them together. | `app/(tabs)/or/index.tsx` (the row at :381 to :408 and the header above it) | Draw both facts lines together, directly under the title, and the Crisis row after them (or both under it); one order for OR and the case page. |
| 3 | Plan "Get ready", Library "More in Library", OR tools, weekly review; Pro light, Pro Max dark | `N/pro_light_default_plan.png`, `N/pro_light_default_library.png`, `N/pro_light_default_or-tools.png`, `N/pro_light_default_tool-local-max.png` | Two row styles for the same kind of list: Plan, the product list and weekly review draw a 20 pt chevron and a hairline that runs to the card's trailing edge; Library and OR tools draw an 18 pt chevron and a hairline inset on both sides. | `features/Discovery.tsx:204, :271, :879, :925` (ChevronRight size 18 and its own hairline) against `components/ui/Row.tsx:127, :184` | Draw Discovery's rows with the kit's `Icon` chevron (20) and `RowGroup`'s separator inset. |
| 4 | Plan with no case; Pro Max light | `N/extra_promax_light_default_firstrun-unlocked_plan.png` (also `W/plan__se__light.png`) | The empty state's 46 pt icon square is almost the page's own colour in light, so a small calendar floats alone above "Nothing planned yet". In dark the square reads. | `components/ui/EmptyState.tsx:31-42` (`roles(t).neutral.fill` on the page ground) | Fill the square with the surface role, or drop the square and draw the 24 pt icon bare. |
| 5 | Log, first run; Pro Max light and dark | `N/extra_promax_light_default_firstrun-unlocked_log.png`, `N/extra_promax_dark_default_firstrun-unlocked_log.png` | A fold titled "Older log (0)" is the only card on an empty Log tab: a count of nothing that opens onto nothing. | `features/log/OlderHistory.tsx:80` | Draw no row once loaded with 0 cases (check first that the fold is not the only way to the older-log import). |
| 6 | Capture sheet; Pro light, Pro Max dark | `N/pro_light_default_capture.png`, `N/promax_dark_default_capture.png` | "Paste" starts about 22 pt to the right of the field and the "When" label above and below it; on the web twin it is on the margin (`W/capture__se__light.png`). | `features/capture/CaptureSheet.tsx:804-816` (the system paste button's own inner padding) | Pull the native paste button left by its inner padding (negative `marginLeft`) so its icon sits on the column edge. |
| 7 | Preferences; Pro Max light and dark | `N/extra_promax_light_default_locked_today-about.png`, `N/promax_dark_default_today-about.png` | One-word widow in a fold title: "Feedback: what you saw, with the build filled / in". | `app/(tabs)/today/about.tsx:681` | No-break space between "filled" and "in" (interface copy, not clinical). |
| 8 | Setup page, scrolled; Pro light, Pro Max dark | `N/extra_pro_light_default_setup-tka_blocks-panel.png`, `N/extra_promax_dark_default_setup-tka_blocks-panel.png` | The collapsed bar title is cut to "Knee arthrop…" between Back and three bar items. | `components/shell/NativeShellTabs.ios.tsx:104` (one-line bar title) | Show the collapsed title only when the whole first word pair fits; otherwise leave the bar untitled, as tab roots do. |
| 9 | Library tiles; SE light (web) | `W/library__se__light.png` | The second row of tiles is taller than the first (260 px against 228 px at 2x) because "Step-by-step protocols" wraps and the other three subtitles do not. | `features/Discovery.tsx:505-532` (Grid of `Tile`) | Reserve two subtitle lines in all four tiles (one `minHeight`), so both rows match. Not seen on a native SE at default text: no such picture exists. |
| 10 | Plan case card on SE; Log shortcut row on Pro and Pro Max; default text | `W/plan__se__light.png`, `N/promax_dark_default_log.png`, `N/pro_light_default_log.png` | A facts line breaks with the middle dot left hanging at the line end ("… 12 to <65 years · / Attending B", "… 3 to <12 years · / ASA 1"). S-860 item 2 holds this for the largest text only. | `components/flow/CaseCard.tsx`, `features/log/Shortcuts.tsx:128` | Join each fact to its dot with a no-break space on the leading side of the next fact, in the one helper S-860 item 2 will add. |
| 11 | Case page and OR checklist card; Pro light, Pro Max dark | `N/pro_light_default_case-case-demo-lap-chole.png`, `N/promax_dark_default_or.png` | Two rails nested 16 pt apart (grey for the section, mint for the item's source); with both, the item text starts about 80 pt from the card edge on a 402 pt screen. | `components/flow/ChecklistSection.tsx`, `components/flow/TodoItem.tsx` | Drop the section rail where its items carry their own rail; decide with C2.3, which already decides the other bars. |
| 12 | Library; Pro light | `N/pro_light_default_library.png` | The "OFFLINE COLLECTION" badge's fill is almost the page colour in light, so it reads as loose capitals beside "665 references"; in dark it is a clear pill. | `features/Discovery.tsx:433`, `components/ui/clinical.tsx:105` (slate `fill` on the page) | Use the surface fill for a badge drawn on the page ground, or set the words as a caption with no fill. |
| 13 | Wrap up and capture sheets, largest text; SE dark (native), Pro Max dark (web) | `N/se_dark_largest_log-wrap=1.png`, `W/capture__promax__dark__largest.png` | The sheet's bar scales with the text: "Close" and "Crisis" stack and take the top third of an SE screen. The navigation bar caps its text. | `features/CaseEditorSheet.tsx` (bar around :370) | Cap the sheet bar's text at `BAR_TEXT_MAX_SCALE`, as `NativeShellTabs.ios.tsx:104` does. |
| 14 | Log tab backup note; Pro light, Pro Max dark | `N/pro_light_default_log.png`, `N/promax_dark_default_log.png` | Two loose sentences on the page between the "Logged" fold and "Shortcuts", the first in body ink and the second muted, with no heading: they read as stray text. | `features/log/` (BackupNudge, used at `app/(tabs)/log/index.tsx:121`) | Give the note the section's group label ("Backup") and one text role for both lines; no new surface (D-61). |
| 15 | Log, largest text; SE dark (native), Pro Max dark (web) | `N/se_dark_largest_log.png`, `W/log__promax__dark__largest.png` | The "…" button's three dots grow with the text to about 60 pt wide while every other icon stays small. | `app/(tabs)/log/index.tsx` (the more button beside `Segmented`) | Draw the dots with `Icon` (ellipsis) at the capped icon size. |
| 16 | Log and weekly review headings, largest text; Pro Max dark (web) | `W/log__promax__dark__largest.png`, `W/weekly-review__promax__dark__largest.png` | A count wraps alone: "Ready to file / (1)", "3 last week / (-1)". | `features/CaseList.tsx`, `app/weekly-review.tsx` | No-break space before the bracket. |
| 17 | Preferences folds, largest text; Pro Max dark (web) | `W/today-about__promax__dark__largest.png` | The fold's chevron drops to a line of its own under the title, leaving an empty band at the bottom of the card. | `components/ui/Appear.tsx` (Accordion header) | Keep the chevron in the title row, aligned to the first line. Not confirmed on a native picture. |
| 18 | OR tab, "Display" control; Pro light, Pro Max dark | `N/pro_light_default_or.png` | Muted plain text and a chevron beside the bordered Crisis button, and its chevron is larger than the fold chevron two rows below ("2 prep steps left"). | `app/(tabs)/or/index.tsx:404-405`, `components/ui/Appear.tsx` | One chevron size for both (the kit `Icon` at 20). |
| 19 | Weekly review date line, largest text; SE dark | `N/se_dark_largest_weekly-review.png` | The range breaks inside its dates: "Week of Mon / 21 Dec to Sun / 27 Dec". | `app/weekly-review.tsx` | No-break spaces inside each date ("Mon 21 Dec"). |
| 20 | Today, first run; Pro Max light and dark | `N/extra_promax_light_default_firstrun-unlocked_today.png` | The Pace tile holds one caption line ("Set your residency start") and about 40 pt of empty space beside a This week tile that is full. | `app/(tabs)/today/index.tsx:368` | Centre the caption in the tile, or draw the empty ring above it so both tiles have a figure. |
| 21 | Drug page heading; SE light (web) | `W/library-drug-1__se__light.png` | A subheading wraps with the class alone on line two: "Healthy adults younger than 65, ASA / I–II". | `features/DrugDetail.tsx` (population heading) | Join "ASA" to its class with a no-break space at draw time only. The string is clinical: check rule 24 before doing it, and leave the content file as it is. |

## 2. For C9 (crisis and v1 screens; not for C2.R)

| Screen, device | Picture | What |
|---|---|---|
| `or/crisis`, SE dark largest | `N/se_dark_largest_or-crisis.png` | The lead sentence fills the first screen; no scenario row is in view without a scroll. |
| `or/crisis/mh`, largest text | `N/se_dark_largest_or-crisis-mh.png`, `W/or-crisis-malignant-hyperthermia__promax__dark__largest.png` | The "CRISIS REFERENCE · CALL FOR HELP" badge wraps to two lines; the amber notice's icon sits alone on its own row above the text. |
| `or/crisis/mh`, Pro light | `N/pro_light_default_or-crisis-mh.png` | The "Action acknowledged" box is drawn about 20 pt; the case checklist's box is about 27 pt. |
| `appstore/crisis/high-spinal`, Pro, Pro Max | `N/pro_light_default_appstore-crisis-high-spinal.png` | The title is shown twice within 60 pt (bar and card); the "i" at each step's right edge is about 18 pt and looks like a small target. |
| `appstore/crisis/high-spinal`, Pro Max dark | `N/promax_dark_default_appstore-crisis-high-spinal.png` | Step 6's number square is teal where 1 to 5 are rose; say whether that is meant. |
| `appstore/calculators`, Pro light | `N/pro_light_default_appstore-calculators.png` | About 45 pt of empty space under "Type a value" in each slider card. |
| `appstore/calculators`, SE dark largest | `N/se_dark_largest_appstore-calculators.png` | The chip grid has an odd count at two columns: "Drip" sits alone at full width. |

## 3. Seen and left out, with the reason

- Today's Pace and This week tiles have unequal widths (191 pt and 163 pt on the Pro): meant, `app/(tabs)/today/index.tsx:137-140`.
- Library's four ways in change order at the largest text (Crisis first): meant, S-204, `features/Discovery.tsx:533`.
- "Case done · log it" is outlined on OR and filled on the case page: meant, S-108, `app/(tabs)/or/index.tsx:269`.
- Row text showing through the glass tab bar on Today, Plan, Library and the MH page on the Pro and Pro Max: the same fault as S-833 item 12 (SE), which is closed against C2.5; add these devices there.
- The Face ID square on the first-run and locked pictures has no glyph: the system's prompt in the simulator, not Gas.

## 4. Not looked at

- No native picture exists for the SE in light at default text, or for the Pro Max at the largest text; those two were
  read from the web export, which draws the JavaScript tab bar and header, not the native ones. Items 9, 16, 17 and 21
  rest on web pictures only.
- The 20 dose-line frames (`N/extra_se_light_largest_library-*`) were not opened; the end critic read them.
- Web shots in light at the largest text, dark at default, and all Pro Max light web shots were not opened.
- `shots/c1-4/extra-after/`, the contrast and unit-wrap folders, and the catalogue screen (a developer page) were not judged.
- Increased contrast, OR-dim outside the OR tab, Bold Text, press states, motion, VoiceOver, sheets not in the matrix
  (filing, case editor, finish case), and anything below the first screen of a route were not seen.
- Sizes are read from the pictures with a ruler in pixels, not from the running app; no fix was tried.
