# Design system v2 tokens (Y-09), 11 December 2026

Source of truth: `expo/constants/theme.ts`. Guard: `expo/tests/design-tokens.test.ts` (Gas 2.0 files under `app/`,
`components/`, `features/`, and since Y-13 the v1 App Store screens in `app/appstore`). Since craft unit C1.4
(25 December 2026, commit 6cb5dc20) a screen sets text with a role: `<Txt role>` (`expo/components/ui/Txt.tsx`). A raw
`size` on `Txt` is still typed as a `TypeSize`, so an off-scale size is a type error, but only 7 allow-listed tags
pass one (`expo/tests/txt-roles-sweep.test.ts`; list and reasons in `ops/design/FLOWLINE-2.md` §6). `Highlighted`
(`expo/features/CaseChecklist.tsx`), `expo/features/QuickLine.tsx` and the library body text
(`expo/app/library/[id].tsx`) keep a `size?: TypeSize` prop. What craft sessions C1 to C3 built on these tokens,
and what they did not, is in `ops/design/FLOWLINE-2.md` §2 to §12.

## Type

The iOS text styles at the default (Large) Dynamic Type setting (Apple Human Interface Guidelines, Typography).
Running text is **callout, 16 pt**, not body (17 pt): clinical pages are dense and must fit an iPhone SE, and 16 pt was
already the running size. Reading styles keep about 1.45 leading (`line`); titles use the iOS leading. `lineTight`
(C1.3) is for a one- or two-line row, label or chip: the iOS leading of the size from 13 to 20 pt, and the same as
`line` at every other size.

| Token (`typeScale`) | Size / `line` (pt) | `lineTight` (pt) | Used for (as written for Y-09, except where a role is named) |
|---|---|---|---|
| caption2 | 11 / 16 | 16 | v1 minimum after Y-02b; in Gas 2.0 the image credit (`expo/features/BlockImages.tsx`) and the catalogue's type sample |
| caption | 12 / 17 | 17 | badges, tab labels, fine print; role `label` |
| footnote | 13 / 19 | 18 | secondary lines, subtitles; roles `secondary`, `groupLabel` |
| subhead | 15 / 22 | 20 | dense lists, progress labels (was 14) |
| callout | 16 / 23 | 21 | running text, buttons; roles `body`, `unit` |
| body | 17 / 25 | 22 | inputs, tile titles, the title in a bar (was 18); roles `cardTitle`, `numeral` |
| title3 | 20 / 26 | 25 | section headings; role `sectionTitle` |
| title2 | 22 / 28 | 28 | the title of Today's large case card (was 25), a log question, a sheet's title that does not fit its bar; role `numeralLarge` (a dose, Today's charts) |
| title1 | 28 / 34 | 34 | screen titles (was 30), calculator results, slider values (was 26); role `screenTitle` |
| largeTitle | 34 / 41 | 41 | role `numeralHero`, drawn once: the week's count in the weekly review |

`leading(size, fontScale, loose)` returns `lineTight` below the first accessibility size (AX1, font scale 1.786)
and `line` from AX1 up or when `loose`. Row, Chip and CaseCard's glance line read it through
`expo/components/ui/useLeading.ts`; Field's inline row and the title in a sheet's bar call `leading()` themselves.
Running text and every role keep `line`.

### Text roles (`textRoles`, `roleCaps`)

| Role | Size / leading (pt) | Weight | Dynamic Type cap below AX1 |
|---|---|---|---|
| screenTitle | 28 / 34 | 700 | 1.5 |
| sectionTitle | 20 / 26 | 600 | 1.6 |
| cardTitle | 17 / 25 | 600 | 1.8 |
| body | 16 / 23 | 400 | none |
| secondary | 13 / 19 | 400 | none |
| label | 12 / 17 | 600 | 2.0 |
| numeral | 17 / 25 | 600, tabular figures | none |
| numeralLarge | 22 / 28 | 600, tabular figures | none |
| numeralHero | 34 / 41 | 700, tabular figures | 1.3 |
| groupLabel (C1.3) | 13 / 19 | 600 | none |
| unit (C1.3) | 16 / 23 | 400 | none |

From AX1, `screenTitle` and `sectionTitle` drop to 17 / 25 and the three titles take no cap (`roleStyle`,
`roleCap`); `label` and `numeralHero` keep theirs. No role sets `dynamicTypeRamp` (reason in the comment on
`roleCaps`).

### Weights

Three: 400, 600, 700, and no other in `app`, `components`, `features`, `constants`
(`expo/tests/font-weights.test.ts`). No 800 is written anywhere in those folders. `<Txt bold>` is 600, and 700 on a
crisis screen (`boldWeight`). 700 is otherwise the screen title and hero numerals only (8 sites in 6 files, listed
in the test).

### Numeral face

`numeralFace`: `rounded` is `fontFamily: "ui-rounded"`, `system` adds nothing. Opt-in per screen through
`expo/components/ui/NumeralFace.tsx`, iOS only: Today, Plan, Log, the case page and the weekly review. Never part of
a role; never on Library, tools, crisis pages, v1 screens or a dose line.

## Spacing

4 pt grid: 2, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 48 (`space` and `spaceSteps`). Off-grid values moved to the
nearest step, a tie going to the multiple of 8, with two exceptions: tiles keep the B-22 room for long titles (14 → 12)
and Today's preparation card padding goes 22 → 20 to match the screen margin.

Names (`space`): xxs 2, xs 4, sm 8, md 12, lg 16, xl 20, xxl 24, xxxl 28, huge 36; 32, 40 and 48 are steps with no
name.

Vertical tiers (`stack`, C1.3), drawn by `expo/components/ui/Section.tsx` over the kit screen's own 16 pt gap:

| Token | Value (pt) | Use |
|---|---|---|
| `stack.tight` | 8 | inside one thing (a Section's label to its content) |
| `stack.related` | 12 | between siblings |
| `stack.section` | 24 | above a section |
| `stack.sectionTight` | 20 | above a section where 24 would push a budgeted control off the first screen |

Section is mounted in `expo/app/catalogue.tsx`, `expo/features/ResultDetails.tsx` and
`expo/features/attending/MessageAttending.tsx`. The last two stand in a sheet, whose gap is 12 pt, and pass
`within={space.md}`.

## Corner radius

Four: badge 8, control 12 (fields, check boxes, notices, messages), card 22, pill 999. A button or a chip is a pill
while its label is one line and takes 12 once it wraps (`expo/components/ui/useCapsule.ts`, C2.2). The search field is
a pill. A segmented track is a pill, and takes 12 with badge 8 inside it when its options are stacked. At Y-09, values
up to 11 became badge, 12 to 17 control, and 18 or more card.

Since C1.2, C1.4 and C2.2:

- **Nested radius:** `nestedRadius(inset, outer = 22)` is the container's corner less the inset, snapped to 12 or 8.
  An inset of 4, 8 or 12 pt gives 12; 16 or 20 pt gives 8. It is not a fifth token. The Accordion header
  (`expo/components/ui/Appear.tsx`), the boxed row (`expo/features/Discovery.tsx`) and RowGroup
  (`expo/components/ui/Row.tsx`) take `nestedRadius(16)`, 8 pt, inside a Card or Panel and card 22 elsewhere. On a
  crisis page RowGroup keeps 12.
- **`borderCurve: "continuous"`** is set with the 22 pt corner on the kit card style (`expo/components/ui/styles.ts`),
  Card's tone bar, Panel, Tile, InstrumentPanel, RowGroup, CaseCard, the Accordion header, the boxed row, Today's pill
  and `expo/features/log/MinimumCard.tsx`, and with the 12 pt corner on FloatingSurface. The 22 pt corners drawn
  without it are listed in `ops/design/FLOWLINE-2.md` §3.
- A toned Card's bar clips to the card's inner corner, `radius.card - containerEdge` (22 or 21 pt).

## Sizes, the flow tube and motion

| Token | Value | Use |
|---|---|---|
| `metrics.target` | 48 pt | least height of a control |
| `metrics.primaryTarget` (C2.2) | 52 pt | the filled primary, not on a crisis page |
| `metrics.gloveTarget` | 64 pt | a control in glove mode |
| `metrics.contentWidth` | 960 pt | widest content of a page or sheet |
| `tube` (C2.4, C2.7) | track 6, corner 3, float 10, ring 2, gap 10 pt | GasMark, the rail and FlowBar. `tube.tick` (2 by 14 pt) is drawn by nothing yet |
| `AX1`, `AX3` | font scale 1.786, 2.643 | where layouts change for the accessibility sizes |
| `rowFill` | grow 1, shrink 1, width 0 | the child that takes the rest of a row; never in a column |

A control in the stack's bar is 44 pt high, in glove mode too. Motion: `metrics.motion` (times in ms), `motionCurves`
(`enter`, `exit`, `move`, `linear`) and `motionSprings` (`press`, `move`, `pop`, `toss`). Their values and rules are in
`ops/design/MOTION-HAPTICS.md` §2, and only there. Guards: `expo/tests/motion.test.ts`,
`expo/tests/motion-kit.test.ts`, `expo/tests/touch-c32.test.ts`.

## Color

Unchanged by Y-09: `palettes.light`, `palettes.dark` and `increasedContrast()` (Y-06a, 7:1) already name every color;
the seven section tones (`tones`) carry ink, fill and line per scheme (`categoryTone` returns slate for every
category since U2.3). The 14 backgrounds Y-02 counted on Gas 2.0 routes are all palette tokens (page, surface,
raised, chrome, accent, hero, tone fills).

Changed by craft unit C1.2 (commit 805e65ee): the surface ramp and six new tokens. C2.2 added `secondaryFill` and
`thumb`, C2.5 moved dark `line` and `chrome` onto the ramp's hue, and C2.7 added `flowTrack` and `panel`. A third
scheme, `orDim` (the OR tab, through `orPalette`), carries the same tokens. Derivation and contrast suite:
`ops/design/FLOWLINE-2.md` §1. Guards: `surface-model.test.ts`, `controls-c22.test.ts`, `signatures-c27.test.ts` and
`increased-contrast.test.ts` in `expo/tests/`.

| Token | Light | Dark | OR-dim | Use |
|---|---|---|---|---|
| `bg` | `#EEF1F6` | `#0D121B` | `#050607` | page |
| `surface` | `#FFFFFF` | `#1C222B` | `#0E1012` | a container's fill |
| `raised` | `#E2E8F1` | `#282E38` | `#16191C` | a fill nested in a container; the track of Segmented and of the two-answer control; the search field; the tube's track in a card; a count bar's track; a note Notice; a loading shape; the ground of a pressed row, not in OR-dim |
| `floating` (C1.2) | `#FFFFFF` | `#353B45` | `#16191C` | the top layer: `FloatingSurface` (`expo/components/ui/FloatingSurface.tsx`), on which every message and receipt stands, always opaque. In light it has the app's one shadow, `FLOATING_SHADOW`; in the dark schemes it has none, only the container edge. Also the paper in the empty-state drawings |
| `line` (dark changed by C2.5, was `#435570`) | `#C8D1DF` | `#4F5661` | `#3A3A36` | the container edge where it returns; the edge of the page's bar once scrolled, of the tab bar and of a pinned footer; the hairlines of a crisis page; the empty bars of a chart. It is under 3:1, so a control's outline is `controlLine` |
| `separator` (C1.2) | `#CAD1DF` | `#424853` | `#3A3A36` | hairline between rows in one fill (RowGroup, PanelRows, SwitchRow, the log sheet's entry), and under a sheet's bar and over its footer |
| `controlLine` (C1.2) | `#7D8390` | `#808693` | `#6F6454` | a control's outline (field, unchecked box, unselected chip, option button, search field) and the track of a switch that is off. At least 3:1 on every ground: lowest 3.09:1 light, 3.09:1 dark, 3.05:1 OR-dim |
| `accentFill` (C1.2) | `#006D66` | `#3CC4AE` | `#5DB8A8` | fill of the filled primary (`expo/components/ui/Button.tsx`), the track of a switch that is on, a logged day's bar in Today's chart |
| `onAccentFill` (C1.2) | `#FFFFFF` | `#04211E` | `#04110F` | label on `accentFill` |
| `containerEdge` (C1.2, a width) | 0 | 0 | 1 | a container's border width in pt |
| `secondaryFill` (C2.2) | `#C6E5DE` | `#1E4648` | `#16191C` | the tint of a secondary button and nothing else; its teal label is 4.64, 6.52 and 7.47:1 on it |
| `thumb` (C2.2) | `#FFFFFF` | `#424853` | `#3A3A36` | the chosen segment; its word is 15.29, 8.43 and 6.32:1 on it |
| `flowTrack` (C2.7) | `#BCC5D3` | `#424853` | `#3A3A36` | FlowBar's empty track on the page; the float is 3.57, 5.78 and 4.83:1 on it |
| `panel.mark` (C2.7) | `#77DFCB` | `#77DFCB` | `#5DB8A8` | the filled button and a logged day's bar in an InstrumentPanel |
| `panel.onMark` (C2.7) | `#092B29` | `#092B29` | `#04110F` | label on `panel.mark` |
| `panel.track` (C2.7) | `#44697B` | `#44697B` | `#3A3A36` | an empty day's bar in an InstrumentPanel |
| `chrome` (dark changed by C2.5, was `#152034`) | `#F9FBFF` | `#161B24` | `#0E1012` | the stack's bar and the tab bar |

`increasedContrast(p)` raises every ink (accent, danger, warning and the seven tone inks) to 7:1 on the page, surface,
raised, floating, chrome and every tone fill. It sets `containerEdge` to 1, gives `line`, `separator` and
`controlLine` the base muted ink, `muted` the `text` ink and `secondaryFill` the teal tone's fill. It moves three more
only where they need it: light and OR-dim `accentFill` follow `accent` (light: `#005550`), `thumb` moves until its
word is 7:1 (only OR-dim's does), and OR-dim `heroMuted` goes to `#ACA395`.

`panelPalette(p)` is the palette inside an InstrumentPanel (`expo/components/ui/InstrumentPanel.tsx`): ground `hero`,
words `onHero` and `heroMuted`, filled button `panel.mark` with `panel.onMark`. The panel hands it to what it holds.

The other tokens (text, muted, accent, onAccent, danger, warning, hero, onHero, heroMuted, tones) are in
`expo/constants/theme.ts`. New components take a color by meaning, with `roles(p)`: action teal, danger rose, caution
amber, info blue, success green, suggested purple, neutral slate.

## Icons

Every icon is named by meaning in one map, `iconMap` (`expo/components/ui/Icon.tsx`, type `IconName`). The iPhone
draws the SF Symbol (`expo-symbols`, through `Symbol.ios.tsx`); the web preview, and a build without the symbols
module, draws the Lucide icon of the same name, imported one by one in `expo/components/ui/icons.ts`. Sizes: 16 beside
small text, 20 in rows, 24 in headers and empty states, 28 for the stepper's signs. An icon with `scale` grows with
the text, up to 2 times. An icon is one flat color and is hidden from VoiceOver; the words beside it carry the
meaning. Outside the v1 screens only `Icon.tsx` draws a Lucide icon (`expo/tests/icon-family.test.ts`).

## Measured (`node scripts/style-inventory.js expo/dist`, 393 × 852, light; dark is the same)

| Distinct values | Gas 2.0 routes (15) before → after | All 21 routes before → after |
|---|---|---|
| Font sizes | 11 → 8 | 15 → 13 |
| Corner radii | 11 → 4 | 16 → 10 |
| Padding combinations | 13 → 8 | 28 → 26 |
| Gaps | 9 → 4 | 9 → 6 |

The remaining Gas 2.0 padding values include react-navigation's own tab-bar item padding (5 pt), which Gas does not
set. What is left on all routes is on the five v1 screens (Y-13).

Today's template shortcuts (Y-03 finding 11): heights at 375 px wide 66 and 86 px → 86 and 86 px (Button `fill`);
at 393 px 66 and 66 px both before and after (original measurement). In run 130 the pair measured 62 and 62 px at both widths.
The shortcuts have since moved to the Log tab. `scripts/flow-audit.js` now requires Today's pace and week cards to be
present, level, equal in height and at least 48 px tall.

## Catalogue (Y-10, B-15)

`expo/app/catalogue.tsx` (route `/catalogue`, not linked from the tabs; open it in the web preview) shows, in the
scheme it is drawn in, the text roles, colors, rhythm, surfaces and corners, with one block in OR-dim; then every
shared component in its states: buttons, choices and checks, fields, search, the slider, keypad or stepper (follows
Preferences), notices and messages, rows, cards, panels, folds, tiles, sheets, the icon set, loading, empty and failed
states, and the Flowline parts. Two folds hold the named motions (`expo/features/dev/MotionCatalogue.tsx`) and the
touch language (`expo/features/dev/TouchCatalogue.tsx`). `expo/tests/catalogue.test.ts` fails when a component
exported from the kit or from `components/flow` is missing. The a11y, screenshot and states audits visit it; the a11y
audit reads 28 routes (`scripts/accessibility-routes.js`).

Use [InfoSheet](../../expo/components/ui/InfoSheet.tsx) for a short explanation and
[CaseEditorSheet](../../expo/features/CaseEditorSheet.tsx) for an editable draft. Both have examples in the catalogue.
InfoSheet is CaseEditorSheet, drawn: Close leads, Crisis trails, no footer. Heads inside a sheet are Section with
`within={space.md}`, the sheet's own gap.
Keep draft state on the owning screen so opening Crisis or covering the app can safely remove the modal.
The lock covers every sheet: CaseEditorSheet stands in [GuardedModal](../../expo/features/AppLock.tsx) when it is
drawn and in GuardedSheet when it is the iPhone's own sheet. The atlas zoom uses GuardedModal itself. No other file
mounts a `Modal` of its own.

- A sheet has one height; there is no Expand or Shrink. Its bar is one row and never scrolls: Close or Cancel, the
  title, Crisis. In a drawn sheet the footer is pinned while the text is at most 1.3 times its size and there is room
  for a field over it; else it scrolls after the last row. In the iPhone's own sheet it stays pinned until less than
  240 pt is left, or 420 pt at larger text. The [layout rules](../../expo/content/editorLayout.ts) use measured space
  and glove targets.
- The backdrop never discards an edit. After changes, Cancel leads to Keep editing or Discard.
  Save stays unavailable during a write. A failed write leaves the draft intact.
- Respect Reduce Motion. The date illustration is original to Gas and decorative. The day and date are text.
  Check keyboard, switcher, focus and dismissal on iPhone before closing B-15 or Y-11b.

## Re-skin of the v1 screens (Y-13)

The five v1 App Store screens (`app/appstore`) take the same tokens; style only, no content change (D-12;
`tests/appstore-parity.test.ts` unchanged and green). 156 style lines snapped with the same dry-run-first script as
Y-09 (14 → 15 pt and 18 → 17 pt text, 10 and 14 pt radii → 8 and 12, off-grid spacing to the 4 pt grid); the stack
header title is set to 17 pt (iOS headline; the web default was 18 px). Icon and GO-button backgrounds on the crisis
list were the ink with a 13% alpha; they now use the opaque tone fill (`fillBehind`, `constants/legacyPalette.ts`), and
the critical-step border uses the rose line. `tests/design-tokens.test.ts` now scans `app/appstore` too and fails on any
`+ '22'`-style alpha tint.

| Distinct values (393 × 852, light) | v1 routes (6) before → after | All 21 routes before → after |
|---|---|---|
| Font sizes | 12 → 9 | 13 → 9 (all on the scale; 11 pt only on the calculator tabs) |
| Corner radii | 7 → 4 | 10 → 6 (2 and 10 px are the slider library's own track and thumb) |
| Padding combinations | 20 → 13 | 26 → 18 |
| Gaps | 5 → 3 | 6 → 4 |
| Backgrounds | 19 → 17 | |

Contrast after: v1 routes 852 text elements, 0 under 4.5:1 (min 5.42) and 0 under 7:1 with increased contrast (min
7.02). Screenshots: 36 v1 shots (three sizes, two schemes), 0 faults; a11y 21 routes, axe 0, small targets 0.
Before/after at iPhone SE, light, for every tab, a library page, Start a case and the six v1 routes:
`ops/audits/shots/y13/` (before = commit 56e29cf, the last before Y-09).
