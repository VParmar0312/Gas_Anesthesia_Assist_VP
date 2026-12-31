# Flowline 2: the look as built

What the craft program built on Flowline (`ops/prompts/CRAFT-PROGRAM.md` §3, D-123, D-127, D-135). The older
specification, `ops/v3/fable/04-DESIGN-SYSTEM.md`, stays until the new look is chosen (unit L1). The lead writes this file;
builders do not. State on 31 December 2026, after unit C3.7. Where it differs from the code, the code is right. Times and
curves are in `ops/design/MOTION-HAPTICS.md`, token rules in `ops/design/TOKENS.md`. Paths are under `expo/`. The measured
tables of every pair, and how they were made, are in git at df2e1db4 (this file, §1.3 to §1.6).

## 1. Color

The dark ramp is one hue (262) and one chroma (0.02): page 0.18, surface 0.25, raised 0.30, floating 0.35 in OKLCH lightness.
Counted over six palettes (light, dark, OR-dim, and increased contrast of each): 642 pairs, 0 under 4.5:1 for text, 0 under
3:1 for control lines, hero numerals and marks. Lowest text pair: a secondary button's label in light, 4.64:1. Lowest line:
`controlLine` on OR-dim `raised`, 3.05:1. Glove mode is a size setting, not a scheme. Guards: `tests/surface-model.test.ts`,
`controls-c22.test.ts`, `signatures-c27.test.ts`, `increased-contrast.test.ts`.

### 1.1 Token table

| Token | Light hex | Dark hex | OKLCH (L C h) | Where used | Ratio against its ground | Pass or fail |
|---|---|---|---|---|---|---|
| `bg` (page) | `#EEF1F6` | `#0D121B` | light 0.957 0.007 261; dark 0.182 0.020 262 | The screen behind every container | Lowest text ratio: light 5.49, dark 9.68 | pass |
| `surface` | `#FFFFFF` | `#1C222B` | light 1.000 0.000 -; dark 0.250 0.019 258 | Card, CaseCard, Tile, grouped rows (a fill, no border) | Lowest text ratio: light 6.21, dark 8.25 | pass |
| `raised` | `#E2E8F1` | `#282E38` | light 0.929 0.014 258; dark 0.300 0.020 261 | Nested fill inside a surface, the flow tube's track, note notices | Lowest text ratio: light 5.04, dark 7.05 | pass |
| `floating` (new) | `#FFFFFF` | `#353B45` | light 1.000 0.000 -; dark 0.351 0.019 261 | What floats over a page: a message and the receipt of a logged case (`FloatingSurface`); the paper in the empty-page drawings. A sheet, its bar and its footer stand on `bg`; a page's pinned footer on `surface`; a row's menu is the system's own | Lowest text ratio: light 6.21, dark 5.82 | pass |
| `separator` (new) | `#CAD1DF` | `#424853` | light 0.860 0.021 264; dark 0.400 0.020 263 | Hairline between rows inside one filled surface, under a sheet's bar and over its footer | Decorative, no minimum. Light 1.24 to 1.53; dark 1.23 to 2.04 | n/a (decorative) |
| `controlLine` (new) | `#7D8390` | `#808693` | light 0.609 0.021 266; dark 0.619 0.021 266 | Outline of a control: field, search field, unchecked box, unselected chip or option, two-answer control; the track of a switch that is off; the thumb of a segmented control in OR-dim and increased contrast | Lowest on any surface or tone fill: light 3.09, dark 3.09 (rule 3:1, WCAG 1.4.11) | pass |
| `accentFill` (new) | `#006D66` (= `accent`) | `#3CC4AE` | light 0.482 0.084 187; dark 0.743 0.119 180 | Fill of the filled primary button and a checked control | As a shape on the surfaces: light 5.04 lowest, dark 5.21 lowest (rule 3:1) | pass |
| `onAccentFill` (new) | `#FFFFFF` (= `onAccent`) | `#04211E` | light 1.000 0.000 -; dark 0.225 0.035 185 | Label on `accentFill` | On accentFill: light 6.21, dark 7.81 (rule 4.5:1) | pass |

The other schemes:

| Scheme | page | surface | raised | floating | separator | controlLine | accentFill / onAccentFill |
|---|---|---|---|---|---|---|---|
| light | `#EEF1F6` | `#FFFFFF` | `#E2E8F1` | `#FFFFFF` | `#CAD1DF` | `#7D8390` | `#006D66 / #FFFFFF` |
| dark | `#0D121B` | `#1C222B` | `#282E38` | `#353B45` | `#424853` | `#808693` | `#3CC4AE / #04211E` |
| orDim | `#050607` | `#0E1012` | `#16191C` | `#16191C` | `#3A3A36` | `#6F6454` | `#5DB8A8 / #04110F` |
| increasedContrast(light) | `#EEF1F6` | `#FFFFFF` | `#E2E8F1` | `#FFFFFF` | `#526078` | `#526078` | `#005550 / #FFFFFF` |
| increasedContrast(dark) | `#0D121B` | `#1C222B` | `#282E38` | `#353B45` | `#AFBFD7` | `#AFBFD7` | `#3CC4AE / #04211E` |
| increasedContrast(orDim) | `#050607` | `#0E1012` | `#16191C` | `#16191C` | `#9A8F7E` | `#9A8F7E` | `#5DB8A8 / #04110F` |

### 1.2 The light values

Page `#EEF1F6` and raised `#E2E8F1` (before C1.2 `#F3F5FA` and `#EAF0F8`). Every text ink is 5.49:1 or better on the page and
5.04:1 or better on raised; `controlLine` 3.36 and 3.09:1. `line` is 1.25 to 1.54:1, so it never outlines a control.

### 1.3 The 7:1 rule of increased contrast

Every ink reaches 7:1 on page, surface, raised, floating, chrome and all tone fills; `onHero` and `heroMuted` on `hero`; the
chosen segment's word on `thumb`. `increasedContrast()` computes this from the grounds, so a new ground must be added to it.
`line`, `separator` and `controlLine` take the standard muted ink, `muted` takes `text`, `containerEdge` becomes 1. What moves:

| Scheme | Ink | Standard | Increased contrast |
|---|---|---|---|
| light | accent | `#006D66` | `#005550` |
| light | danger | `#B22943` | `#8E2136` |
| light | warning | `#825000` | `#6B4200` |
| light | teal ink | `#006D66` | `#005550` |
| light | blue ink | `#2756B1` | `#214895` |
| light | purple ink | `#7541A2` | `#623788` |
| light | amber ink | `#825000` | `#6B4200` |
| light | rose ink | `#B22943` | `#8E2136` |
| light | green ink | `#326C39` | `#27542C` |
| light | slate ink | `#465265` | `#404B5D` |
| dark | danger | `#FF9FB0` | `#FFBAC6` |
| dark | blue ink | `#A7C5FF` | `#B3CDFF` |
| dark | purple ink | `#D5B2FF` | `#DDC0FF` |
| dark | rose ink | `#FFABBB` | `#FFBAC7` |
| orDim | slate ink | `#9A8F7E` | `#ACA395` |
| orDim | heroMuted | `#9A8F7E` | `#ACA395` |
| orDim | thumb (a fill, under `text`) | `#3A3A36` | `#333330` |

### 1.4 Tone fills and the panel

Tone fills are hard to see without a line: 1.01 to 1.03:1 on the light page, and rose, purple and slate 1.00 to 1.02:1 on dark
`raised`. So a container's ground is `surface` or `raised`, never a tone fill alone, and a chip on a tone fill keeps its line.
Dark `hero` `#183B4B` is off the ramp: 1.58:1 on the page, 1.34 on surface, 1.15 on raised. It stands on the page only.

## 2. Surface model as built (C1.2, C1.4; ledger T-C1.2, S-829, S-854)

A container is a fill. A control may have a fill and a line. No container has both outside increased contrast and
OR-dim. Guard: `tests/surface-model.test.ts` (bordered containers outside those two schemes: 0; allow-list empty).

| Layer | Token | Drawn by |
|---|---|---|
| Page | `bg` | The screen |
| Container | `surface` | Card (`components/ui/Card.tsx`), CaseCard (`components/flow/CaseCard.tsx`), a checklist section (`components/flow/ChecklistSection.tsx`), the entry of the log sheet (`components/flow/LogConfirmCard.tsx`), Tile and Panel, title and body on one surface (`components/ui/clinical.tsx`), RowGroup (`components/ui/Row.tsx`), Accordion header (`components/ui/Appear.tsx`), the boxed row `EntryRow` and the grouped lists of the Library (`features/Discovery.tsx`), a drug page's sections (`features/DrugDetail.tsx`), the lists and steps of the crisis pages (`app/(tabs)/or/`), Today's shortcut pill (`app/(tabs)/today/index.tsx`), filing strip (`features/FilingReminder.tsx`), the loading card (`components/ui/ScreenSkeleton.tsx`) |
| Nested fill | `raised` | An Accordion header or boxed row inside a Card or Panel; a note (`Notice`); the track of a segmented control, of the two-answer control, of a card's tube and of a count bar; the search field; a loading shape; the Earlier button of the Log a case form while its months are open (`app/(tabs)/log/new-case.tsx`); the ground of a pressed row (not in OR-dim) |
| Top layer | `floating` | `FloatingSurface` (`components/ui/FloatingSurface.tsx`), under every message and the receipt (`components/ui/Toast.tsx`) |

In dark, lighter means nearer: each layer is at least 1.15:1 above the one below (test "lighter means nearer").

**Where a line is still drawn.**

| Case | What is drawn | Source |
|---|---|---|
| Light, dark | No container line: `containerEdge` is 0 | `constants/theme.ts` `palettes` |
| Increased contrast (light, dark, OR-dim) | 1 pt line, `containerEdge` 1, on Card, Panel, Tile, InstrumentPanel, a CaseCard that stands alone, a checklist section, the Accordion header, the boxed row, the Library's grouped lists, a notice, Today's pill and the filing strip. None on RowGroup, a CaseCard in a group, the log sheet's entry, a drug page's sections, the crisis lists and steps, and the loading card. Color is the palette's `line`, which there is the base muted ink; never a tone's line | `increasedContrast()`; test "no container edge reads a tone line" |
| OR-dim (OR tab only, `orPalette`) | The same line on the same containers, color `line` `#3A3A36` | `orDim` |
| Light message or receipt | No line; the one shadow, `0px 8px 24px rgba(12, 18, 32, 0.12)` | `components/ui/FloatingSurface.tsx` `FLOATING_SHADOW` |
| Rows inside one container; under a Panel's title over rows from AX1 | Hairline in `separator`; in `line` on a crisis page (`app/(tabs)/or/crisis/[protocolId].tsx`) | `components/ui/clinical.tsx` `PanelRows`, `Hairline`; `components/ui/Row.tsx` `RowGroup`; `components/ui/SwitchRow.tsx`; `components/flow/LogConfirmCard.tsx` |
| A status token on a tone fill (capsule, radius 999) | Its tone's 1 pt line: not a container | `features/CaseChecklist.tsx` |

**Nested boxed row or Accordion header (S-854).** Card and Panel provide the `OnSurface` context
(`components/ui/Card.tsx`). Inside it, `EntryRow` (unless `flat`) and the Accordion header take `raised` and
the nested radius, 8 pt (`radius.badge`), instead of `surface` and 22 pt. Pressed, the boxed row dims and shrinks 3% as
a card does, and the Accordion header dims; neither changes its ground (C3.2). `raised` against `surface`: 1.23:1 light,
1.17:1 dark, 1.08:1 OR-dim (where the 1 pt edge is also drawn).

**Toned Card bar (C1.4).** A straight strip, not a left border (a 4 pt border on a 22 pt corner tapered to a
crescent). `ToneBar` in `components/ui/Card.tsx`: an absolutely placed box with the card's inner corner
(22 pt less `containerEdge`, continuous curve, `overflow: hidden`) clips a strip in the tone's `line` color. The
strip ends 4 pt from the card's outer edge: 4 pt wide, or 3 pt inside the 1 pt line where the edge is drawn. The
card itself does not clip. Content starts 20 pt from the leading edge (12 pt from AX1), as before. Since C2.3
a slate card has no bar, as slate says nothing; the other tones keep it, and a crisis page keeps every bar.

**Panel, Tile and folds.** A Panel's title stands on the surface with no band (C2.3); its icon has no box and takes the
text's ink for slate, else its tone's. A Tile is `surface`, pressed or not; a press dims it and shrinks it 3% (C3.2). Fold
markers drawn as glyphs in `components/ui`: 0; the Accordion shows its title and a chevron that turns 180° over
`metrics.motion.expandMs` (200 ms), drawn already turned with Reduce Motion and on a crisis page. Its quiet form
(`disclosure`) changes the glyph at once.

## 3. Shape as built

| Token (`constants/theme.ts` `radius`) | Value (pt) | Used for |
|---|---|---|
| `badge` | 8 | Badges; the nested radius (a fill inside a Card or Panel); a segment of a stacked segmented control |
| `control` | 12 | Fields, check boxes, notices, messages (`FloatingSurface`), a stacked segmented control's track, a button or chip whose label wraps, the filled Crisis on a native sheet |
| `card` | 22 | Containers |
| `pill` | 999 | Buttons and chips on one line, the search field, a segmented control in a row and its thumb, the two-answer control, a bar button's face, a switch drawn off iOS |

- The nested corner is `nestedRadius(inset)` in `constants/theme.ts`: 22 less the inset, snapped to the nearer of 12 and
  8. Used with 16 pt, which gives 8, by the Accordion header (`components/ui/Appear.tsx`), `EntryRow`
  (`features/Discovery.tsx`) and RowGroup (`components/ui/Row.tsx`).
- `borderCurve: "continuous"` is set on the kit card style (`components/ui/styles.ts`), Card's ToneBar, Panel, Tile,
  InstrumentPanel, RowGroup (12 pt and without it on a crisis page), CaseCard, the Accordion header, `EntryRow`, Today's
  pill, `features/log/MinimumCard.tsx` and `FloatingSurface`. The other 22 pt corners are drawn without it: a checklist
  section, the log sheet's entry, a drug page's sections, the Library's grouped lists, the crisis lists and steps, Start a
  case and the ground round each of Plan's cards that can be removed (`app/(tabs)/plan/index.tsx`), the filing strip, the loading card, a drawn
  sheet's top corners, and the ground and panel behind a swiped case card.

## 4. Type as built (C1.3, C1.4; ledger T-C1.3, T-C1.4)

### 4.1 Roles

`constants/theme.ts` `textRoles` and `roleCaps`. `<Txt role>` (`components/ui/Txt.tsx`) is how a screen sets text.
Cap = the largest Dynamic Type multiple the role reaches (`maxFontSizeMultiplier`); "none" grows without limit.

| Role | Size / leading (pt) | Weight | Cap below AX1 | Notes |
|---|---|---|---|---|
| `screenTitle` | 28 / 34 | 700 | 1.5 | From AX1: 17 / 25, no cap, then capped where its longest word fits the page (`useTitleFit`, S-131) |
| `sectionTitle` | 20 / 26 | 600 | 1.6 | From AX1: 17 / 25, no cap |
| `cardTitle` | 17 / 25 | 600 | 1.8 | From AX1: no cap |
| `body` | 16 / 23 | 400 | none | Running text; the default `<Txt>` |
| `secondary` | 13 / 19 | 400 | none | |
| `label` | 12 / 17 | 600 | 2.0 | Cap kept at every size |
| `numeral` | 17 / 25 | 600 | none | Tabular figures |
| `numeralLarge` | 22 / 28 | 600 | none | Tabular figures |
| `numeralHero` | 34 / 41 | 700 | 1.3 | Tabular figures; cap kept at every size |
| `groupLabel` (C1.3) | 13 / 19 | 600 | none | The muted label above a Section; color is the caller's |
| `unit` (C1.3) | 16 / 23 | 400 | none | A unit beside its numeral ("/19", "min"); color is the caller's |

AX1 is font scale 1.786 (`AX1`). `roleStyle` does the title drop, `roleCap` lifts the title caps (default (a) of
open owner question GAS2-U16-1). A line's own `maxScale` wins over the role's cap (C1.4).

### 4.2 Leading

| Rule | Value | Where |
|---|---|---|
| Reading leading (`line`) | 11/16, 12/17, 13/19, 15/22, 16/23, 17/25, 20/26, 22/28, 28/34, 34/41 | `typeScale`; every role and every `<Txt>` |
| Row leading (`lineTight`, the iOS leading of the size) | 11/16, 12/17, 13/18, 15/20, 16/21, 17/22, 20/25, 22/28, 28/34, 34/41 | `typeScale`; read only through `leading()` |
| `leading(size, fontScale, loose)` | `lineTight` below AX1; `line` from AX1 up, or when `loose` (inside a StaticScope) | `constants/theme.ts`, `components/ui/useLeading.ts` |
| Who takes the row leading | A Row's title and value, a Chip's label, a CaseCard's glance line, an inline Field's title and note, the title in a sheet's bar | `components/ui/Row.tsx`, `Chip.tsx`, `Field.tsx`, `components/flow/CaseCard.tsx`, `features/CaseEditorSheet.tsx` |

Running text never takes the row leading. No crisis page draws a Row, Chip or CaseCard (`tests/type-rhythm.test.ts`).

### 4.3 Weights

Three weights: 400 running text, 600 every emphasis, 700 the screen title and hero numerals. A `fontWeight` outside
them in `app`, `components`, `features`, `constants`: 0 (`tests/font-weights.test.ts`).

| Rule | Value | Where |
|---|---|---|
| `<Txt bold>` | 600 | `boldWeight(false)` |
| `<Txt bold>` on a crisis screen (`crisis/index`, `crisis/[protocolId]`, both stacks) | 700, as before C1.3 | `boldWeight(true)`, `useBoldWeight` in `components/ui/Txt.tsx` |

### 4.4 Rounded numeral face

`numeralFace.rounded` is `fontFamily: "ui-rounded"`, iOS only; elsewhere (the web gate included) the system face.
It is never part of a role. A screen opts in by wrapping its Screen in `NumeralFace`
(`components/ui/NumeralFace.tsx`).

| | Files |
|---|---|
| Screens that mount it (5) | `app/(tabs)/today/index.tsx`, `app/(tabs)/plan/index.tsx`, `app/(tabs)/log/index.tsx` (with Progress), `app/case/[id].tsx`, `app/weekly-review.tsx`; `app/catalogue.tsx` shows a sample |
| What reads it | `<Txt role="numeral…">`, `components/ui/Row.tsx`, `components/flow/Fraction.tsx`, `ChecklistSection.tsx`, `QuestionCard.tsx`, `features/today/TodayCharts.tsx`, `app/weekly-review.tsx` |
| Never | Library, every tool, every crisis page, the v1.0.0 screens, and every dose line (`features/DoseLine.tsx`, `CaseChecklist.tsx`, `NumberChip`, `utils/highlight.ts`) |

### 4.5 Large Content Viewer

A text with a fixed cap is shown large on a long press at accessibility text sizes: `largeContent(title)` in
`components/ui/Txt.tsx` sets the two iOS props; nothing on the web or Android. `<Txt>` adds it for a role with a
cap and for a line with `maxScale`. 20 files write it (counts pinned in `tests/type-rhythm.test.ts`). Capped
without it, by design: the two crisis pages (`app/(tabs)/or/crisis/[protocolId].tsx`,
`app/appstore/crisis/[protocolId].tsx`), a title or row whose cap is the size at which its longest word fits (the test
names the files), and a tool tray's selectable value (its long press is Copy).

### 4.6 Number and unit

A string with a ratio, a range, or (off crisis screens) a number and its unit is drawn through `PairTxt`
(`components/ui/Txt.tsx`), for a role and for a plain size alike. From AX1 it reads its own laid-out width, so a
number leaves its unit only when the pair is too long for its column. On a crisis screen nothing changed: only a
ratio or range takes the path, no width is read, and the widths are the estimate from before S-830. Gate:
`scripts/unit-wrap-check.js` runs in the budget step at the largest text size.

## 5. Rhythm as built (C1.3)

`constants/theme.ts` `stack`; drawn by `Section` (`components/ui/Section.tsx`).

| Tier | Token | Value (pt) | Meaning |
|---|---|---|---|
| Inside one thing | `stack.tight` | 8 | Section label to its content |
| Between siblings | `stack.related` | 12 | Children of one Section |
| Above a section | `stack.section` | 24 | |
| Above a section, tight | `stack.sectionTight` | 20 | Where 24 would push a budgeted control off the first screen |

The kit screen's own gap is still 16 pt (`components/ui/styles.ts`), so a Section adds 8 pt (4 pt tight, 0 with
`first`) as its top margin. Its label is a header in the `groupLabel` role, muted. `within` names
another gap where what holds it has one (a sheet's 12 pt). Section is mounted in two sheets
(`features/ResultDetails.tsx`, `features/attending/MessageAttending.tsx`) and in `app/catalogue.tsx`. No other page uses
it yet; the weekly review has a function of its own with the same name.

## 6. Guard: screens do not choose sizes (C1.4)

`tests/txt-roles-sweep.test.ts`: a raw `size=` on `Txt` or `WholeTxt` in `app/`, `features/`, `components/`
(v1.0.0 screens included) is 0 outside the list. Before C1.4: 270 (counted at 604b52bf). Now: 7 tags, 6 entries.

| Site | Tag | Reason it stays |
|---|---|---|
| `app/(tabs)/or/crisis/[protocolId].tsx` | `<Txt size={13} muted>` | No C1 unit edits a crisis page; C9 |
| `app/(tabs)/or/crisis/[protocolId].tsx` | `<Txt size={12} muted>` | Same |
| `components/ui/clinical.tsx` | `<Txt bold size={tileTitleSize(title)} maxScale={fit}>` | Computed: a Tile's title is 17 pt, or 16 pt when its longest word would not fit; no role is two sizes |
| `features/AcidBase.tsx` | `<Txt size={22} bold>` | A calculator's result line, words as often as numbers; `numeralLarge` would set tabular figures; decided in the tools unit |
| `features/BlockImages.tsx` (2 sites, one tag) | `<Txt size={11} muted>` | An image credit: at 13 pt it wraps to a second line under three of four pictures at 375 pt; no role is 11 pt |
| `features/Discovery.tsx` | `<Txt size={17}>` | 17 pt regular has no role (`cardTitle` and `numeral` are 600); no unit has decided it yet |

A site that leaves the list fails the test too. `<Txt role>` keeps what `<Txt size>` had: `numberOfLines`,
`maxScale`, and the number-and-unit path (`tests/txt-role-path.test.ts`). `WholeTxt` takes a role and no size.

## 7. Not verified, and left as it is

- **Nothing here has been judged on a phone** beyond what the owner reported; the evidence is unit tests, the web gate and
  simulator runs on iPhone SE and iPhone 17 Pro (iOS 26.2). iOS 18 has not run (S-840). Rounded numerals and the Large
  Content Viewer are iOS only, so the web gate never draws them.
- **`dynamicTypeRamp` is set on no role.** UIFontMetrics scales body to 3.118x at the largest size, React Native's table to
  3.571x, so a role with a ramp would draw smaller than the text beside it. All texts at once, or none.
- **Crisis pages are outside C1 to C3:** their two raw sizes, 700 step headers and bold, dose breaks and notices with a bar
  are as before; they move in C9.
- `groupLabel` has no cap: the specification gives none. Only three sites use the nested radius (§3).
- OR-dim's warm text in a real operating room is untested (Y-14).

## 8. Signatures as built (C2.7; ledger T-C2.7)

One geometry for the progress of a case and its checklist: `tube` in `constants/theme.ts` (track 6, radius 3, float 10 with
a 2-pt ring, 10 to the words beside it). The kit's count bar (`Progress` in `components/ui/clinical.tsx`) is still its own
shape, 8 pt high. `components/flow/model.ts` `tubeState` decides what a tube shows.

| Piece | File | What it is |
|---|---|---|
| Tube | `components/flow/Rail.tsx` | The level rises in slate ink; the teal float rides on it wherever there is something to count, 0 of n included. A whole count with nothing owed is success ink. A filed case is a whole green tube with no float on its card; on its own page the levels stay where they were left, with no float there or on the FlowBar. It is never amber: the "Needs:" line and its caution icon say what is owed. The level and its float are one value told where to go over a box that never changes size (`MotionLevel`), so nothing is measured. At large text no tube is drawn, on a card from font scale 1.6 and on a section from AX1: the count says it in words |
| FlowBar | `components/flow/FlowBar.tsx` | The case's whole checklist, lying on the page under its heading: a piece per section, as wide as its share of the lines, one float in the first piece not finished, or in the last once all are. Not drawn from AX1 |
| Fraction | `components/flow/Fraction.tsx` | "5/17": the count done as the numeral, the total as its lighter unit |
| InstrumentPanel | `components/ui/InstrumentPanel.tsx` | The one dark surface a screen may have. On an empty Plan and on the weekly review's count; at most one to a screen, never inside a card (`tests/signatures-c27.test.ts`) |

Four departures from the letter of the craft program's §3.1, each decided by the lead on 26 Dec 2026:

1. **FlowBar's empty track is `flowTrack`, not `raised`** (light `#BCC5D3`, dark `#424853`, OR-dim `#3A3A36`). FlowBar
   stands on the page, where `raised` is 1.09:1 in light and the sections not yet reached disappear. The float on it is
   3.57, 5.78 and 4.83:1.
2. **The Checklist heading's count and a finished count are one muted numeral**, not the two-weight form: they repeat
   other counts or are past, and must not be louder than the section in hand.
3. **A section's tube is as long as its header (48 pt, 64 with glove mode or in the room), never as long as its open
   list.** Beside an open list the float of a section at 0 stood at the list's end, off an iPhone SE's screen; a length
   that never changes also keeps S-050 (a collapsed section that grew after one tick) from coming back.
4. **From 1.35x text, Start a case comes before the words on the empty Plan's panel.** After them it did not fit the
   first screen of an iPhone SE.

Known and left: a card's empty track (`raised` on a card) is 1.08 to 1.23:1, so the float shows but the length it travels
hardly does, most of all in increased contrast and OR-dim. The number is always in words beside it.

## 9. The kit as built (C2.1 to C2.5, with C3's changes)

| Piece | File | What it is |
|---|---|---|
| Icon | `components/ui/Icon.tsx` | One map by meaning: an SF Symbol on the iPhone, a Lucide icon on the web. 16 pt beside small text, 20 in rows, 24 in headers, 28 for the stepper's signs. Always one flat color. A caution is a circle, an error an octagon |
| GasMark | `components/ui/GasMark.tsx` | Gas's mark, a float in a tube, drawn from `tube` and apart from the app icon. On an empty page with no drawing of its own and on the crash screen (`features/SafetyNet.tsx`); hidden from VoiceOver |
| Spot | `components/ui/spots.tsx` | Six original drawings, 96 pt: clipboard, logbook, star, person, magnifier, tray |
| EmptyState | `components/ui/EmptyState.tsx` | A page: a drawing, words, at most one action, centered; from 1.35x text no drawing, and the words at the leading edge. A section: words alone |
| ScreenSkeleton | `components/ui/ScreenSkeleton.tsx` | Rows, a card or a form. Still; drawn after 150 ms and kept at least 400 ms |
| Button | `components/ui/Button.tsx` | The filled primary is 52 pt high (48 on a crisis page), every other 48, one in a bar 44; in glove mode all are 64 but the one in a bar. Secondary is `secondaryFill` with no line; where containers take a line it has a `controlLine`. An option is an outline until it is chosen. Plain is words alone. Subtle danger (rose) is the way to Crisis |
| Capsule | `components/ui/useCapsule.ts` | Round ends while the label is one line, a 12 pt corner once it wraps |
| Docked button | `components/ui/Button.tsx` `DockedTextScale`, `FooterTextScale` | Its label stops growing at 1.35x on a page and at 2x in a native sheet, and is shown in the Large Content Viewer |
| Row, RowGroup | `components/ui/Row.tsx` | A row is at least 48 pt (64 in glove mode). Icon 20 pt, 12 pt before the text; from 1.35x text the icon stands over the title and the value under it |
| Chip | `components/ui/Chip.tsx` | With a press, a capsule 48 pt high (64 in glove mode); without, a slate token with no line, 29 pt high at the default text size |
| Field | `components/ui/Field.tsx` | A box at least 50 pt high (64 in glove mode; 110 for several lines), corner 12, 1 pt `controlLine`, 2 pt accent while it is typed in; nothing moves. `wrong` gives it a rose edge and VoiceOver the reason (C3.7). `inline` is one row of a list with a 48 pt box at the end, stacked from 1.35x text |
| Search field | `components/ui/useSearchWell.ts` | 56 pt (64 in glove mode), `raised`, round ends, 1 pt `controlLine`, 2 pt accent on focus; Today's search button has the same look |
| Segmented | `components/ui/Segmented.tsx` | Track `raised`, the chosen one on `thumb` in 600. Capsules in a row; stacked from 1.35x text or where a word would wrap, corners 12 and 8 |
| SwitchRow, Answers | `components/ui/SwitchRow.tsx`, `Answers.tsx` | On or off as one row; two short answers beside their label, which can be unanswered |
| Notice | `components/ui/Appear.tsx` | Corner 12, no leading bar. A note on `raised` with the info mark, a caution on amber with its mark, an error on rose with the octagon. A pinned footer may leave out a note's or an error's mark (`glyph={false}`). Crisis pages keep the 3 pt bar, and a note its slate fill, until C9 |

## 10. Bars, sheets and menus (C2.5, C3.5 to C3.7)

| Piece | File | What it is |
|---|---|---|
| Bar at the top | `components/ui/index.tsx`, `BarSystem.tsx` | Solid `chrome` with Gas's own controls; a 1 pt `line` under it once the page is scrolled, but not on a crisis page. The system's own bar items are built and off (`NATIVE_BAR_ITEMS`, `content/native.ts`; S-878) |
| Crisis in a bar | `components/ui/Button.tsx` `bar` | A rose capsule in a 44 pt target; its text stops at 1.3x |
| Tab bar | `components/shell/NativeShellTabs.ios.tsx` | The system's own, SF Symbols, filled when chosen; it never shrinks. It is told Gas's own light or dark, which reaches the keyboard on OR in OR-dim; with Reduce Transparency on, iOS 26.2 still keeps the bar's old ground after a change until another tab is chosen (S-882, open). Glove mode and the web draw Gas's own |
| In room line | the same file | The system's accessory over the tab bar, iOS 26 and later |
| Row menu | `components/shell/RowMenu.ios.tsx`, `features/library/useRowMenu.ts` | A Library search result held down: Save or Remove favorite, no preview. No row that says something of the resident has one, and there is none while Gas is locked or covered |

**Sheets.** One frame, `features/CaseEditorSheet.tsx`. Start a case, Starting totals, Wrap up and About your training are
pages of their own: on the iPhone the system's form sheet at full height with its grabber (`app/_layout.tsx`), drawn on the
web and Android. The others are drawn everywhere.

- The bar stands on `bg` and never scrolls: Close or Cancel, the title, Crisis. A title too long for the bar stands in the
  page.
- Crisis is filled on a system sheet and a tinted capsule on a drawn one. It never waits and never asks.
- Leaving with something typed asks: Keep editing, Discard, Crisis.
- The footer is pinned where it fits, else it stands after the last row. The log sheet then says "Log case is below" while
  its button is out of sight ("More below" where the button says something else, or two stand one over the other).
- The footer takes no press for 500 ms after it appears, nor for 800 ms from when a drawn sheet starts to rise (with
  Reduce Motion the 500 ms alone). Start a case on the iPhone has neither wait.
- What is typed is held in memory as typed and given back after Crisis or the lock, for 30 minutes of the same day
  (`content/sheetHold.ts`, `content/answerHold.ts`, `content/captureHold.ts`). Start a case also keeps a cleaned copy of its
  note on the phone for the rest of that day, written when Gas goes to the background (`services/captureNote.ts`). Answers that belong to one case or one
  setting stay for as long as Gas runs. "Erase everything" forgets all of it.
- Crisis pressed as a sheet closes still opens the list (`features/CrisisHold.tsx`, `features/deadTouch.ios.ts`). While iOS
  slides a sheet, 0.5 to 0.6 s on the simulator, no touch reaches Gas.

The native sheets, tab bar, In room line and row menu are seen only in the app, not on `/catalogue`.

## 11. Motion, haptics and the floating surface (C3.1 to C3.7)

The rules: `ops/design/MOTION-HAPTICS.md`. The named motions are in `components/ui/Motion.tsx`; the engine that draws them
is chosen when the app is built (`components/motion/`).

| Motion | Where |
|---|---|
| Appear, Leave | Messages; notices and opened folds, which only appear |
| Press, Highlight | Every control; the rows of a list |
| Tick | A checklist line |
| Fold, Complete | A checklist section and an Accordion; the last tick of a section |
| Advance | The log sheet's questions; a case in Wrap up |
| Slide, Swap | The segmented thumb; the body on the Log tab |
| Level | A tube's level and float |
| Swipe | Case and checklist rows |
| Receipt | A case logged on Quick Log |
| Fill, Ink, Roll, Hold, Seal | `/catalogue` only, so far |

- **Static scope** (`components/ui/StaticScope.tsx`): on crisis pages and on every way to Crisis (`features/CrisisWay.tsx`)
  no engine is mounted.
- **Haptics:** one table, `utils/hapticRules.ts`. Success is felt only for a change to the case log.
- **FloatingSurface:** opaque `floating`, corner 12; the one shadow in light, a 1 pt line in OR-dim and in dark increased
  contrast. No message stands on glass (`NATIVE_GLASS` is off and no screen mounts it).

## 12. Pieces of the program's §3 that are not built

| Unit | What it brings |
|---|---|
| C4.0 | BulletBar (with `tube.tick`), Ring, Bars, Sparkline, YearGrid, Roll in use |
| C4.2, C4.3 | The stage track on Today; Hold on Repeat last; GasMark on the lock cover |
| C5.4 | The In-room header as the instrument panel |
| C6.3, C6.5 | Up to two minimums moving in the receipt; the panel at the head of Progress |
| C7.2 | Seal. Its mark, `checkmark.seal.fill`, is not in the icon map yet |
| C8.3, C8.6 | DoseTable; the format lint |
| C9.1 | ScoreScale, LimitBar |
| C10.3, C10.6 | GasMark on About; the recap |
| C11.1, C11.4 | Widgets; Core Haptics patterns |

- **Dropped:** Zoom (spike S4); Assemble (T-C3.6c: a case built from a note stands whole at once, its haptic stays); the
  haptic for a sheet's height, as no sheet has two; hierarchical rendering of status glyphs (it drew the caution's ring at
  half strength, 2.23:1 on its notice, where a mark needs 3:1; `components/ui/Icon.tsx`).
- **Built and off:** the system's own bar items (section 10) and the soft scroll edge that goes with them
  (`components/ui/useBarEdge.ts`, S-878); glass (GAS2-C0B-3).
- **Built and used by no screen:** symbol effects; the preview of a held row (`components/native/PreviewLink.ios.tsx`).
- **Not built, with no unit yet:** menus that repeat the swipe actions. The rows that swipe are cases and checklist lines,
  and iOS draws an open menu over the lock cover (spike S4b), so they wait for a check on the owner's phone.
- **Not built as written, with no unit yet:** the bottom inset of the bar's height plus 12 pt. In the iPhone's own tabs
  iOS adds the bar's height, and every kit page ends in 60 pt of empty space of its own (`components/ui/index.tsx`).

## 13. Rulings that still bind

From the lead's decisions of sessions C2 and C3 (26 to 31 December 2026). Motion has its own list in MOTION-HAPTICS.md.

**Three tones for a message** (S-872; `tests/colour-meaning.test.ts` holds the list, `tests/notice-tones-s872.test.ts` runs it).

| Tone | When | Look | VoiceOver |
|---|---|---|---|
| Note | Something to know; nothing is wrong | `raised`, info mark | read in place |
| Caution | Check this before you go on. An unclear one stays here | amber, a circle | read in place |
| Danger | Something failed or would be lost | rose, an octagon (`error`) | an alert |

A crisis page keeps its old notice with the 3 pt bar through `CrisisLook` until C9. `done` is never drawn on something unfinished.

**Kit**

- A child whose flex changes with the text size takes `rowFill`, never `flex: 1`. A capped text names itself in the Large
  Content Viewer. An icon comes only through `Icon`, in 16, 20, 24 or 28 pt.
- Files in `features/log` and `features/case` have at most 400 lines: move code out first, in a step of its own.
- What lies over live content takes every touch and holds back only what it does; `pointerEvents: "none"` is for what has nothing
  live under it.
- An error never times out. An Undo message never outlives the delete it can undo, and each message has new buttons.
- The crash screen imports nothing that can fail, has Crisis first and no "Send a report" (D-07).
- No message stands on glass (`NATIVE_GLASS` off; the owner may choose otherwise, Y-11e).

**Crisis**

- No way to Crisis depends on the motion engine: the crash screen, the header of `/appstore/crisis`, every Crisis chip and button, the
  rows that lead there and the lock cover stand in a `StaticScope`.
- It never waits or asks, and answers while another finger holds the screen (S-895). No other control does.
- Filled on a system sheet, tinted on a drawn one. Discard never looks like it.
- A question about a touch that iOS must hand over goes to the simulator before review: a view over a sliding sheet passed every test
  and was never touched. Tests with several fingers run on React Native's own touch code (`tests/helpers/touchPhone.ts`). After a
  React Native update `tests/crisis-press-c37a.test.ts` must be green: it reads the library's files.

**Sheets**

- To make a sheet a page of its own: a one-line route; its screen in OWN_PAGE_SHEETS (`app/_layout.tsx`), `name` before `key`; its name in
  PRIVATE; the lists in `app-lock.test.ts` and `splash-launch.test.ts`; `CI=1 npx expo customize tsconfig.json` for the route types.
  State goes in `content/sheetHold.ts`, opening in `features/useSheetRoute.ts`. Close, then push: `hold.done(said, href)`.
- Sheets over a case page stay drawn (log sheet, both calculators, What they prefer, Your plan as a text, About this result), and so does
  Quick Log: Crisis from a system sheet would close the page under it with text not saved (Y-11b).
- No private text in a route's address. A page that closes itself does so by name, never by "back": Crisis may be in front (S-898).
- A button in a system sheet's footer gives its reason to the form (`onError`), or it can cover the form (S-897).
- Log case is pinned only while every suggested, missing or faulty row is whole in view; else it stands after the last row.
- expo-router is patched (`scripts/patch-router.js`, S-900): a tab got its old parameters back. The install stops if the router's code changes.

**The system's bar items** (`NATIVE_BAR_ITEMS`, off, S-878): on iOS 26.2 a bar's glass can keep the look from before a change of light
and dark; four ways in were found, with Crisis at 1.4 to 2.3:1. They come back only when neither that fault nor a dose readable behind the
title can happen on any iOS they are drawn on, measured with real drags: on Plan with the dark card under the bar, at the end of a page, on a
short page and in Increase Contrast. No page edge is sent under a solid bar: it left the tab bar in its old look.

**While a gate runs**, at most one builder works, and none while its unit tests run: timing tests fail on a loaded Mac.

## 14. What a screen may hold

Measured by `scripts/surface-budget.js` on an iPhone SE, first screen (`tests/surface-budget.test.ts`).

| Screen | The one filled button | Controls | Words |
|---|---|---|---|
| Today | the capture bar | 7 | 40 |
| Plan | New case | 7 | 40 |
| Case page | the action for its stage | 7 | 40 |
| OR | none | 10 | 30 |
| Log | Log a case | 7 | 40 |
| Library | none (search) | 8 | 30 |
| A topic page | none | 6 | 60 |
| A sheet | one | 9 | 30 |

## 15. Three depths of a content page

Counted by `scripts/readability.ts` (`tests/readability-tiers.test.ts`). Applies until L1 or C8 changes it.

| Depth | Where | Limit |
|---|---|---|
| Glance | cards, rows, the top of a page | 12 words and 3 number chips |
| Working view ("Quick") | the page; sections closed but the first | 5 bullets a section, 14 words a bullet, 60 words a section |
| Deep ("In-depth") | behind a bullet or the switch | paragraphs of 80 words; no limit on length; citations inline |

A crisis page is never folded. A number stands as a chip with its unit. Sources close a section in one line. How Gas works is not explained
on a content page. The first reading: a drug shows its use and dose; a calculator its result; a setup its position, time, blood loss and
technique; a block its indication, volume, concentration and image; a crisis its first action.
