# Design system v2 tokens (Y-09), 11 December 2026

Source of truth: `expo/constants/theme.ts`. Guard: `expo/tests/design-tokens.test.ts` (Gas 2.0 files under `app/`,
`components/`, `features/`; v1 App Store screens in `app/appstore` move with the re-skin, Y-13). `Txt`, `Highlighted`
and the library body text take a `TypeSize`, so an off-scale size is a type error.

## Type

The iOS text styles at the default (Large) Dynamic Type setting (Apple Human Interface Guidelines, Typography).
Running text is **callout, 16 pt**, not body (17 pt): clinical pages are dense and must fit an iPhone SE, and 16 pt was
already the running size. Reading styles keep about 1.45 leading; titles use the iOS leading.

| Token | Size / leading (pt) | Used for |
|---|---|---|
| caption2 | 11 / 16 | v1 minimum after Y-02b; Gas 2.0 does not use it |
| caption | 12 / 17 | badges, tab labels, fine print |
| footnote | 13 / 19 | secondary lines, subtitles |
| subhead | 15 / 22 | dense lists, progress labels (was 14) |
| callout | 16 / 23 | running text, buttons |
| body | 17 / 25 | inputs, tile and section titles, headline-weight labels (was 18) |
| title3 | 20 / 26 | section headings |
| title2 | 22 / 28 | Today's preparation title (was 25), checkbox glyph (was 24) |
| title1 | 28 / 34 | screen titles (was 30), results, slider values (was 26) |
| largeTitle | 34 / 41 | reserved for Y-11 large titles |

Weights stay as they are: 400, 600 and 700 in Gas 2.0, plus 800 for the "GAS / COMPANION" brand label only.

## Spacing

4 pt grid: 2, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 48 (`space` and `spaceSteps`). Off-grid values moved to the
nearest step, a tie going to the multiple of 8, with two exceptions: tiles keep the B-22 room for long titles (14 → 12)
and Today's preparation card padding goes 22 → 20 to match the screen margin.

## Corner radius

Four: badge 8, control 12 (buttons, inputs, search fields, notices), card 22, pill 999. Values up to 11 became badge, 12–17
control and 18 or more card, except the two search fields (18), which are controls.

## Colour

Unchanged by Y-09: `palettes.light`, `palettes.dark` and `increasedContrast()` (Y-06a, 7:1) already name every colour;
the seven section tones (`tones`, `categoryTone`) carry ink, fill and line per scheme. The 14 backgrounds Y-02 counted on
Gas 2.0 routes are all palette tokens (page, surface, raised, chrome, accent, hero, tone fills).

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
