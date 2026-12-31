# Design system v2 tokens (Y-09), 11 December 2026

Source of truth: `expo/constants/theme.ts`. Guard: `expo/tests/design-tokens.test.ts` (Gas 2.0 files under `app/`,
`components/`, `features/`, and since Y-13 the v1 App Store screens in `app/appstore`). Since craft unit C1.4
(25 December 2026, commit 6cb5dc20) a screen sets text with a role: `<Txt role>` (`expo/components/ui/Txt.tsx`). A raw
`size` on `Txt` is still typed as a `TypeSize`, so an off-scale size is a type error, but only 7 allow-listed tags
pass one (`expo/tests/txt-roles-sweep.test.ts`; list and reasons in `ops/design/FLOWLINE-2.md` §6). `Highlighted`
(`expo/features/CaseChecklist.tsx`), `expo/features/QuickLine.tsx` and the library body text
(`expo/app/library/[id].tsx`) keep a `size?: TypeSize` prop. What craft session C1 built on these tokens, and what
it did not, is in `ops/design/FLOWLINE-2.md` §2 to §7.

## Type

The iOS text styles at the default (Large) Dynamic Type setting (Apple Human Interface Guidelines, Typography).
Running text is **callout, 16 pt**, not body (17 pt): clinical pages are dense and must fit an iPhone SE, and 16 pt was
already the running size. Reading styles keep about 1.45 leading (`line`); titles use the iOS leading. `lineTight`
(C1.3) is the iOS leading of the size, for a one- or two-line row, label or chip.

| Token (`typeScale`) | Size / `line` (pt) | `lineTight` (pt) | Used for (as written for Y-09, except where a role is named) |
|---|---|---|---|
| caption2 | 11 / 16 | 16 | v1 minimum after Y-02b; in Gas 2.0 the image credit (`expo/features/BlockImages.tsx`) and the catalogue's type sample |
| caption | 12 / 17 | 17 | badges, tab labels, fine print; role `label` |
| footnote | 13 / 19 | 18 | secondary lines, subtitles; roles `secondary`, `groupLabel` |
| subhead | 15 / 22 | 20 | dense lists, progress labels (was 14) |
| callout | 16 / 23 | 21 | running text, buttons; roles `body`, `unit` |
| body | 17 / 25 | 22 | inputs, tile and section titles (was 18); roles `cardTitle`, `numeral` |
| title3 | 20 / 26 | 25 | section headings; role `sectionTitle` |
| title2 | 22 / 28 | 28 | Today's preparation title (was 25), checkbox glyph (was 24); role `numeralLarge` |
| title1 | 28 / 34 | 34 | screen titles (was 30), results, slider values (was 26); role `screenTitle` |
| largeTitle | 34 / 41 | 41 | role `numeralHero` (a calculator result, the pace ring number) |

`leading(size, fontScale, loose)` returns `lineTight` below the first accessibility size (AX1, font scale 1.786)
and `line` from AX1 up or when `loose`. Components read it through `expo/components/ui/useLeading.ts` (Row, Chip,
CaseCard's glance line). Running text and every role keep `line`.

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

Section is mounted in `expo/app/weekly-review.tsx` and `expo/app/catalogue.tsx` only.

## Corner radius

Four: badge 8, control 12 (buttons, inputs, search fields, notices), card 22, pill 999. Values up to 11 became badge, 12–17
control and 18 or more card, except the two search fields (18), which are controls.

Since C1.2 and C1.4:

- **Nested radius:** a fill inside a Card or Panel (the Accordion header in `expo/components/ui/Appear.tsx`, the
  boxed row in `expo/features/Discovery.tsx`) takes badge 8 instead of card 22. It is not a fifth token; it is
  written `nested ? radius.badge : radius.card` at those two sites.
- **`borderCurve: "continuous"`** is set with the 22 pt corner on the kit card style
  (`expo/components/ui/styles.ts`), Card's tone bar, Panel, Tile, CaseCard, the Accordion header, the boxed row and
  Today's pill.
- A toned Card's bar clips to the card's inner corner, `radius.card - containerEdge` (22 or 21 pt).

## Colour

Unchanged by Y-09: `palettes.light`, `palettes.dark` and `increasedContrast()` (Y-06a, 7:1) already name every colour;
the seven section tones (`tones`) carry ink, fill and line per scheme (`categoryTone` returns slate for every
category since U2.3). The 14 backgrounds Y-02 counted on Gas 2.0 routes are all palette tokens (page, surface,
raised, chrome, accent, hero, tone fills).

Changed by craft unit C1.2 (commit 805e65ee): the surface ramp and six new tokens. A third scheme, `orDim` (the OR
tab, through `orPalette`), carries the same tokens. Derivation and contrast suite: `ops/design/FLOWLINE-2.md` §1.
Guard: `expo/tests/surface-model.test.ts`.

| Token | Light | Dark | OR-dim | Use |
|---|---|---|---|---|
| `bg` | `#EEF1F6` | `#0D121B` | `#050607` | page |
| `surface` | `#FFFFFF` | `#1C222B` | `#0E1012` | a container's fill |
| `raised` | `#E2E8F1` | `#282E38` | `#16191C` | a fill nested in a container; Panel head |
| `floating` (new) | `#FFFFFF` | `#353B45` | `#16191C` | the top layer (the toast) |
| `line` (dark changed by C2.5, was `#435570`) | `#C8D1DF` | `#4F5661` | `#3A3A36` | the line a control draws today; the returned container edge |
| `separator` (new) | `#CAD1DF` | `#424853` | `#3A3A36` | hairline between rows in one fill; no component draws it yet |
| `controlLine` (new) | `#7D8390` | `#808693` | `#6F6454` | a control's outline, 3:1 on every ground; controls move to it in unit C2.2 |
| `accentFill` (new) | `#006D66` | `#3CC4AE` | `#5DB8A8` | fill of the filled primary (`expo/components/ui/Button.tsx`) |
| `onAccentFill` (new) | `#FFFFFF` | `#04211E` | `#04110F` | label on `accentFill` |
| `containerEdge` (new, a width) | 0 | 0 | 1 | a container's border width in pt |

`increasedContrast(p)` sets `containerEdge` to 1 and gives `line`, `separator` and `controlLine` the base muted
ink, counts `floating` as a ground for the 7:1 inks, and raises `heroMuted` to 7:1 on `hero`. Other tokens (text,
muted, accent, onAccent, danger, warning, chrome, hero, onHero, heroMuted, tones) are in `expo/constants/theme.ts`.

## Icons

Lucide line icons, imported one by one in `components/ui/icons.ts` and named by meaning in `symbols`
(`components/ui/clinical.tsx`, type `SymbolName`: activity, baby, book and so on). SF Symbols (`expo-symbols`) draw only on iOS; the web preview and the audits would lose every icon, so the
switch waits for Y-11 and a device check.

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
`scripts/flow-audit.js` now requires both buttons to be present, level, equal in height and at least 48 px tall.

## Catalogue (Y-10, B-15)

`expo/app/catalogue.tsx` (route `/catalogue`, not linked from the tabs; open it in the web preview): the type scale,
colours and corners, then every shared component in its states: buttons (primary, secondary, danger, crisis chip,
selected, disabled, async success and failure, equal-height pair), segmented choice, checks, fields, search, the
slider / keypad / stepper (follows Preferences), notices, empty state, list rows, cards, panel, accordion, tiles,
progress, result and the icon set. `tests/catalogue.test.ts` fails when a component exported from `components/ui` is
missing from it. The a11y, screenshot and states audits visit it (26 routes in a11y, zero axe findings or small targets).

Use [InfoSheet](../../expo/components/ui/InfoSheet.tsx) for a short explanation and
[CaseEditorSheet](../../expo/features/CaseEditorSheet.tsx) for an editable draft. Both have examples in the catalogue.
InfoSheet is CaseEditorSheet, drawn: Close leads, Crisis trails, no footer. Heads inside a sheet are Section with `within={space.md}`, the sheet's own gap.
Keep draft state on the owning screen so opening Crisis or covering the app can safely remove the modal.
Use [GuardedModal](../../expo/features/AppLock.tsx) for the editor, help and atlas zoom.

- Use explicit Expand and Shrink when room allows. At large text sizes or with a short keyboard viewport,
  use the available height and let actions scroll. The [layout rules](../../expo/content/editorLayout.ts)
  use measured space and glove targets. Keep Crisis reachable at either height.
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
