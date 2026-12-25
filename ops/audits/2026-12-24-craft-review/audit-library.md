# Audit: Library and reference (area "library-reference")

Read-only design audit, 24 Dec 2026, of the Library root and search, drug pages, case setup pages, nerve block pages
and images, labs and anticoagulation, favourites, notes, add to case, and the v1 references screen.

Where this file is: plan mode allowed one writable file, so the full report is here and not under
`scratchpad/reports/`. Nothing in the repository was changed; no build, export, simulator or network call to ACGME ran.

Path prefixes used below:

- `EXPO` = `/Users/viren/Developer/Gas-TestFlight/expo`
- `WEB` = `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web` (web export of HEAD, 24 Dec)
- `S5` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s5/native/end` (native simulator, 22 Dec)
- `S6` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s6`
- `S10` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s10/shots`
- `BASE` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/baseline/native` (17 Dec, before the redesign)

---

## 1. One-screen summary

- **Where it stands.** The Library is disciplined and safe: colour meaning holds (slate everywhere, rose only on
  Crisis), doses are set in tabular numerals with muted units, every dose keeps its source line, nothing is folded,
  search is typo-tolerant and the keyboard's Search key opens the top hit. Against the 17 Dec baseline
  (`BASE/pro_light_default_library.png`) the root lost its rainbow tiles and chip wall. That is the "competent" part.
- **What keeps it from exceptional.** It still reads as a web page inside a native shell. Browsing is a state swap on
  one screen, not navigation (no Back, no swipe-back, title never changes). The root spends its first about 115 pt on a bar
  that holds one gear, then a hand-built search box that scrolls away. Rows answer a touch with an instant opacity
  change. Icons are Lucide in grey squares under an SF Symbols tab bar. Nothing in the area moves, peeks, pins or
  remembers except the keyboard.
- **The three screens that most need redesign.** (1) The block page: the ultrasound image, which is why a resident
  opens the page, sits below a button, a header band, a photo strip and a chip row, and the viewer is a fade modal with
  a "Close" text button. (2) The drug page's dose block: the heaviest element is a band that says "Dosing context", two
  unlabelled dose blocks from two sources follow each other, and at the largest text on an iPhone SE the first screen
  shows no dose at all. (3) The setup page: on an SE the whole first screen is title, summary, a button, a panel for
  one calculator and a chip row; the checklist starts on screen two.
- **Largest single flow fix.** Make the four "ways in" and Pharmacology real pushed list screens with native titles,
  Back and swipe-back, and move search into the native bar. That removes the "Browse by type" chip wall, the in-place
  swap and the scroll-away field in one change.
- **Signature moments proposed.** An "answer in search" top hit that shows the dose in the results; an atlas hero with
  press-and-hold to hide labels; a dose table that can show "for 70 kg" from the open case; a Library shelf that knows
  tomorrow's case.
- **Decisions needed.** Per-image credit line placement (D-40), the weight-dose flag (S-098 and S-152, attending
  review), hiding the repeated category badge on the v1 references cards (D-12), and whether "ADULT REFERENCE DRAFT"
  may stay on a user-facing page (AGENTS.md Part 2 §5).

## 2. What was looked at

Screenshots viewed first-hand (24): native `S5/pro_light_default_library.png`, `S5/se_dark_default_library.png`,
`S5/pro_light_largest_library.png`, `S5/se_light_largest_library.png`, `S5/pro_light_default_library-drug-1.png`,
`S5/pro_dark_default_library-drug-1.png`, `S5/se_dark_largest_library-drug-1.png`,
`S5/se_light_largest_library-drug-1.png`, `S10/c-library_q_____.png`, `S10/b-library-rx-esmolol.png`,
`S10/b-library-drug-28.png`, `S6/shots/native/s7/drug-17-after.png`, `S6/shots/native/note-typed.png`,
`BASE/pro_light_default_library.png`; web `WEB/library__promax__light.png`, `WEB/library-drug-1__promax__dark.png`,
`WEB/library-drug-1__se__light.png`, `WEB/library-setup-lap-chole__se__light.png`,
`WEB/library-setup-lap-chole__promax__light.png`, `WEB/library-setup-lap-chole__promax__dark.png`,
`WEB/library-block-interscalene__promax__light.png`, `WEB/library-block-interscalene__se__dark.png`,
`WEB/appstore-references__promax__light.png`, `WEB/appstore-references__se__dark.png`; plus
`S6/rev/s7-241-pd3YvZ/held-library_drug-1-se.png` (page end) and `S6/rev/critic361/1_rx-atropine.png`.

Limits of the evidence: every web shot is one viewport (860 x 1864 or 750 x 1334), not a full page, so anything below
the first screen is judged from code plus the two page-end shots. There is no screenshot of search results with text
typed, of a facet list, of the image viewer, of Labs or of Anticoagulation in the folders given; those are judged from
code and marked "from code". `WEB/report.json` reports 0 overflow, 0 cut and 0 broken words on all 144 shots.

Code read in full: `features/Discovery.tsx`, `app/library/[id].tsx`, `features/DrugDetail.tsx`, `DoseLine.tsx`,
`DoseJump.tsx`, `BlockImages.tsx`, `EntryNote.tsx`, `FavoriteIcon.tsx`, `Pressable.tsx`, `SearchLibraryButton.tsx`,
`features/case/AddToCase.tsx`, `services/librarySearch.ts`, `components/ui/clinical.tsx`, `CitationPanel.tsx`,
`PressableScale.tsx`, `Skeleton.tsx`, `EmptyState.tsx`, `components/flow/NumberChip.tsx`, `features/Labs.tsx`; read in
part: `components/ui/index.tsx` (Screen), `Row.tsx`, `Choice.tsx`, `Appear.tsx`, `Icon.tsx`, `Symbol.ios.tsx`,
`MotionStack.tsx`, `components/shell/NativeShellTabs.ios.tsx`, `features/Anticoagulation.tsx`,
`features/CaseChecklist.tsx`, `app/appstore/references.tsx`, `content/regional.ts`, `content/flags.ts`.

## 3. Scores (1 to 5)

| Rubric line | Score | Why |
|---|---|---|
| Hierarchy | 3 | One focal element is missing on the root, setup and block pages; the drug page's heaviest element is a label |
| Typography | 4 | Dose numerals, units and source lines are well set; caps overlines and three-line titles pull it down; AX5 first screens fail (see a11y findings) |
| Colour | 4 | D-60 holds everywhere seen; the cost is a grey sameness that icons do not relieve |
| Native feel | 3 | Native tabs and bar, but in-place facets, a custom search box, Lucide icons, no context menus, no large title |
| Motion | 2 | Area has one animation (a 160 ms fade on a fold); press states are instant; the viewer fades |
| States | 3 | Empty state exists and is plain; no loading shape for header icons; no "nearest match"; success is a swapped label |
| Craft | 3 | Two row systems, two icon systems, border-plus-fill rows at page ends, card in card on Labs |
| Delight | 2 | Nothing in the area rewards use; the best moment is the Search key opening the top hit |

Any line at 3 or below is a must-fix by the program's own rubric (`ops/prompts/ULTRACODE-PROGRAM.md:169`).

## 4. Flow walks

Counts are taps; typing is counted as one step.

| # | Goal | Steps today | Taps | Reading load and dead time | Verdict |
|---|---|---|---|---|---|
| F1 | A drug dose, from another tab | Library tab, tap field, type "prop", Search key | 3 + typing | Result opens on the dose; no dead time (bundled) | Good. Could be 2 + typing with the dose shown in the result (big idea A) |
| F2 | The same from Today | Today's search bar (opens Library focused), type, Search key | 2 + typing | Same | Good |
| F3 | Browse drugs by class | Library tab, scroll one screen to "More in Library", Pharmacology, class chip, row | 4 + scroll | Pharmacology swaps the root in place: 8 type chips, a class scroller, a count line, then 40 rows and a "Show 40 more" button (`Discovery.tsx:583-618`, `:719-725`) | Weak: no Back, no index, no section headers |
| F4 | Back from a facet to the root | Find and tap the "All" chip | 1, but hidden | Swipe-back does nothing; title still "Library" (`Discovery.tsx:431`, `:583-594`) | Broken mental model |
| F5 | The interscalene ultrasound view | Library tab, Nerve blocks tile, row, scroll past Add to case, Images band, area strip, Side chips, probe strip | 3 + about 2 screens of scroll on SE (from code, `BlockImages.tsx:405-428`; not measured) | The first image on screen is a 220 pt area photo (`WEB/library-block-interscalene__se__dark.png`) | Weak: the spec's "image starts at about 150 px" (`ops/v3/fable/04-DESIGN-SYSTEM.md:566`) is not met for the scan |
| F6 | Zoom an image and compare with the next | Tap image, pinch, Close, scroll, tap next image | 3 per image | Viewer shows one image; no paging, no double-tap (`BlockImages.tsx:95-237`) | Weak |
| F7 | Save a favourite, find it later | Star (1). Later: Library tab, scroll past the tiles, row | 1, then 2 + scroll | Favourites sit below about 290 pt of tiles (`Discovery.tsx:565-579`) | Fair |
| F8 | Add a page to tomorrow's case | "Add to case · Lap chole · Tomorrow" | 1 | Label swaps to "On the case · open …", light haptic (`AddToCase.tsx:76-85`, `:98`) | Good function, no confirmation moment |
| F9 | Write a note on a page | Note icon, type, Save note | 2 + typing | Editor opens as a card in the page body under Add to case, with two stacked full-width buttons (`EntryNote.tsx:116-143`) | Works; reads as a web form |
| F10 | Anticoagulant hold time | Library tab, scroll, Anticoagulation, pick one of 19 agent chips | 3 + scroll | A caps badge and an amber notice come before the first control; 19 chips wrap over several rows (`Anticoagulation.tsx:40-55`; 19 agents counted in `content/anticoagulation.ts`) | Weak |

## 5. Screen by screen

### 5.1 Library root (`/library`)

Built by `features/Discovery.tsx:431-764` on the kit `Screen`.

What works

- Search first, then four ways in, with Crisis kept on the first screen at every text size (`Discovery.tsx:488-561`;
  AX5: `S5/se_light_largest_library.png` shows Crisis directly under the field).
- Slate tiles with one rose tile is the right reading of D-60; a large step up from `BASE/pro_light_default_library.png`.
- Favourites and Recently opened appear only when they have rows (`Discovery.tsx:565-579`).
- Lock-aware: recents, favourites and searches vanish while locked (`Discovery.tsx:282-285`, `:457`, `:565`).

What does not

1. **about 115 pt of chrome for one gear.** The native bar holds only the Preferences gear (and Feedback on tester builds),
   then the in-page title, then the field: the field starts at about 185 pt on a Pro and the first tile at about 255 pt
   (`S5/pro_light_default_library.png`, 1206 x 2622 at 3x: title baseline about 160 pt, field top about 183 pt).
2. **The search field is a web form control.** A bordered 56 pt box with radius 12 that scrolls away with the page
   (`Discovery.tsx:934-1014`). No Cancel, no scope bar, no sticky behaviour. Apple's guidance for an inline field is to
   put it above the list it searches and consider pinning it while scrolling
   (https://developer.apple.com/design/human-interface-guidelines/search-fields).
3. **The ways in are not navigation.** Three tiles and Pharmacology call `setKind(...)` (`Discovery.tsx:500`, `:508`,
   `:516`, `:631`); the fourth tile and the other five rows push real screens. Two rows that look identical behave in
   two ways. After a facet tap the root's blocks are replaced by an 8-chip "Browse by type" wall
   (`Discovery.tsx:583-594`, `services/librarySearch.ts:13`), the same wall the baseline had.
4. **Static navigation outranks the resident's own things.** Tiles (about 290 pt) come before Favorites and Recently
   opened. For a resident who has used the app for a month the tiles are the least useful rows on the screen.
5. **A row spent on a count and a caps badge.** "664 references" and "OFFLINE COLLECTION"
   (`Discovery.tsx:414-428`), then a footer sentence that says the same (`Discovery.tsx:759-762`). The two shots
   disagree on the number (664 native, 665 web), which is what a count nobody needs invites.
6. **Every icon sits in the same grey rounded square** (`clinical.tsx:118-145`), and the glyphs are Lucide while the
   tab bar under them is SF Symbols (`S5/pro_light_default_library.png`). The design system asks for SF Symbols on iOS
   behind the `symbols` map (`ops/v3/fable/04-DESIGN-SYSTEM.md:136-138`); `components/ui/Icon.tsx` does that, but
   `IconBox` and `SymbolGlyph` draw Lucide on every platform (`clinical.tsx:127-142`, `:151-157`).
7. **Touch feedback is an instant swap.** Tile: fill and opacity 0.85 (`clinical.tsx:337-339`); rows: opacity 0.75
   (`Discovery.tsx:155`, `:821`, `:905`). The kit's animated `PressableScale` (90 ms, scale 0.97) is not used here.
8. **Recent searches are outlined buttons** under a caps label, with "Clear recent searches" as one more button in
   the same wrap (`Discovery.tsx:457-485`): the control that clears looks like a search.
9. **At AX5 the hierarchy flattens.** Row titles draw as large as the page title
   (`S5/pro_light_largest_library.png`: "Crisis", "Case setups" and "Library" are the same size), with a 36 pt icon box
   on its own line above each, so two and a half ways in fit a Pro screen.

Redesign

- **Bar and title.** On iOS: a native large title "Library" that collapses into the bar, and the native search bar
  under it (`headerSearchBarOptions`, with `placement` and, on iOS 26, `allowToolbarIntegration`; documented at
  https://docs.expo.dev/router/advanced/stack/). Web keeps `LibrarySearchField` (the gates run on the web export).
  The gear moves into the bar's trailing item as today. Not verified: how the kit `Screen`'s own in-page title
  (`components/ui/index.tsx:483-494`) and `useTitleOnScroll` coexist with a native large title; the builder should
  prototype on `/library` only and measure the title-to-field distance before and after.
- **Focus state.** When the field takes focus the root's blocks fade out over 160 ms (`metrics.motion.settleMs`,
  ease-out, opacity only) and a search landing fades in: "Recent" as plain rows with a clock glyph and a trailing
  "Clear" text button in the section header, then "Suggested for your next case" (big idea E). Reduce Motion: swap.
- **Order.** Field; a one-row **Pinned** strip (favourites as 44 pt pills with a glyph and the title, horizontal
  scroll, 56 pt in glove mode); the four ways in as a compact 2 x 2 (see next); Recently opened (three rows); Browse
  (the six "More in Library" rows). One caption at the very end: "664 references, all on this phone."
- **Ways in, compact.** Tile height drops from about 128 pt to 64 pt: glyph left (22 pt, no square), title in
  `cardTitle`, no subtitle, no chevron (a tile is plainly a button). Crisis keeps its rose glyph and a rose-tint fill,
  the only tinted tile. Press: `PressableScale` with `scale`, 90 ms in, 160 ms out.
- **Icons.** `IconBox` and `SymbolGlyph` draw through `Icon` (SF on iOS, Lucide on web). Drop the grey square in list
  rows; keep a tinted square only where colour means something (Crisis).
- **AX sizes.** From AX1: row titles in weight 400 (size already carries the emphasis), no icon line, no detail line.
  Close test: on SE at AX5 the field and all four ways in begin above 667 px (today two and a half:
  `S5/se_light_largest_library.png`).

### 5.2 Search and results (from code; no screenshot with text typed exists)

What works

- Deferred query, typo-tolerant ranking, aliases, the resident's own notes and cases in one search
  (`Discovery.tsx:310-351`, `services/search.ts:41-70`).
- The best reference leads, "Your cases" follow, two at most until asked (`services/librarySearch.ts:99-116`).
- The Search key opens the top row, and refuses to guess between two drugs that share a short name
  (`Discovery.tsx:378-398`).

What does not

1. **A result does not answer.** A drug row shows a kind overline, the title and the catalog summary; the dose needs
   the page. (`Discovery.tsx:171-194`.)
2. **Kind labels are catalog jargon in capitals.** `entry.kind.toUpperCase()` (`Discovery.tsx:176-186`) prints "TOOL",
   "DRUG" and, for a nerve block, "TOPIC" (blocks are topics in the catalog: `services/librarySearch.ts:3-4`).
3. **No match emphasis and no sections beyond top, cases, more.** A query that matches 40 rows is one flat list with
   a "Show 40 more (40 of 212 shown)" button (`Discovery.tsx:719-725`).
4. **A facet chosen earlier filters silently** and is named in a line of muted text with a text button
   (`Discovery.tsx:442-456`), where iOS uses a scope bar.
5. **No-results is a dead end.** Icon, "No matching references", one hint and a Clear button
   (`Discovery.tsx:737-757`). The engine can already rank near matches (`services/search.ts:18`, `near`).

Redesign

- **Top hit card** (big idea A). The first result is a card on the surface colour: glyph, title, kind in sentence
  case ("Drug", "Nerve block", "Case setup"), and for a drug its first dose as the page draws it (`NumberChip` plus the
  page's own source line, from `drugPage(...).chip` and its cite) so D-86's source line travels with the number. For a
  block: its thumbnail and volume line. For a tool: "Open calculator". Tap opens the page. No dose is computed.
- **Sections with counts.** "Drugs 4", "Nerve blocks 2", "Case setups 3", "Tools 1", "Your cases 2" as small section
  headers (`label` role, sentence case). Rows are the kit's flat rows; the matched substring in weight 600.
- **Scope bar while typing.** A single-line horizontally scrolling chip row under the field: All, Drugs, Blocks,
  Setups, Tools, Labs, Your cases, each with its count for the current text. Default All (HIG: default to the broader
  scope, https://developer.apple.com/design/human-interface-guidelines/search-fields).
- **Paging.** Load the next page when the list nears its end instead of a button; the button stays as the VoiceOver
  and web fallback.
- **No results.** "Nothing for "zzqx"." Then, if a scope hid matches: "3 matches in other types" as the one action;
  else the three nearest titles as rows under "Closest". Budget: 14 words and one action
  (`ops/v3/fable/04-DESIGN-SYSTEM.md:386`).
- **VoiceOver.** Announce the count when results settle ("12 results"), as the design system asks
  (`ops/v3/fable/04-DESIGN-SYSTEM.md:394-395`). Not verified whether an announcement exists today; none is in
  `Discovery.tsx`.

### 5.3 Facet lists: Case setups, Nerve blocks, Calculators, Pharmacology (from code)

Problem: these are the same `SearchPage` with `kind` set (`Discovery.tsx:292-304`, `:583-618`). There is no screen
transition, no Back, no title change and no list structure; the drug facet adds a second horizontal chip scroller of
classes (`Discovery.tsx:595-617`).

Redesign: one pushed list screen per way in (`/library/browse/[kind]`, or the existing `?kind=` link pushed as its own
route), built once and reused.

- Native bar title: "Nerve blocks" and so on; native Back and swipe-back; its own search scoped to the kind.
- **Drugs:** sectioned by class with sticky headers (the classes are already the catalog summaries,
  `Discovery.tsx:361-364`); each row: name, then its first dose line and source line as the catalog summary gives them
  (whole, D-86). A single segmented control "By class | A to Z".
- **Nerve blocks:** sectioned by region (upper limb, lower limb, trunk, neuraxial; grouping not verified in
  `content/regional.ts`, the builder checks what the data holds), each row with a 56 pt square thumbnail of its scan
  where one exists (20 labelled scans in `content/blockImages.ts`) and the summary line. A thumbnail is the one place
  in the Library where a picture can replace a grey icon.
- **Case setups:** sectioned by specialty if the catalog holds it (not verified); row: procedure name without
  ": case setup", then position and duration from `setupGlanceChips` as a quiet second line.
- **Calculators:** as OR tools already lists them; reuse that screen rather than a second list.
- Close test: from any list, the system swipe-back returns to the root with the root's scroll position kept.

### 5.4 Drug page (`/library/drug-1`, `/library/rx-*`)

Built by `features/DrugDetail.tsx` from `features/drugPage.ts`.

What works

- The dose typography is the best thing in the area: tabular numerals at 22/28 for the focal dose, 17/25 for the
  rest, units muted at regular weight, ranges that never break at the dash (`DoseLine.tsx:39-117`,
  `S10/b-library-rx-esmolol.png`).
- One quiet source line under each dose (`DrugDetail.tsx:91-97`); every section open (rule 14 in the file's comments,
  `DrugDetail.tsx:310-312`).
- The sections below the dose are one surface with hairlines, not a panel each (`DrugDetail.tsx:104-111`).
- HEAD already draws propofol's v1 line as one row per use (`WEB/library-drug-1__promax__dark.png` against the older
  `S5/pro_dark_default_library-drug-1.png`, where it ran on as one sentence).

What does not

1. **The loudest element is a label.** On pages with a context line the dose sits in a `Panel` whose tinted header
   band reads "Dosing context" with an icon box and up to five lines of scope text (`DrugDetail.tsx:263-266`,
   `clinical.tsx:232-238`). On glycopyrrolate the band is about 155 pt tall before any dose
   (`S10/b-library-drug-28.png`). The band's icon differs by category (pill on propofol, clipboard on glycopyrrolate
   and sugammadex), which reads as noise.
2. **Two dose blocks, no explanation.** Propofol shows the label rows (2–2.5 and approximately 1–1.5 mg/kg) with
   "Source: FDA label (propofol)", then a second unlabelled block (1.5–2.5 mg/kg induction, 100–200 and 25–75
   mcg/kg/min) with a second source line, then a caveat that begins "Induction only", directly under two rows that
   are not induction (`DrugDetail.tsx:184-247`, `WEB/library-drug-1__promax__dark.png`). A resident sees two induction
   ranges and has to work out that they are two sources.
3. **Rows are sentences, not a table.** Population above, amount below, titration sentence below that, each at the
   left edge. The design system's own sketch is a two-column table (`ops/v3/fable/04-DESIGN-SYSTEM.md:527-531`).
4. **At the largest text on SE the first screen has no dose.** Title, a three-line subtitle and "Dosing context"
   fill 667 pt (`S5/se_light_largest_library-drug-1.png`, `S5/se_dark_largest_library-drug-1.png`). The subtitle
   (brand name and class) scales without a cap (`components/ui/index.tsx:494`).
5. **Controls in the reading column.** "Add to case" is a full-width outlined button between Contraindications and
   Pediatric dose (`S10/b-library-rx-esmolol.png`, `DrugDetail.tsx:296`), "View: Quick | In-depth" is a labelled chip
   row (`DrugDetail.tsx:302-309`), "Dose to case notes" is a second full-width outlined button near the end
   (`DrugDetail.tsx:345`, `S6/rev/s7-241-pd3YvZ/held-library_drug-1-se.png`). Three outlined bars that look alike:
   the "control that looks like every other control" anti-pattern (`ops/prompts/ULTRACODE-PROGRAM.md:171-172`).
6. **Page end changes visual language.** Related references are separate cards with a border, a fill and a 4 pt left
   accent (`Discovery.tsx:156-164`, `S6/rev/s7-241-pd3YvZ/held-library_drug-1-se.png`): border and fill together
   (rule 2), after a page of grouped rows. Sources is an accordion of cards, each with an outlined button that ends in
   a "↗" glyph (`CitationPanel.tsx:62-75`, `:119-124`).
7. **No way around a long page.** Dose, caution, contraindications, pediatric, mechanism, onset, textbooks, context,
   related, sources: one scroll, no index.
8. **Header icons arrive late.** The star and the note icon render nothing until their stores load
   (`FavoriteIcon.tsx:39`, `EntryNote.tsx:53`), so the bar's trailing group is "Crisis" alone and then widens
   (`S6/shots/native/s7/drug-17-after.png` shows a drug page with Crisis alone in the capsule). Not verified on a
   device how long that lasts.
9. **Sugammadex opens on a pointer, not a dose.** The first line under the band is "See the linked reversal
   reference for agent- and depth-specific 2, 4 and 16 mg/kg contexts" and the doses by depth come second
   (`S6/shots/native/s7/drug-17-after.png`). This is content order, not layout: a clinical-content row, not a design
   unit.

Redesign: `DoseTable` (a new component that replaces the `doses` fragment at `DrugDetail.tsx:180-248`)

- **Layout.** One surface (radius 22, the surface fill, no band). Above it, outside the surface, the context line as
  a caption in the `secondary` role, muted, no icon ("US label · adult IV induction"; the stored words, unchanged).
  Inside: groups, one per source. Each group is rows of two columns: left the use or population in the body role
  (wraps to three lines), right the amount, right-aligned, numerals tabular; the first row of the first group takes
  `numeralLarge` (22/28, 600), every other amount `numeral` (17/25, 600); unit and route muted at 400 beside the
  number. A titration sentence, where one exists, runs full width under its row in the body role. Each group ends
  with its one source line (`secondary`, muted), then a hairline. Left column 44 percent, right 56 percent; from
  `ACCESSIBILITY_SCALE` (1.35) the row stacks, use above amount, as `DoseRows` already does (`DoseLine.tsx:137-153`).
- **The caveat** ("Induction only. …") moves directly under the label group it describes, not under the last group.
- **Nothing is reworded, removed or folded** (D-12, D-86). The change is alignment, grouping and order of the caveat.
  The words "approximately" and comparison signs stay in the amount cell as text.
- **Large text.** Cap the subtitle at 2 lines and `maxFontSizeMultiplier` 1.5 (it is a brand name and a class, not a
  dose or a caution), and with no band the first amount begins on the first screen. Close test: on SE at AX5 the top
  of the first dose numeral is above 667 px (today it is not on the screen).
- **Weight** (big idea C; needs the S-098 flag decision): a trailing "70 kg" pill in the table's first row header
  that, when tapped, fills from the open case or opens a keypad; each per-kg row then shows a second right-aligned
  line "= 140–175 mg" in `numeral`, muted label "for 70 kg". When the weight changes the product lines use the
  existing `Rise` (6 pt, 160 ms, `components/ui/Appear.tsx:46-52`). The arithmetic and its tests already exist
  (`features/DoseForWeight.tsx`, `tests/dose-for-weight.test.ts`).

Redesign: the rest of the page

- **Actions leave the reading column.** A pinned footer (the kit's `ScreenFooter`, `components/ui/index.tsx:80`)
  shown only while a case is open: one row, "Add to Lap chole · Tomorrow" as the page's single secondary action and,
  on a drug page, a trailing "Dose to notes" icon button. After a tap the label cross-fades (160 ms) to "On Lap
  chole" with a check glyph and becomes "Open case". Light impact stays (`AddToCase.tsx:98`). No footer when no case
  is open, so the page is pure reference.
- **View.** "Quick | In-depth" becomes the kit `Segmented` (`components/ui/Segmented.tsx`) in the section list's
  header row, right-aligned, no "View" label; shown only where `page.depth` is true, as today.
- **On this page** (big idea D): after the title scrolls under the bar, a 36 pt strip pins under it with section
  names (Dose · Cautions · Pediatric · Kinetics · Textbooks · Sources); tap scrolls with the existing
  `useScreenPlace().toTop` (`components/ui/index.tsx:240-250`, already used by `DoseJump.tsx:43`). Appears with a
  160 ms fade; the active name follows the scroll. Hides nothing.
- **Related** becomes one grouped list (`EntryRow flat` in a `RowGroup`); **Sources** uses the row variant that the
  crisis page already has (`CitationPanel.tsx:80-118`), with "Open source" and an SF `arrow.up.right` icon in place
  of the "↗" character.
- **Star.** On iOS the SF Symbol `star` to `star.fill` with a bounce (`expo-symbols` `animationSpec` with effect type
  `bounce`, present in `EXPO/node_modules/expo-symbols/build/SymbolModule.types.d.ts:93-131`); on web the Lucide star
  scales 1 → 1.18 → 1 over 180 ms. Reduce Motion: fill change only. While the store loads, draw the star and the note
  icon muted and disabled in their 44 pt slots so the bar never changes width.

### 5.5 Case setup page (`/library/setup-lap-chole`)

Built by the generic branch of `app/library/[id].tsx:136-328` plus `features/CaseChecklist.tsx`.

What works

- The glance row ("Position Supine") is the right idea: a labelled fact, not a heading (`[id].tsx:183-192`).
- "Make it mine" is a real, useful commitment, and the checklist counts progress.
- The tools for the case are one tap away, as D-75 asks for case pages.

What does not

1. **On an SE the first screen has no content.** Title on three lines, summary on three, the glance row, Add to
   case, a panel for one tool, then "View" at the fold (`WEB/library-setup-lap-chole__se__light.png`). The ledger
   already records that the View choice sits about 4 px under the fold (S-154, `ops/LEDGER.md:452`).
2. **": case setup" costs a line on every setup title** ("Laparoscopic cholecystectomy: case setup"), and the page
   already strips it for the checklist (`[id].tsx:240`).
3. **A panel with a tinted header band for one link.** "Calculators and tools for this case" plus one boxed row with
   a "TOOL" overline is about 190 pt (`WEB/library-setup-lap-chole__promax__light.png`). `components/flow/ToolChip.tsx`
   exists for exactly this.
4. **A key that looks like six buttons.** The section legend draws outlined, tinted pills with icons
   (`CaseChecklist.tsx:125-175`) directly above the filled "Make it mine". They are not tappable. One of them is amber
   ("Watch for"), so the page's only colour accent before the content is a non-control.
5. **A paragraph of instructions before the list.** "Written for this case from several textbooks read together.
   Ticks last only while this page is open; "Make it mine" keeps an editable copy." (three lines).
6. **Two commitments compete.** "Add to case" (outlined) and "Make it mine" (filled teal) within one screen; the
   filled one is the less frequent.

Redesign

- **Title block.** Overline "Case setup" (`label` role, sentence case, muted), title "Laparoscopic cholecystectomy",
  summary capped at two lines with the rest on the page below (it is the catalog summary; if any setup's summary
  carries a caution the cap is dropped for it, which the builder checks across all setups).
- **Glance strip.** Position, Duration and Blood loss as three equal cells on one surface with hairline dividers:
  label in `secondary` muted above, value in body 600 (numeral role when it starts with a digit). One cell wide when
  only one value exists.
- **Tools.** A horizontal row of `ToolChip`s under the glance strip (48 pt; 64 in glove mode), no panel.
- **Checklist header.** "Checklist" in `sectionTitle` with the count as a trailing numeral ("0 / 24"), and the
  Quick | In-depth `Segmented` on the same row. The instruction paragraph becomes one line under it: "Ticks are not
  kept here."
- **Legend removed.** Each checklist section header already carries its icon and name; a key above them repeats it.
  If the owner wants the key kept, draw it as plain inline text with glyphs, no pill.
- **Commitments.** Footer, as on the drug page: "Add to Lap chole · Tomorrow" when a case is open. "Make it mine"
  becomes the trailing action in the checklist header's overflow or a tonal (teal-tint, not filled) button at the end
  of the checklist, so the first screen has at most one filled teal control and usually none (rule 1).
- Close test: on SE at the default text size the first checklist item begins above 667 px; the surface budget for
  `/library/setup-lap-chole` is re-measured and not raised (D-61).

### 5.6 Nerve block page and images (`/library/block-interscalene`)

Built by `features/BlockImages.tsx` inside the generic page.

What works

- Real, licensed photographs and labelled scans; the labelled and unlabelled frames stay mounted so a change of
  labels never swaps the zoomed source (`BlockImages.tsx:272-304`).
- Mirroring for the other side with an honest "text reversed" line (`BlockImages.tsx:160-162`, `:414-424`).
- VoiceOver gets the caption and the structures list as the image's name (`BlockImages.tsx:312-315`).
- The viewer allows landscape and pinch to 5x without a gesture library (`BlockImages.tsx:127`, `:177-180`).

What does not

1. **Not image first.** Order: title, summary, Add to case, "Images" header band with an icon box and a subtitle,
   "Area of anesthesia" heading, then a 220 pt wide photo (`WEB/library-block-interscalene__promax__light.png`).
   The ultrasound scan, the image a resident opens the page for, comes after the area strip, the Side chips and the
   probe strip (`BlockImages.tsx:413-428`).
2. **A loose strip, not a gallery.** Fixed 220 pt cards in a free-scrolling `ScrollView` with no snapping, no page
   indicator and captions of different lengths, so the row's bottom edge is ragged and the second card is cut
   mid-caption (`BlockImages.tsx:244`, `:385`, `WEB/library-block-interscalene__se__dark.png`).
3. **The credit is printed under every image** (`BlockImages.tsx:265-267`, `:373-375`, plus the viewer `:224-233`),
   five or more times on one page.
4. **Three controls for one thing.** "Labels: Plain | Labeled" chips, a 0–100 slider under them, and Plain and
   Labeled buttons again in the viewer (`BlockImages.tsx:343-361`, `:202-223`).
5. **The viewer is a modal from 2015.** Fade in, a grey "Close" text block with hard-coded `#2A2A2A`
   (`BlockImages.tsx:57-92`), one image, no paging to the next, no double-tap, no swipe down to dismiss.
6. **The text sections under the images** (Indications, Ultrasound, Volume, Anatomy, Cautions) are collapsible
   panels that show one glance line when closed (`[id].tsx:268-297`); "Volume" (a number a resident needs) is closed
   by default in Quick view unless it is the first section. Whether a volume counts as a dose under D-86 is the
   owner's call; D-86 names drug pages.

Redesign: the atlas hero (big idea B; the design system already asks for it, `04-DESIGN-SYSTEM.md:546-566`)

- **Order.** Title, one-line summary, then the hero at once. Add to case moves to the footer.
- **Hero.** A paged carousel the width of the screen (edge to edge, no panel, radius 0 at the edges or 22 inset by
  the page margin; pick one and keep it), height 4:3 of the width, black ground. Pages in this order: each ultrasound
  scan, then probe position, then area of anesthesia. `pagingEnabled`, one image per page, a page indicator and a
  two-line caption under the hero that cross-fades when the page changes (160 ms, opacity).
- **Overlay controls** on a bottom scrim inside the hero: a "Labels" toggle (only on scans that have a plain frame;
  6 scans have one, counted in `content/blockImages.ts`) and a "Mirror" toggle, each a 44 pt glass-style pill with an
  SF glyph and a word (56 pt in glove mode). Labels cross-fade over 160 ms (both layers are already mounted).
  **Press and hold the image** hides labels while held and restores them on release: a test-yourself gesture, with
  the toggle as its visible, accessible equivalent. No haptic (rule 6: commitments only).
- **The slider goes** from the page; the viewer keeps it as "Blend" for those who want a partial overlay, drawn with
  the existing `AdaptiveSlider` so glove mode and VoiceOver keep their adjustable control.
- **"Find on the screen"** becomes a numbered list under the hero, shown for the scan in view.
- **Credit.** One line under the hero, "Images: The POCUS Atlas, CC BY-NC 4.0", which opens Image credits. Needs
  owner decision: D-40 (the credit is shown per gallery and in the viewer, not under each image; the per-image record
  in `content/imageCredits.ts` is unchanged).
- **Viewer.** A full-screen route with no header, entered with the native zoom transition from the hero image
  (`Link.AppleZoom` and `Link.AppleZoomTarget`, iOS 18 and later, alpha in SDK 55 and later; the docs warn against
  using it between screens that have a header and report a possible delay from an upstream issue:
  https://docs.expo.dev/router/advanced/zoom-transition/). Fallback and Reduce Motion: the current fade or none.
  Inside: horizontal paging across the block's images, double-tap to 2.5x and back, pinch to 5x, drag down to
  dismiss, a close button as an SF `xmark` in a 44 pt circle top-left (56 pt in glove mode), the Labels and Mirror
  toggles and the credit at the bottom. Because the zoom transition is alpha, the builder proves it in the simulator
  on one block first and keeps the modal if it glitches.
- **Sections.** One grouped surface as on the drug page; "Volume" first and always open, with its numbers in the
  numeral role (`Highlighted` already does this) and a `ToolChip` to the local anesthetic maximum tool.
- Close tests: on SE at the default size the top of the first scan is at or above 170 px (today the first image of
  any kind starts near 390 px in `WEB/library-block-interscalene__se__dark.png`, and it is not the scan); the credit
  text appears once on the page; every image is reachable in the viewer without closing it.

### 5.7 Labs and Anticoagulation (from code)

Labs (`features/Labs.tsx`)

- Opens with a caps badge "ADULT REFERENCE DRAFT" and an amber notice before any content (`Labs.tsx:16-21`). "Draft"
  on a user-facing page reads like the "under review" wording that AGENTS.md Part 2 §5 keeps out of the product. If
  the words are v1.0.0 text they stay (D-12); the builder checks `content/appstore/` first. Needs owner decision
  either way: what the page says about its own status.
- Each lab group is a `Panel` (tinted band) with three caps sub-labels ("REFERENCE INTERVAL", "INTERPRETATION",
  "LIMITATIONS") and, inside it, a Sources accordion that holds cards that hold buttons (`Labs.tsx:35-63`,
  `CitationPanel.tsx:62-75`): three levels of box.
- Redesign: one grouped list per lab group. Row: test name left, reference interval right in tabular numerals with
  the unit muted; tap unfolds interpretation and limitations in place (200 ms `expand` token for the chevron,
  `components/flow/SectionMotion.tsx:16`, and a 160 ms fade for the body). The reference interval is never folded. One
  Sources row at the end of the page in the row variant. The caution notice stays, once, under the title.

Anticoagulation (`features/Anticoagulation.tsx`)

- Nineteen agents as wrapping chips (`Anticoagulation.tsx:46-51`), then cards inside a panel
  (`Anticoagulation.tsx:56-77`), under headings numbered "1 / Medication & dose context".
- Redesign: a searchable grouped list of agents by class (the ledger already plans a searchable chooser for blocks in
  S-094, `ops/LEDGER.md:392`; build one chooser and use it twice). The answer is a three-row result on one surface:
  "Hold before neuraxial", "Restart", "Lab check", label left, value right in the numeral role, the ASRA source line
  under the group. The stored words are unchanged.

### 5.8 Favourites, notes, add to case

- **Favourites.** One tap, light impact, accent fill (`FavoriteIcon.tsx:35-80`). Missing: any motion, any way to
  reorder or remove from the Library root (a row can only be un-starred from its own page), and a place of honour
  (see 5.1). Add: the Pinned strip; long-press or swipe on a pinned item to remove (`components/flow/SwipeRow.tsx`
  exists); the bounce in 5.4.
- **Notes.** The header icon opens an editor card in the body under Add to case (`EntryNote.tsx:116-143`), with a
  character counter always visible and "Save note" above "Cancel" as two full-width bars. Redesign: a native form
  sheet (the root stack already presents `/capture` as one, `components/ui/MotionStack.tsx:14-15`) titled "Note on
  Propofol", Cancel leading and Save trailing in the sheet's bar, the counter only past 80 percent of `MAX_NOTE`, the
  de-identification notice exactly as today (`EntryNote.tsx:129-131`). Read mode: one quiet row under the title block
  with the note glyph, three lines and "More", tap to edit; "Saved Fri 18 Dec · on this phone only" as its footnote.
  Success: the kit `Toast` "Note saved" (160 ms settle) and the light impact.
- **Add to case.** Correct and case-aware (`AddToCase.tsx:62-119`). Its weakness is placement and sameness (5.4
  item 5). Move to the footer; give the state change a 160 ms cross-fade and a check glyph.
- **Context menus (new).** Long-press on any Library row: preview of the page plus "Favorite", "Add to Lap chole",
  and on a drug "Copy dose with source" (`Link.Preview`, `Link.Menu`, `Link.MenuAction`; iOS only, SDK 54 and later:
  https://docs.expo.dev/router/reference/link-preview/). The same actions stay reachable on the page, so nothing
  depends on a hidden gesture. Not verified: that previews behave with the tap guard in `features/Pressable.tsx`.

### 5.9 v1 references screen (`/appstore/references`)

Content is verbatim (D-12); only style may move.

- What works: the dose is on the card before any tap, with its source line (`WEB/appstore-references__promax__light.png`).
- What does not: each card has a border, a fill and a 4 pt left accent (rule 2); the category badge on each card
  repeats the section header above it ("INDUCTION" under "INDUCTION"); the selected tab is a filled teal bar, so the
  screen's one filled teal control is not an action; expanding a card fires a light impact
  (`app/appstore/references.tsx:43-44`), which the 2.0 rules reserve for commitments; the Labs view breaks tier labels
  mid-word at 375 pt (S-143, `ops/LEDGER.md:441`).
- Proposal (small): the kit `Segmented` for Drugs | Anticoag | Labs; cards as one grouped surface per category with
  hairlines; S-143 fixed. Hiding the repeated badge needs owner decision: D-12. Low priority: the screen is reached
  only from search and related links (`content/appstore/library.ts:134`), not from the Library root.

## 6. Cross-cutting findings

| Topic | Finding | Evidence | Proposal |
|---|---|---|---|
| Two row systems | Discovery has its own `RowGroup`, `EntryRow`, `ShortcutRow`, `WayRow`, `ShowAllRow`; the kit has `Row` and `RowGroup` | `Discovery.tsx:771-921`, `components/ui/Row.tsx:34`, `:163` | One row component with a leading glyph, title, detail, trailing accessory; delete the copies |
| Press feedback | Instant opacity on every row and tile; the animated primitive exists and is unused here | `Discovery.tsx:155`, `:244`, `:821`, `:866`, `:905`; `components/ui/PressableScale.tsx` | Rows: a `t.raised` highlight that fades in over 90 ms and out over 160 ms (an overlay view's opacity, native driver); tiles and cards: `PressableScale scale` |
| Fold motion | A collapsible `Panel` swaps ChevronUp for ChevronDown and fades the body; no rotation | `clinical.tsx:190`, `:264-271` | Use `TurnChevron` (200 ms) from `components/flow/SectionMotion.tsx:16` |
| Haptics | Star and add-to-case: light impact. v1 card expand: light impact. Nothing else | `FavoriteIcon.tsx:55`, `AddToCase.tsx:98`, `app/appstore/references.tsx:44` | Keep; add none. The label toggle and paging stay silent (rule 6) |
| Loading | Header icons and Add to case render nothing until stores load | `FavoriteIcon.tsx:39`, `EntryNote.tsx:53`, `AddToCase.tsx:74` | Reserve the slots (muted, disabled) so the bar and the footer do not jump |
| Images | React Native `Image` with bundled files; no thumbnails; no measured decode time | `BlockImages.tsx:251-262` | Measure first paint of the block page in the simulator before and after the carousel; add downscaled copies for list thumbnails only if the number says so. Not verified today |
| Motion budget | Every proposal here is at most 200 ms outside navigation, opacity or transform only, React Native Animated or a native system transition, with a Reduce Motion path | `ops/design/MOTION-HAPTICS.md:29-31` | No rule change needed |

## 7. Findings, ranked (impact 1 to 5 for the resident; effort S, M, L)

| ID | Kind | Screen | Problem | Proposal | Impact | Effort | Decision |
|---|---|---|---|---|---|---|---|
| library-reference-01 | flow | Library root and facet lists | Ways in swap the root in place: no Back, no swipe-back, no title, an 8-chip wall | Pushed list screens per kind with native title and back; sectioned lists | 5 | M | none |
| library-reference-02 | visual | Block page | The scan is not first; loose 220 pt strip; credit under every image; three label controls | Atlas hero: paged edge-to-edge carousel, overlay Labels and Mirror, hold to hide labels, one credit line | 5 | L | D-40 (credit placement) |
| library-reference-03 | visual | Drug page | "Dosing context" band is the loudest element; two unlabelled dose blocks; sentences not a table | `DoseTable`: grouped two-column rows per source, caption context, caveat under its group | 5 | M | none (words unchanged) |
| library-reference-04 | a11y | Drug page | SE at the largest text: no dose on the first screen | Cap the subtitle (2 lines, x1.5); remove the band; close test on the first numeral | 4 | S | none |
| library-reference-05 | visual | Setup page | SE first screen is all chrome; checklist starts on screen two | Overline plus short title, glance strip, tool chips, segmented in the checklist header, no legend | 4 | M | none; D-61 re-measure |
| library-reference-06 | feature | Search | A result does not answer; kind labels in capitals ("TOPIC" for a block); flat list | Top hit card with the dose and its source; sections with counts; scope chips; sentence-case kinds | 4 | M | none |
| library-reference-07 | visual | Library root | about 115 pt bar for a gear; custom search box that scrolls away | Native large title and native search bar on iOS; web keeps the kit field | 4 | M–L | none |
| library-reference-08 | interaction | Block image viewer | Fade modal, one image, "Close" text block, no double-tap, no swipe down | Full-screen paged viewer, native zoom transition where stable, double-tap, drag to dismiss | 4 | M | none |
| library-reference-09 | flow | Library root | Static tiles outrank favourites and recents; a row spent on a count and a caps badge | Pinned strip under the field; compact 2 x 2; count as one end caption | 4 | S–M | none |
| library-reference-10 | feature | Drug page | "For 70 kg" exists behind a flag that is off | Weight pill in the dose table; computed line per per-kg row | 5 | M | S-098 and S-152 (attending review, owner) |
| library-reference-11 | interaction | All pages | Add to case, View and Dose to notes are three look-alike outlined bars in the reading column | Pinned footer action when a case is open; `Segmented` for View | 4 | M | none |
| library-reference-12 | motion | Whole area | Press states are instant; folds do not turn; star and add have no confirmation | `PressableScale` and row highlight; `TurnChevron`; SF Symbol bounce on the star; 160 ms cross-fade on add | 3 | S | none |
| library-reference-13 | visual | Whole area | Lucide icons in grey squares under an SF Symbols tab bar | `IconBox` and `SymbolGlyph` through `Icon`; no square except Crisis | 3 | M | none |
| library-reference-14 | feature | Drug, setup, block pages | No way around a long page | Pinned "On this page" strip using `useScreenPlace().toTop` | 4 | M | none |
| library-reference-15 | visual | Labs, Anticoagulation | Panels in bands with cards inside accordions; 19 agent chips; "DRAFT" badge | Grouped tables with numerals right-aligned; searchable agent chooser; three-row answer | 4 | L | Labs status wording (owner) |
| library-reference-16 | interaction | Library rows | No long-press actions or preview; favourites cannot be managed from the list | `Link.Preview` and `Link.Menu`; swipe to unpin | 3 | M | none |
| library-reference-17 | interaction | Notes | Editor is a body card with two stacked bars | Native form sheet with Save in its bar; quiet read row under the title | 3 | M | none |
| library-reference-18 | state | Search | No-results is a dead end | Nearest three titles; "N matches in other types"; count announced | 3 | S | none |
| library-reference-19 | visual | Page ends | Related rows have border, fill and accent; Sources is cards with "↗" buttons | One grouped list; `CitationPanel row` everywhere; SF arrow | 3 | S | none |
| library-reference-20 | a11y | Library root | AX5: row titles as large as the page title; two and a half ways in per screen | From AX1: weight 400, no icon line, no detail | 3 | S | none |
| library-reference-21 | copy | Whole area | Caps system labels ("OFFLINE COLLECTION", "RECENT SEARCHES · NO PATIENT DETAILS", "REGIONAL ANESTHESIA · ASRA FIFTH EDITION"), "Source reconciliation only." | Sentence case; one caption each; drop internal process words | 2 | S | none |
| library-reference-22 | visual | v1 references | Border plus fill plus accent cards; filled teal tab; repeated badge | `Segmented`; grouped surface; S-143 | 2 | S–M | D-12 (repeated badge) |
| library-reference-23 | state | Drug and library pages | Header star and note appear after the stores load; the bar widens | Reserve 44 pt slots, muted and disabled | 2 | S | none |
| library-reference-24 | visual | Block page text | "Volume" can be closed in Quick view | Volume first and always open, numerals in the numeral role, tool chip to LA maximum | 3 | S | owner: does D-86 extend to block volumes |

## 8. Big ideas

1. **Answer in search.** The top hit is a card that carries the answer: for a drug its first dose exactly as the page
   draws it with its source line, for a block its scan thumbnail and volume line, for a tool an "Open" action. The
   keyboard's Search key still opens it. F1 becomes: tab, type, read. Nothing is computed and nothing loses its source
   (D-86). Evidence for the gap: `Discovery.tsx:171-194`.
2. **The atlas hero, with hold to hide labels.** An edge-to-edge paged image at the top of every block page, scan
   first, with Labels and Mirror as overlay pills and a press-and-hold that hides the labels while the finger is down.
   It turns the atlas from a document into something a resident plays with the night before a block. Spec already in
   `ops/v3/fable/04-DESIGN-SYSTEM.md:546-566`.
3. **The dose table that knows the case.** Doses as an aligned two-column table grouped by source, and, once the
   attending review of S-098 is recorded, a "70 kg" pill that adds "= 140–175 mg" under each per-kg row. Tabular
   numerals in a real table are what make a clinical reference look expensive.
4. **A Library that knows tomorrow.** On the root and on the search landing, one section "For Lap chole · Tomorrow":
   the matching setup, its tools and its candidate blocks, drawn from what the app already links
   (`blocksForSetup`, the setup's `related` tools, `caseForPage`: `app/library/[id].tsx:94-104`,
   `features/case/AddToCase.tsx:69`). Deterministic, on the phone, no "Suggested" label needed because nothing is
   generated; hidden while locked and when no case is open.
5. **Pages you can move around in and act on from anywhere.** The pinned "On this page" strip, the footer action for
   the open case, and long-press menus on every row. Together they remove every full-width bar from the reading column
   and make the Library feel like part of the case, not a book beside it.

## 9. Suggested build order

| Order | Unit | Covers | Why here |
|---|---|---|---|
| 1 | Row, icon and press foundation | 12, 13, 19, 20, 21, 23 | Small, mechanical, lifts every screen at once; later units build on one row component |
| 2 | Drug page: `DoseTable`, subtitle cap, footer action, `Segmented` | 03, 04, 11 | Highest traffic screen; the AX5 fix is a rule 10 must-fix |
| 3 | Library root and pushed lists | 01, 07, 09 | The flow fix; needs a simulator pass for the native bar |
| 4 | Search results | 06, 18 | Builds on unit 3's lists and unit 2's dose data |
| 5 | Block page: atlas hero and viewer | 02, 08, 24 | Largest unit; needs the D-40 answer first |
| 6 | Setup page | 05 | Re-measure the surface budget (S-154, D-61) |
| 7 | On this page, context menus, note sheet | 14, 16, 17 | Additive; each can slip without blocking a release |
| 8 | Labs and Anticoagulation | 15 | Needs the status-wording answer and the shared chooser |
| 9 | Weight in the dose table | 10 | Only after the attending review (S-098, S-152) |
| 10 | v1 references polish | 22 | Lowest reach |

Each unit should record a before and after number (AGENTS.md Part 2 §2): the close tests named in section 5, plus
taps for F3 to F6.

## 10. Not verified

- Anything below the first viewport on the web shots, except the two page-end shots named in section 2.
- Search results, facet lists, the image viewer, Labs and Anticoagulation as rendered: judged from code only.
- How long the header icons are absent on a device, and image decode time on the block page.
- Whether a native large title and native search bar coexist with the kit `Screen`'s in-page title and
  `useTitleOnScroll`; whether `Link.Preview` works with the tap guard; whether the alpha zoom transition is stable on
  this stack. Each needs a simulator prototype.
- Whether "ADULT REFERENCE DRAFT" and the v1 card badges are v1.0.0 text (D-12 would then hold them as they are).
- How blocks and setups can be grouped (region, specialty): the data fields were not read in full.

## 11. Outside sources

- Apple Human Interface Guidelines, Search fields: https://developer.apple.com/design/human-interface-guidelines/search-fields
- Expo Router, Stack (header search bar options, large title options): https://docs.expo.dev/router/advanced/stack/
- Expo Router, Native tabs (search role, minimize behaviour, bottom accessory, limits): https://docs.expo.dev/router/advanced/native-tabs/
- Expo Router, Zoom transition (alpha, iOS 18 and later, header warning): https://docs.expo.dev/router/advanced/zoom-transition/
- Expo Router, Link preview and menus (iOS, SDK 54 and later): https://docs.expo.dev/router/reference/link-preview/
- Expo Router, Stack toolbar: https://docs.expo.dev/router/advanced/stack-toolbar/
