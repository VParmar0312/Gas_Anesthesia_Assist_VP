# Papercuts seen in the native baseline at HEAD (craft C0b, 24 Dec 2026)

Three readers each looked at every picture of one simulator in the scripted baseline (84 per device: 21 routes, light
and dark, default and largest text) and listed up to ten small visual faults. This is the merged list, for the next
build session's papercut pass (program §4.8). Devices: Gas SE and iPhone 17 Pro (iOS 26.2), iPhone 18 Pro Max
(iOS 27.2). File names are those of the baseline folder (`scratch/ultracode/c0b/native/baseline/`, local, not in the
repository). Nothing here was fixed in C0b. Clinical wording was not judged.

| # | Where | What | Seen on |
|---|---|---|---|
| 1 | `or/crisis/mh`, largest text, page title | "Malignant hyperthermia" breaks inside the word ("hypertherm / ia"). Same on the catalogue title ("Component / s") and on "File: Tonsillectomy" ("Tonsillectom / y") | SE, Pro, Pro Max |
| 2 | Today, default text, tab bar | Labels cut along their lower edge and "Library" shortened to "Libr..."; the bar is whole on every other picture of that device | SE (both schemes) |
| 3 | `capture` sheet header | Crisis is a solid filled block (crimson with white text in light, bright pink with black text in dark); every other Crisis control is the tinted pill. In dark it is the loudest thing on the sheet | SE, Pro, Pro Max |
| 4 | `or/crisis/mh`, largest text, amber caution card | Wider than every other card on the page (about 6 pt from the screen edges against the 16 pt gutter); lines up at default size | Pro, Pro Max |
| 5 | `log?wrap=1`, largest text, bottom bar | The bar behind "Log a case" stops 60 to 100 pt above the bottom edge and the page ground shows under it | Pro, Pro Max |
| 6 | Pinned bottom button at largest text (`or`, case page, `log`) | The pinned action takes about a quarter of the screen and slices the content behind mid-line; "Case done ·" leaves the middle dot hanging at the end of line one | SE |
| 7 | Icons beside enlarged text (Today's paste row, Library tiles, OR tools search, v1 calculator chips) | Icons stay at default size next to text three times larger, and sit off the first text line | SE, Pro, Pro Max |
| 8 | `capture`, largest text, Paste control | Only an enlarged icon shows, alone, with no "Paste" word | Pro |
| 9 | Library, largest text, search field | The placeholder stays at default size inside a field grown to the large height (the OR tools field's placeholder does scale) | SE |
| 10 | Segmented controls in dark (Cases / Progress; Prep / In room / Log) | The selected segment is darker than the track, so it reads as pressed in; in light it is the raised one | SE, Pro |
| 11 | v1 calculators, chip grid | Row gap about a quarter of the column gap; "Antibiotic" touches both side borders of its chip | SE, Pro, Pro Max |
| 12 | OR tools and crisis lists, behind the tab bar | Row text under the glass bar stays readable enough to collide with the tab labels; the list needs a bottom inset or a stronger fade | SE |
| 13 | Plan, default text | Uneven gaps: about 70 pt between the Tomorrow card and "Get ready" against 12 pt between a label and its card | Pro, Pro Max |
| 14 | Block page (`library/block-adductor-canal`), Images card | The picture is about a third of the card's width, left-aligned, its caption wrapped to the picture's width | Pro, Pro Max |
| 15 | v1 crisis page (`appstore/crisis/high-spinal`), header | "Back" runs to the edge of its pill at largest text, and is a different control from every other Back (teal, small chevron) | Pro Max |
| 16 | OR tools, section cards | The first row of each card has about twice the space above it that the rows have between them; one subtitle is cut with an ellipsis where others wrap | Pro Max |
| 17 | Preferences (`today/about`) | Each row opens with a typed "+" as its disclosure mark where the rest of the app uses a chevron | Pro Max |
| 18 | `log?wrap=1` sheet header | Crisis is a tall rounded square while the header Crisis above it is a pill; in dark the page behind is barely dimmed | SE |

From the tap-only states (60 pictures):

| # | Where | What | Seen on |
|---|---|---|---|
| 19 | `tool/apfel`, largest text | The caution box is about 3,000 pt tall: two full swipes before the first question | Pro |
| 20 | Filing screen, dark | The mock sign-in web view stays white | SE, Pro, Pro Max |
| 21 | "Ready to log" sheet, largest text | Still drawn in light colours 2 s after the system switched to dark; seen once, not reproduced | Pro |

Not a fault, recorded so a pixel comparison does not trip on it: in dark, the OR tab routes and the two v1 routes are
drawn warm black with sand text (the OR palette), every other route navy with white text; the status-bar clock differs
per picture; the `capture` note field shows a blinking caret.
