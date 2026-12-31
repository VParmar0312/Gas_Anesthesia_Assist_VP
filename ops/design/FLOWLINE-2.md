# Flowline 2

The design layer the craft program adds to Flowline (`ops/prompts/CRAFT-PROGRAM.md` §3, D-123, D-127, D-135).
`ops/v3/fable/04-DESIGN-SYSTEM.md` stays the specification. The lead writes this file from the tables the craft units
return; builders do not edit it. **State on 31 Dec 2026 (craft session C3, after unit C3.7).** Section 1 is the
color derivation from session C0b, kept as written except the suite (1.3 and 1.4) and the dark `line` and `chrome`
values in 1.5 and in 1.6 item 7, which are computed from `expo/constants/theme.ts` at commit b5299271. Sections 2 to 7
say what C1 built, with what C2 and C3 changed; section 8 the signatures; section 9 the kit; section 10 bars, sheets and
menus; section 11 motion, haptics and the floating surface; section 12 the pieces of the program's §3 that are not
built. Times and curves are in `ops/design/MOTION-HAPTICS.md`. Paths are under `expo/`. The owner judges all of it on a
phone in Build A (D-135); section 7 says what has been checked so far.

## 1. Color tokens and the contrast suite (ledger T-C0b.hex)

**Result.** The dark elevation ramp of §3.2 (page L 0.18, surface 0.25, raised 0.30, floating 0.35, hue 262,
chroma 0.02) is `#0D121B`, `#1C222B`, `#282E38`, `#353B45`. The two light changes (`#F3F5FA` to `#EEF1F6`,
`#EAF0F8` to `#E2E8F1`) keep every text ink at 5.04:1 or better. New tokens: `floating`, `separator`,
`controlLine` (3.09:1 at its lowest, on light raised and on dark floating) and `accentFill` with `onAccentFill`
(dark `#3CC4AE` with `#04211E`, 7.81:1). **Suite: 642 counted pairs over six palettes (light, dark, OR-dim, and
increased contrast of each), 0 under 4.5:1 for text and 0 under 3:1 for control lines, hero numerals and marks.**
Glove mode is a size setting, not a color scheme, so the four schemes are light, dark, OR-dim and increased
contrast.

**How it was made and checked.** `ops/design/tools/flowline2-palette.mjs` (Node, standard library; run from the
repository root; it reads `expo/constants/theme.ts`, never writes it, and exits 2 (after printing FAIL and still
writing its table) if the theme no longer holds the "from" values, which is the case now that C1.2 has applied the
table). It made 1.1, 1.2, 1.5 and 1.6 (the dark `line` and `chrome` values in 1.5 and in 1.6 item 7 now follow the
code). The tables in 1.3 and 1.4 are computed from the palettes, `increasedContrast()` and `panelPalette()` that
`theme.ts` itself exports, with the same WCAG 2 formula. For the C0b tables, a second agent wrote its own conversion
and recomputed every token and the pairs near a threshold: no hex differed by more than 1 in a channel and no ratio by
more than 0.02. Its two points are about coverage, not values:
- The suite does not list primary and muted text **on tone fills** (panel headers, notices, the selected subtle
  button, the neutral chip). Tone fills do not change here. Recomputed: the lowest is muted `#526078` on the light
  purple fill, 5.43:1; dark 6.58:1; OR-dim 5.55:1. `tests/surface-model.test.ts` ("S-829 (6)") now holds these
  pairs in six palettes, with the same three lowest values.
- The suite's count is of cells: of the 642 in 1.3, 411 are distinct ink, ground and rule combinations (some
  inks and grounds are equal within a scheme).

**Not decided here** (each keeps the default named in 1.6 until a unit or the owner changes it): the light value of
`floating`; the derived OR-dim and increased-contrast tokens; whether `increasedContrast()` should count
`floating` as a ground (four dark inks would change); dark `hero` and `chrome`, which are off the new ramp; tone
fills without a hairline on the new grounds; whether `separator` reuses today's `line`.

**Settled by C1.2 (ledger S-829; `constants/theme.ts`, `tests/surface-model.test.ts`).** The tables in 1.3 and
1.4 show the code's values; where another part of section 1 differs from the code, the code is right:

| Point | In the code now |
|---|---|
| Light `floating` | `#FFFFFF`, as proposed |
| OR-dim and increased-contrast tokens | As the "other schemes" table in 1.1, hex for hex (asserted in the test) |
| `floating` as a ground of `increasedContrast()` | It is one. Increased dark inks moved: danger `#FFBAC6`, blue `#B3CDFF`, purple `#DDC0FF`, rose `#FFBAC7` (1.4) |
| `heroMuted` in increased contrast | Raised to 7:1 on `hero`. Only OR-dim moves: `#9A8F7E` to `#ACA395`, 7.08:1 |
| Dark `hero` | Unchanged (`#183B4B`). The instrument panel stands on the page, on an empty Plan and the weekly review only, never in a card (`tests/signatures-c27.test.ts`) |
| Dark `chrome` and `line` (C2.5, S-853; `tests/surface-model.test.ts`) | On the ramp's hue and chroma: `chrome` `#152034` to `#161B24` (page 1.09, surface 1.08), `line` `#435570` to `#4F5661` (page 2.53, surface 2.16, raised 1.84, floating 1.52, chrome 2.33) |
| Tone fills | Not re-tuned. A container's ground is `surface` or `raised`, never a tone fill alone (section 2) |
| `separator` | Its own token (`#CAD1DF` light, `#424853` dark). Drawn between rows since unit C2.2 |
| `containerEdge` (added by C1.2, not in the C0b tables) | 0 in light and dark, 1 in OR-dim and in increased contrast of all three |

### 1.1 Token table

"Lowest text ratio" is the lowest ratio of any body text ink of that scheme (text, muted, accent, danger, warning
and the seven tone inks) on that ground; the rule is 4.5:1.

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

Dark ramp, from the plan's lightness values at hue 262 and chroma 0.02 (all four in the sRGB gamut):

| Layer | OKLCH | Hex | In theme.ts before C1.2 | Step up from the layer below |
|---|---|---|---|---|
| page (`bg`) | 0.18 0.02 262 | `#0D121B` | `#0C1220` (OKLCH 0.184 0.030 266) | - |
| `surface` | 0.25 0.02 262 | `#1C222B` | `#172134` (OKLCH 0.248 0.039 263) | 1.17:1 |
| `raised` | 0.30 0.02 262 | `#282E38` | `#202E46` (OKLCH 0.301 0.048 261) | 1.17:1 |
| `floating` | 0.35 0.02 262 | `#353B45` | no token | 1.21:1 |

The same tokens in the other schemes (derived, see question 2):

| Scheme | page | surface | raised | floating | separator | controlLine | accentFill / onAccentFill |
|---|---|---|---|---|---|---|---|
| light | `#EEF1F6` | `#FFFFFF` | `#E2E8F1` | `#FFFFFF` | `#CAD1DF` | `#7D8390` | `#006D66 / #FFFFFF` |
| dark | `#0D121B` | `#1C222B` | `#282E38` | `#353B45` | `#424853` | `#808693` | `#3CC4AE / #04211E` |
| orDim | `#050607` | `#0E1012` | `#16191C` | `#16191C` | `#3A3A36` | `#6F6454` | `#5DB8A8 / #04110F` |
| increasedContrast(light) | `#EEF1F6` | `#FFFFFF` | `#E2E8F1` | `#FFFFFF` | `#526078` | `#526078` | `#005550 / #FFFFFF` |
| increasedContrast(dark) | `#0D121B` | `#1C222B` | `#282E38` | `#353B45` | `#AFBFD7` | `#AFBFD7` | `#3CC4AE / #04211E` |
| increasedContrast(orDim) | `#050607` | `#0E1012` | `#16191C` | `#16191C` | `#9A8F7E` | `#9A8F7E` | `#5DB8A8 / #04110F` |

### 1.2 The two light changes, re-measured

Page `#F3F5FA` to `#EEF1F6`, raised `#EAF0F8` to `#E2E8F1`. Surface stays `#FFFFFF`. Every
text ink is 4.5:1 or better on both new values when the last column says pass.

| Ink | Hex | On page, before | On page, after | On raised, before | On raised, after | Rule | Result |
|---|---|---|---|---|---|---|---|
| text (primary) | `#18253E` | 14.02 | 13.51 | 13.34 | 12.42 | 4.5:1 | pass |
| muted | `#526078` | 5.83 | 5.62 | 5.55 | 5.16 | 4.5:1 | pass |
| accent (links, text buttons) | `#006D66` | 5.70 | 5.49 | 5.42 | 5.04 | 4.5:1 | pass |
| danger | `#B22943` | 5.85 | 5.64 | 5.57 | 5.18 | 4.5:1 | pass |
| warning | `#825000` | 6.22 | 5.99 | 5.92 | 5.50 | 4.5:1 | pass |
| action (teal ink) | `#006D66` | 5.70 | 5.49 | 5.42 | 5.04 | 4.5:1 | pass |
| info (blue ink) | `#2756B1` | 6.31 | 6.08 | 6.00 | 5.58 | 4.5:1 | pass |
| suggested (purple ink) | `#7541A2` | 6.35 | 6.11 | 6.04 | 5.62 | 4.5:1 | pass |
| caution (amber ink) | `#825000` | 6.22 | 5.99 | 5.92 | 5.50 | 4.5:1 | pass |
| danger (rose ink) | `#B22943` | 5.85 | 5.64 | 5.57 | 5.18 | 4.5:1 | pass |
| success (green ink) | `#326C39` | 5.76 | 5.55 | 5.48 | 5.10 | 4.5:1 | pass |
| neutral (slate ink) | `#465265` | 7.25 | 6.99 | 6.90 | 6.42 | 4.5:1 | pass |
| controlLine (new) | `#7D8390` | 3.49 | 3.36 | 3.32 | 3.09 | 3:1 | pass |
| line (today's outline) | `#C8D1DF` | 1.41 | 1.36 | 1.34 | 1.25 | 3:1 | FAIL |

### 1.3 The suite

Schemes, by their names in `expo/constants/theme.ts`: `palettes.light`, `palettes.dark`, `orDim` (the OR tab's
darkened-room scheme) and `increasedContrast(p)` (computed by that function from each of the other three). Glove mode
is not a color scheme: it is a size setting (`metrics.gloveTarget`, 64 pt), so it has no palette to measure. Every
value is the one in the file at commit b5299271.

Counted: text inks on page, surface, raised, floating and chrome, and each tone ink on its own fill (4.5:1); `onHero`
and `heroMuted` on `hero` (4.5:1); the label on each filled accent (4.5:1); a secondary button's label on
`secondaryFill`, the chosen segment's word on `thumb`, and the label of an instrument panel's button, `panel.onMark` on
`panel.mark` (4.5:1); `controlLine` on every surface and tone fill (3:1); a hero numeral in `text` and in `onHero`
(3:1); the flow tube's marks, on a card's track (`raised`) and on FlowBar's (`flowTrack`, which lies on the page), the
filled accent as a shape, and `panel.mark` on `hero` and on `panel.track` (3:1). Not counted: body inks on `hero` and
`onHero` on the body surfaces (the theme never puts them there: 3.1 gives the panel `onHero` text only), shown as n/a;
the separator, the steps between surfaces and the new fills as shapes (decorative).

#### light

Grounds: page `#EEF1F6`, surface `#FFFFFF`, raised `#E2E8F1`, floating `#FFFFFF`, chrome `#F9FBFF`, hero `#163A4A`.

| Text ink | Hex | page | surface | raised | floating | chrome | own fill | hero |
|---|---|---|---|---|---|---|---|---|
| text (primary) | `#18253E` | 13.51 | 15.29 | 12.42 | 15.29 | 14.76 | n/a | n/a |
| muted | `#526078` | 5.62 | 6.36 | 5.16 | 6.36 | 6.14 | n/a | n/a |
| accent (links, text buttons) | `#006D66` | 5.49 | 6.21 | 5.04 | 6.21 | 6.00 | n/a | n/a |
| danger | `#B22943` | 5.64 | 6.38 | 5.18 | 6.38 | 6.16 | n/a | n/a |
| warning | `#825000` | 5.99 | 6.78 | 5.50 | 6.78 | 6.55 | n/a | n/a |
| action (teal ink) | `#006D66` | 5.49 | 6.21 | 5.04 | 6.21 | 6.00 | 5.45 | n/a |
| info (blue ink) | `#2756B1` | 6.08 | 6.88 | 5.58 | 6.88 | 6.64 | 6.02 | n/a |
| suggested (purple ink) | `#7541A2` | 6.11 | 6.92 | 5.62 | 6.92 | 6.68 | 5.92 | n/a |
| caution (amber ink) | `#825000` | 5.99 | 6.78 | 5.50 | 6.78 | 6.55 | 6.17 | n/a |
| danger (rose ink) | `#B22943` | 5.64 | 6.38 | 5.18 | 6.38 | 6.16 | 5.57 | n/a |
| success (green ink) | `#326C39` | 5.55 | 6.29 | 5.10 | 6.29 | 6.07 | 5.61 | n/a |
| neutral (slate ink) | `#465265` | 6.99 | 7.91 | 6.42 | 7.91 | 7.63 | 6.86 | n/a |
| onHero | `#F1FCFF` | n/a | n/a | n/a | n/a | n/a | n/a | 11.57 |
| heroMuted | `#C4DFEA` | n/a | n/a | n/a | n/a | n/a | n/a | 8.68 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#FFFFFF` | `#006D66` | 6.21 |
| onAccentFill on accentFill | `#FFFFFF` | `#006D66` | 6.21 |
| action (teal ink) on secondaryFill | `#006D66` | `#C6E5DE` | 4.64 |
| text (primary) on thumb | `#18253E` | `#FFFFFF` | 15.29 |
| panel.onMark on panel.mark | `#092B29` | `#77DFCB` | 9.50 |

Control line `#7D8390` (rule 3:1): page 3.36, surface 3.80, raised 3.09, floating 3.80, chrome 3.67, teal fill 3.34, blue fill 3.33, purple fill 3.25, amber fill 3.46, rose fill 3.32, green fill 3.39, slate fill 3.30.

Hero numeral (rule 3:1): text (primary) on page 13.51, text (primary) on surface 15.29, text (primary) on raised 12.42, text (primary) on floating 15.29, text (primary) on chrome 14.76, onHero on hero 11.57.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 6.42; tube whole (green ink) on track (raised) 5.10; float (teal ink) on track (raised) 5.04; float (teal ink) on its ring (surface) 6.21; tube fill (slate ink) on flowTrack 4.54; tube whole (green ink) on flowTrack 3.61; float (teal ink) on flowTrack 3.57; float (teal ink) on its ring (page) 5.49; accentFill shape on page 5.49; accentFill shape on surface 6.21; accentFill shape on raised 5.04; accentFill shape on floating 6.21; accentFill shape on chrome 6.00; panel.mark on hero 7.60; panel.mark on panel.track 3.72.

Separator `#CAD1DF` (decorative, not counted): page 1.35, surface 1.53, raised 1.24, floating 1.53, chrome 1.48.

Fills as shapes (decorative, not counted): secondaryFill `#C6E5DE` on page 1.18, surface 1.34, raised 1.09, floating 1.34; thumb `#FFFFFF` on track (raised) 1.23; flowTrack `#BCC5D3` on page 1.54; panel.track `#44697B` on hero 2.04.

#### dark

Grounds: page `#0D121B`, surface `#1C222B`, raised `#282E38`, floating `#353B45`, chrome `#161B24`, hero `#183B4B`.

| Text ink | Hex | page | surface | raised | floating | chrome | own fill | hero |
|---|---|---|---|---|---|---|---|---|
| text (primary) | `#F1F5FF` | 17.19 | 14.66 | 12.51 | 10.33 | 15.82 | n/a | n/a |
| muted | `#AFBFD7` | 10.06 | 8.57 | 7.32 | 6.04 | 9.25 | n/a | n/a |
| accent (links, text buttons) | `#77DFCB` | 11.79 | 10.05 | 8.58 | 7.09 | 10.85 | n/a | n/a |
| danger | `#FF9FB0` | 9.68 | 8.25 | 7.05 | 5.82 | 8.91 | n/a | n/a |
| warning | `#F4CD81` | 12.41 | 10.58 | 9.03 | 7.46 | 11.42 | n/a | n/a |
| action (teal ink) | `#77DFCB` | 11.79 | 10.05 | 8.58 | 7.09 | 10.85 | 7.71 | n/a |
| info (blue ink) | `#A7C5FF` | 10.79 | 9.19 | 7.85 | 6.48 | 9.93 | 7.44 | n/a |
| suggested (purple ink) | `#D5B2FF` | 10.40 | 8.87 | 7.57 | 6.25 | 9.57 | 7.70 | n/a |
| caution (amber ink) | `#F4CD81` | 12.41 | 10.58 | 9.03 | 7.46 | 11.42 | 8.53 | n/a |
| danger (rose ink) | `#FFABBB` | 10.54 | 8.98 | 7.67 | 6.33 | 9.70 | 7.72 | n/a |
| success (green ink) | `#AFE0A5` | 12.53 | 10.68 | 9.12 | 7.53 | 11.53 | 8.32 | n/a |
| neutral (slate ink) | `#C6CFDC` | 11.93 | 10.17 | 8.69 | 7.17 | 10.98 | 8.69 | n/a |
| onHero | `#F1FCFF` | n/a | n/a | n/a | n/a | n/a | n/a | 11.39 |
| heroMuted | `#C4DFEA` | n/a | n/a | n/a | n/a | n/a | n/a | 8.54 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#092B29` | `#77DFCB` | 9.50 |
| onAccentFill on accentFill | `#04211E` | `#3CC4AE` | 7.81 |
| action (teal ink) on secondaryFill | `#77DFCB` | `#1E4648` | 6.52 |
| text (primary) on thumb | `#F1F5FF` | `#424853` | 8.43 |
| panel.onMark on panel.mark | `#092B29` | `#77DFCB` | 9.50 |

Control line `#808693` (rule 3:1): page 5.14, surface 4.38, raised 3.74, floating 3.09, chrome 4.73, teal fill 3.36, blue fill 3.54, purple fill 3.80, amber fill 3.53, rose fill 3.76, green fill 3.41, slate fill 3.74.

Hero numeral (rule 3:1): text (primary) on page 17.19, text (primary) on surface 14.66, text (primary) on raised 12.51, text (primary) on floating 10.33, text (primary) on chrome 15.82, onHero on hero 11.39.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 8.69; tube whole (green ink) on track (raised) 9.12; float (teal ink) on track (raised) 8.58; float (teal ink) on its ring (surface) 10.05; tube fill (slate ink) on flowTrack 5.85; tube whole (green ink) on flowTrack 6.14; float (teal ink) on flowTrack 5.78; float (teal ink) on its ring (page) 11.79; accentFill shape on page 8.66; accentFill shape on surface 7.39; accentFill shape on raised 6.31; accentFill shape on floating 5.21; accentFill shape on chrome 7.97; panel.mark on hero 7.48; panel.mark on panel.track 3.72.

Separator `#424853` (decorative, not counted): page 2.04, surface 1.74, raised 1.48, floating 1.23, chrome 1.88.

Fills as shapes (decorative, not counted): secondaryFill `#1E4648` on page 1.81, surface 1.54, raised 1.32, floating 1.09; thumb `#424853` on track (raised) 1.48; flowTrack `#424853` on page 2.04; panel.track `#44697B` on hero 2.01.

#### orDim

Grounds: page `#050607`, surface `#0E1012`, raised `#16191C`, floating `#16191C`, chrome `#0E1012`, hero `#16191C`.

| Text ink | Hex | page | surface | raised | floating | chrome | own fill | hero |
|---|---|---|---|---|---|---|---|---|
| text (primary) | `#CDBFA8` | 11.21 | 10.54 | 9.76 | 9.76 | 10.54 | n/a | n/a |
| muted | `#9A8F7E` | 6.38 | 6.00 | 5.55 | 5.55 | 6.00 | n/a | n/a |
| accent (links, text buttons) | `#5DB8A8` | 8.58 | 8.07 | 7.47 | 7.47 | 8.07 | n/a | n/a |
| danger | `#E58A97` | 8.12 | 7.64 | 7.07 | 7.07 | 7.64 | n/a | n/a |
| warning | `#D3A24E` | 8.74 | 8.21 | 7.60 | 7.60 | 8.21 | n/a | n/a |
| action (teal ink) | `#5DB8A8` | 8.58 | 8.07 | 7.47 | 7.47 | 8.07 | 7.47 | n/a |
| info (blue ink) | `#8FA9D6` | 8.51 | 8.00 | 7.41 | 7.41 | 8.00 | 7.41 | n/a |
| suggested (purple ink) | `#B79AD6` | 8.31 | 7.81 | 7.23 | 7.23 | 7.81 | 7.23 | n/a |
| caution (amber ink) | `#D3A24E` | 8.74 | 8.21 | 7.60 | 7.60 | 8.21 | 7.60 | n/a |
| danger (rose ink) | `#E58A97` | 8.12 | 7.64 | 7.07 | 7.07 | 7.64 | 7.07 | n/a |
| success (green ink) | `#8FBF86` | 9.62 | 9.05 | 8.37 | 8.37 | 9.05 | 8.37 | n/a |
| neutral (slate ink) | `#9A8F7E` | 6.38 | 6.00 | 5.55 | 5.55 | 6.00 | 5.55 | n/a |
| onHero | `#CDBFA8` | n/a | n/a | n/a | n/a | n/a | n/a | 9.76 |
| heroMuted | `#9A8F7E` | n/a | n/a | n/a | n/a | n/a | n/a | 5.55 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#04110F` | `#5DB8A8` | 8.14 |
| onAccentFill on accentFill | `#04110F` | `#5DB8A8` | 8.14 |
| action (teal ink) on secondaryFill | `#5DB8A8` | `#16191C` | 7.47 |
| text (primary) on thumb | `#CDBFA8` | `#3A3A36` | 6.32 |
| panel.onMark on panel.mark | `#04110F` | `#5DB8A8` | 8.14 |

Control line `#6F6454` (rule 3:1): page 3.50, surface 3.29, raised 3.05, floating 3.05, chrome 3.29, teal fill 3.05, blue fill 3.05, purple fill 3.05, amber fill 3.05, rose fill 3.05, green fill 3.05, slate fill 3.05.

Hero numeral (rule 3:1): text (primary) on page 11.21, text (primary) on surface 10.54, text (primary) on raised 9.76, text (primary) on floating 9.76, text (primary) on chrome 10.54, onHero on hero 9.76.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 5.55; tube whole (green ink) on track (raised) 8.37; float (teal ink) on track (raised) 7.47; float (teal ink) on its ring (surface) 8.07; tube fill (slate ink) on flowTrack 3.59; tube whole (green ink) on flowTrack 5.42; float (teal ink) on flowTrack 4.83; float (teal ink) on its ring (page) 8.58; accentFill shape on page 8.58; accentFill shape on surface 8.07; accentFill shape on raised 7.47; accentFill shape on floating 7.47; accentFill shape on chrome 8.07; panel.mark on hero 7.47; panel.mark on panel.track 4.83.

Separator `#3A3A36` (decorative, not counted): page 1.78, surface 1.67, raised 1.54, floating 1.54, chrome 1.67.

Fills as shapes (decorative, not counted): secondaryFill `#16191C` on page 1.15, surface 1.08, raised 1.00, floating 1.00; thumb `#3A3A36` on track (raised) 1.54; flowTrack `#3A3A36` on page 1.78; panel.track `#3A3A36` on hero 1.54.

#### increasedContrast(light)

Grounds: page `#EEF1F6`, surface `#FFFFFF`, raised `#E2E8F1`, floating `#FFFFFF`, chrome `#F9FBFF`, hero `#163A4A`.

| Text ink | Hex | page | surface | raised | floating | chrome | own fill | hero |
|---|---|---|---|---|---|---|---|---|
| text (primary) | `#18253E` | 13.51 | 15.29 | 12.42 | 15.29 | 14.76 | n/a | n/a |
| muted | `#18253E` | 13.51 | 15.29 | 12.42 | 15.29 | 14.76 | n/a | n/a |
| accent (links, text buttons) | `#005550` | 7.68 | 8.69 | 7.06 | 8.69 | 8.39 | n/a | n/a |
| danger | `#8E2136` | 7.66 | 8.67 | 7.04 | 8.67 | 8.37 | n/a | n/a |
| warning | `#6B4200` | 7.71 | 8.73 | 7.09 | 8.73 | 8.43 | n/a | n/a |
| action (teal ink) | `#005550` | 7.68 | 8.69 | 7.06 | 8.69 | 8.39 | 7.63 | n/a |
| info (blue ink) | `#214895` | 7.65 | 8.66 | 7.03 | 8.66 | 8.36 | 7.57 | n/a |
| suggested (purple ink) | `#623788` | 7.66 | 8.67 | 7.04 | 8.67 | 8.37 | 7.41 | n/a |
| caution (amber ink) | `#6B4200` | 7.71 | 8.73 | 7.09 | 8.73 | 8.43 | 7.95 | n/a |
| danger (rose ink) | `#8E2136` | 7.66 | 8.67 | 7.04 | 8.67 | 8.37 | 7.57 | n/a |
| success (green ink) | `#27542C` | 7.76 | 8.78 | 7.13 | 8.78 | 8.48 | 7.83 | n/a |
| neutral (slate ink) | `#404B5D` | 7.79 | 8.81 | 7.15 | 8.81 | 8.51 | 7.65 | n/a |
| onHero | `#F1FCFF` | n/a | n/a | n/a | n/a | n/a | n/a | 11.57 |
| heroMuted | `#C4DFEA` | n/a | n/a | n/a | n/a | n/a | n/a | 8.68 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#FFFFFF` | `#005550` | 8.69 |
| onAccentFill on accentFill | `#FFFFFF` | `#005550` | 8.69 |
| action (teal ink) on secondaryFill | `#005550` | `#E2F4F0` | 7.63 |
| text (primary) on thumb | `#18253E` | `#FFFFFF` | 15.29 |
| panel.onMark on panel.mark | `#092B29` | `#77DFCB` | 9.50 |

Control line `#526078` (rule 3:1): page 5.62, surface 6.36, raised 5.16, floating 6.36, chrome 6.14, teal fill 5.58, blue fill 5.56, purple fill 5.43, amber fill 5.78, rose fill 5.55, green fill 5.67, slate fill 5.52.

Hero numeral (rule 3:1): text (primary) on page 13.51, text (primary) on surface 15.29, text (primary) on raised 12.42, text (primary) on floating 15.29, text (primary) on chrome 14.76, onHero on hero 11.57.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 7.15; tube whole (green ink) on track (raised) 7.13; float (teal ink) on track (raised) 7.06; float (teal ink) on its ring (surface) 8.69; tube fill (slate ink) on flowTrack 5.06; tube whole (green ink) on flowTrack 5.05; float (teal ink) on flowTrack 5.00; float (teal ink) on its ring (page) 7.68; accentFill shape on page 7.68; accentFill shape on surface 8.69; accentFill shape on raised 7.06; accentFill shape on floating 8.69; accentFill shape on chrome 8.39; panel.mark on hero 7.60; panel.mark on panel.track 3.72.

Separator `#526078` (decorative, not counted): page 5.62, surface 6.36, raised 5.16, floating 6.36, chrome 6.14.

Fills as shapes (decorative, not counted): secondaryFill `#E2F4F0` on page 1.01, surface 1.14, raised 1.08, floating 1.14; thumb `#FFFFFF` on track (raised) 1.23; flowTrack `#BCC5D3` on page 1.54; panel.track `#44697B` on hero 2.04.

#### increasedContrast(dark)

Grounds: page `#0D121B`, surface `#1C222B`, raised `#282E38`, floating `#353B45`, chrome `#161B24`, hero `#183B4B`.

| Text ink | Hex | page | surface | raised | floating | chrome | own fill | hero |
|---|---|---|---|---|---|---|---|---|
| text (primary) | `#F1F5FF` | 17.19 | 14.66 | 12.51 | 10.33 | 15.82 | n/a | n/a |
| muted | `#F1F5FF` | 17.19 | 14.66 | 12.51 | 10.33 | 15.82 | n/a | n/a |
| accent (links, text buttons) | `#77DFCB` | 11.79 | 10.05 | 8.58 | 7.09 | 10.85 | n/a | n/a |
| danger | `#FFBAC6` | 11.69 | 9.97 | 8.51 | 7.03 | 10.76 | n/a | n/a |
| warning | `#F4CD81` | 12.41 | 10.58 | 9.03 | 7.46 | 11.42 | n/a | n/a |
| action (teal ink) | `#77DFCB` | 11.79 | 10.05 | 8.58 | 7.09 | 10.85 | 7.71 | n/a |
| info (blue ink) | `#B3CDFF` | 11.70 | 9.97 | 8.51 | 7.03 | 10.76 | 8.07 | n/a |
| suggested (purple ink) | `#DDC0FF` | 11.66 | 9.94 | 8.49 | 7.01 | 10.74 | 8.64 | n/a |
| caution (amber ink) | `#F4CD81` | 12.41 | 10.58 | 9.03 | 7.46 | 11.42 | 8.53 | n/a |
| danger (rose ink) | `#FFBAC7` | 11.70 | 9.98 | 8.52 | 7.03 | 10.77 | 8.57 | n/a |
| success (green ink) | `#AFE0A5` | 12.53 | 10.68 | 9.12 | 7.53 | 11.53 | 8.32 | n/a |
| neutral (slate ink) | `#C6CFDC` | 11.93 | 10.17 | 8.69 | 7.17 | 10.98 | 8.69 | n/a |
| onHero | `#F1FCFF` | n/a | n/a | n/a | n/a | n/a | n/a | 11.39 |
| heroMuted | `#C4DFEA` | n/a | n/a | n/a | n/a | n/a | n/a | 8.54 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#092B29` | `#77DFCB` | 9.50 |
| onAccentFill on accentFill | `#04211E` | `#3CC4AE` | 7.81 |
| action (teal ink) on secondaryFill | `#77DFCB` | `#193A3C` | 7.71 |
| text (primary) on thumb | `#F1F5FF` | `#424853` | 8.43 |
| panel.onMark on panel.mark | `#092B29` | `#77DFCB` | 9.50 |

Control line `#AFBFD7` (rule 3:1): page 10.06, surface 8.57, raised 7.32, floating 6.04, chrome 9.25, teal fill 6.58, blue fill 6.94, purple fill 7.45, amber fill 6.91, rose fill 7.36, green fill 6.67, slate fill 7.32.

Hero numeral (rule 3:1): text (primary) on page 17.19, text (primary) on surface 14.66, text (primary) on raised 12.51, text (primary) on floating 10.33, text (primary) on chrome 15.82, onHero on hero 11.39.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 8.69; tube whole (green ink) on track (raised) 9.12; float (teal ink) on track (raised) 8.58; float (teal ink) on its ring (surface) 10.05; tube fill (slate ink) on flowTrack 5.85; tube whole (green ink) on flowTrack 6.14; float (teal ink) on flowTrack 5.78; float (teal ink) on its ring (page) 11.79; accentFill shape on page 8.66; accentFill shape on surface 7.39; accentFill shape on raised 6.31; accentFill shape on floating 5.21; accentFill shape on chrome 7.97; panel.mark on hero 7.48; panel.mark on panel.track 3.72.

Separator `#AFBFD7` (decorative, not counted): page 10.06, surface 8.57, raised 7.32, floating 6.04, chrome 9.25.

Fills as shapes (decorative, not counted): secondaryFill `#193A3C` on page 1.53, surface 1.30, raised 1.11, floating 1.09; thumb `#424853` on track (raised) 1.48; flowTrack `#424853` on page 2.04; panel.track `#44697B` on hero 2.01.

#### increasedContrast(orDim)

Grounds: page `#050607`, surface `#0E1012`, raised `#16191C`, floating `#16191C`, chrome `#0E1012`, hero `#16191C`.

| Text ink | Hex | page | surface | raised | floating | chrome | own fill | hero |
|---|---|---|---|---|---|---|---|---|
| text (primary) | `#CDBFA8` | 11.21 | 10.54 | 9.76 | 9.76 | 10.54 | n/a | n/a |
| muted | `#CDBFA8` | 11.21 | 10.54 | 9.76 | 9.76 | 10.54 | n/a | n/a |
| accent (links, text buttons) | `#5DB8A8` | 8.58 | 8.07 | 7.47 | 7.47 | 8.07 | n/a | n/a |
| danger | `#E58A97` | 8.12 | 7.64 | 7.07 | 7.07 | 7.64 | n/a | n/a |
| warning | `#D3A24E` | 8.74 | 8.21 | 7.60 | 7.60 | 8.21 | n/a | n/a |
| action (teal ink) | `#5DB8A8` | 8.58 | 8.07 | 7.47 | 7.47 | 8.07 | 7.47 | n/a |
| info (blue ink) | `#8FA9D6` | 8.51 | 8.00 | 7.41 | 7.41 | 8.00 | 7.41 | n/a |
| suggested (purple ink) | `#B79AD6` | 8.31 | 7.81 | 7.23 | 7.23 | 7.81 | 7.23 | n/a |
| caution (amber ink) | `#D3A24E` | 8.74 | 8.21 | 7.60 | 7.60 | 8.21 | 7.60 | n/a |
| danger (rose ink) | `#E58A97` | 8.12 | 7.64 | 7.07 | 7.07 | 7.64 | 7.07 | n/a |
| success (green ink) | `#8FBF86` | 9.62 | 9.05 | 8.37 | 8.37 | 9.05 | 8.37 | n/a |
| neutral (slate ink) | `#ACA395` | 8.14 | 7.65 | 7.08 | 7.08 | 7.65 | 7.08 | n/a |
| onHero | `#CDBFA8` | n/a | n/a | n/a | n/a | n/a | n/a | 9.76 |
| heroMuted | `#ACA395` | n/a | n/a | n/a | n/a | n/a | n/a | 7.08 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#04110F` | `#5DB8A8` | 8.14 |
| onAccentFill on accentFill | `#04110F` | `#5DB8A8` | 8.14 |
| action (teal ink) on secondaryFill | `#5DB8A8` | `#16191C` | 7.47 |
| text (primary) on thumb | `#CDBFA8` | `#333330` | 7.01 |
| panel.onMark on panel.mark | `#04110F` | `#5DB8A8` | 8.14 |

Control line `#9A8F7E` (rule 3:1): page 6.38, surface 6.00, raised 5.55, floating 5.55, chrome 6.00, teal fill 5.55, blue fill 5.55, purple fill 5.55, amber fill 5.55, rose fill 5.55, green fill 5.55, slate fill 5.55.

Hero numeral (rule 3:1): text (primary) on page 11.21, text (primary) on surface 10.54, text (primary) on raised 9.76, text (primary) on floating 9.76, text (primary) on chrome 10.54, onHero on hero 9.76.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 7.08; tube whole (green ink) on track (raised) 8.37; float (teal ink) on track (raised) 7.47; float (teal ink) on its ring (surface) 8.07; tube fill (slate ink) on flowTrack 4.58; tube whole (green ink) on flowTrack 5.42; float (teal ink) on flowTrack 4.83; float (teal ink) on its ring (page) 8.58; accentFill shape on page 8.58; accentFill shape on surface 8.07; accentFill shape on raised 7.47; accentFill shape on floating 7.47; accentFill shape on chrome 8.07; panel.mark on hero 7.47; panel.mark on panel.track 4.83.

Separator `#9A8F7E` (decorative, not counted): page 6.38, surface 6.00, raised 5.55, floating 5.55, chrome 6.00.

Fills as shapes (decorative, not counted): secondaryFill `#16191C` on page 1.15, surface 1.08, raised 1.00, floating 1.00; thumb `#333330` on track (raised) 1.39; flowTrack `#3A3A36` on page 1.78; panel.track `#3A3A36` on hero 1.54.

### 1.4 Failures

Pairs measured and counted: 642. Failures: **0**.

None. The lowest text pair is a secondary button's label on light `secondaryFill`, 4.64:1; the lowest pair held to 3:1
is OR-dim's `controlLine` on `raised`, 3.05:1.

### The 7:1 rule of the increased-contrast scheme

`tests/surface-model.test.ts` ("S-829 (1)" and "S-829 (2)") holds every increased-contrast ink to 7:1 on page, surface,
raised, floating, chrome and the tone fills, and `onHero` and `heroMuted` on `hero`. `tests/controls-c22.test.ts` holds
the chosen segment's word on `thumb`, and `tests/signatures-c27.test.ts` the instrument panel's words and its button's
label. Text pairs under 7:1 in the three increased-contrast tables above: 0. The lowest is text on the OR-dim `thumb`,
7.01:1.

Values that `increasedContrast()` moves until they reach 7:1 (it computes them from the grounds). The other colors
it changes take another token's value: `line`, `separator` and `controlLine` the standard `muted`, `muted` the `text`,
`secondaryFill` the teal fill, and light `accentFill` the moved `accent`.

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


### 1.5 Notes that are not failures

Tone fills against the new grounds (a chip or notice fill with no border; under about 1.1:1 the shape is hard to
see on that ground):

| Scheme | Tone | Fill | on page | on surface | on raised | on floating |
|---|---|---|---|---|---|---|
| light | teal | `#E2F4F0` | 1.01 | 1.14 | 1.08 | 1.14 |
| light | blue | `#E9F0FF` | 1.01 | 1.14 | 1.08 | 1.14 |
| light | purple | `#F2EAFC` | 1.03 | 1.17 | 1.05 | 1.17 |
| light | amber | `#FFF3DC` | 1.03 | 1.10 | 1.12 | 1.10 |
| light | rose | `#FDEBF0` | 1.01 | 1.15 | 1.07 | 1.15 |
| light | green | `#EAF5E8` | 1.01 | 1.12 | 1.10 | 1.12 |
| light | slate | `#ECEFF4` | 1.02 | 1.15 | 1.07 | 1.15 |
| dark | teal | `#193A3C` | 1.53 | 1.30 | 1.11 | 1.09 |
| dark | blue | `#1D3155` | 1.45 | 1.24 | 1.06 | 1.15 |
| dark | purple | `#332648` | 1.35 | 1.15 | 1.02 | 1.23 |
| dark | amber | `#3B3020` | 1.46 | 1.24 | 1.06 | 1.14 |
| dark | rose | `#402532` | 1.37 | 1.16 | 1.01 | 1.22 |
| dark | green | `#243925` | 1.51 | 1.28 | 1.10 | 1.10 |
| dark | slate | `#252E3D` | 1.37 | 1.17 | 1.00 | 1.21 |

The token `line` against the grounds (Field, Check and Chip drew it until unit C2.2; they draw `controlLine` now):

| Scheme | line | page | surface | raised | floating | chrome |
|---|---|---|---|---|---|---|
| light | `#C8D1DF` | 1.36 | 1.54 | 1.25 | 1.54 | 1.49 |
| dark | `#4F5661` | 2.53 | 2.16 | 1.84 | 1.52 | 2.33 |
| orDim | `#3A3A36` | 1.78 | 1.67 | 1.54 | 1.54 | 1.67 |

Dark `hero` `#183B4B` (OKLCH 0.334 0.049 230) was left as it is; the plan does not name it. Dark `chrome` `#161B24`
(OKLCH 0.221 0.019 262) is on the ramp's hue and chroma. Hero against the new dark grounds: page 1.58, surface 1.34,
raised 1.15, floating 1.05.

### 1.6 Questions for the lead (each with the default used here)

Asked in C0b. C1.2 answered 1 to 3, 5, 6 and 9 (table under "Settled by C1.2" above); 7: `line` is
still under 3:1, and Field, Check and Chip draw `controlLine` since unit C2.2; 8: `separator` stayed its own token.

1. Light `floating`: the plan gives the dark value only. Used `#FFFFFF` (the surface color; a light sheet is lifted by its shadow). Default: keep.
2. Tokens in the other schemes are derived, not planned: OR-dim `floating` = its `raised` `#16191C`, `separator` = its `line` `#3A3A36`, `controlLine` `#6F6454` (the lowest L at its muted ink's hue and chroma that gives 3:1 on every OR-dim ground, lowest 3.05); increased contrast takes its `line` (the standard muted ink) for both, which is what 3.2 means by "the 1-pt line returns". Default: as listed.
3. `increasedContrast()` does not know `floating`. As coded, 4 dark inks are 6.46 to 6.52:1 on dark floating `#353B45`: above 4.5:1, under the 7:1 the repository's own tests ask of that scheme on the grounds they list. Proposed: add `p.floating` to the function's grounds; four dark inks change (1.4 has the new hexes, and the ones before are in the 1.4 of this file at commit b5299271). The two existing test files keep passing either way; a new assertion for floating would be a new pin.
4. Light increased-contrast inks all get slightly darker because `raised` is darker (ten values; 1.4 has the new hexes, and the ones before are in the 1.4 of this file at commit b5299271). They are computed, not stored, so this needs no edit, but any screenshot baseline of that scheme moves.
5. Dark `hero` `#183B4B` and `chrome` `#152034` are off the new ramp (chroma 0.049 and 0.042 against 0.02) and the plan does not name them. Hero is 1.15:1 against dark raised and 1.05:1 against floating, so a borderless panel is only distinct on the page (1.58:1) and the surface (1.34:1). Default: left unchanged.
6. Tone fills were not re-tuned. With no hairline, dark rose, purple and slate fills are 1.00 to 1.02:1 on dark raised, and every light fill is 1.01 to 1.03:1 on the light page (table in 1.5). Default: no change here; a filled chip keeps its tone `line` or sits on `surface` only.
7. Today's `line` is under 3:1 as a control outline in every scheme (light 1.25 to 1.54, dark 1.52 to 2.53, OR-dim 1.54 to 1.78; dark was 1.49 to 2.48 in C0b, when `line` was `#435570`). It was under 3:1 before this work too, so it is not a regression; Field, Check and Chip reach 3:1 because they draw `controlLine` since unit C2.2.
8. Separator lightness (light L 0.86, dark L 0.40) is this unit's choice at the ramp's hue and chroma; the plan fixes no value. Light `#CAD1DF` is one step from today's `line` `#C8D1DF`; reusing `line` there would save a token.
9. In increased-contrast OR-dim, `heroMuted` `#9A8F7E` on `hero` is 5.55:1: above 4.5:1, under 7:1. `increasedContrast()` does not raise `heroMuted` or `onHero`; this is today's behavior and no test covers it. Default: left; worth a ledger row.
10. 8-bit rounding: the ramp's hexes read back as L 0.182, 0.250, 0.300, 0.351 and hue 258 to 262. No nearer hex exists; the table gives the hexes as the values of record.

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
| 700 written (8 sites in 6 files) | `constants/theme.ts` 2 (`screenTitle`, `numeralHero`); `features/DoseLine.tsx` 1; `features/ToolPanel.tsx` 1; `components/ui/Result.tsx` 1; `components/ui/AdaptiveSlider.tsx` 1; `app/(tabs)/or/crisis/[protocolId].tsx` 2 (step headers) | test "700 is written only at the listed sites" |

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

## 7. Not built or not verified

- **Nothing here has been checked on a phone.** The evidence is unit tests, the web gate and, for the bars of C2 and the
  swipe, menu and sheets of C3, simulator runs on iPhone SE and iPhone 17 Pro (iOS 26.2). The iOS 18 steps have not run
  (S-840). The rounded numerals and the Large Content Viewer are switched on for iOS only (`Platform.OS === "ios"`), so
  the web gate does not draw them at all.
- **`dynamicTypeRamp` is set on no role** (`constants/theme.ts`, comment on `roleCaps`; no file in `app`,
  `components`, `features` writes the prop). Reason given there: a Text with a ramp is scaled by UIFontMetrics
  (body reaches 53/17 = 3.118x at the largest size), a Text without one by React Native's table (3.571x), so a role
  with a ramp would draw smaller than plain text beside it, and the gate's emulation would be wrong for footnote,
  subheadline and caption. It can be set only for every text at once, with the emulation taught the UIKit curves.
- **Concentric nested radius at three sites** (Accordion header, `EntryRow`, RowGroup). Other fills inside a container
  keep their own radius.
- **`groupLabel` has no Dynamic Type cap**: the specification (04 §2.4) gives none.
- **Section is in two sheets and on no page but `/catalogue`** (section 5). The 8 / 12 / 24 tiers are not yet the rhythm
  of the screens.
- **Crisis pages are outside C1**: their two raw sizes, their 700 step headers and bold, and their dose break
  points are as before; they move in C9.
- **OR-dim's warm text in a real operating room** is untested (Y-14, `constants/theme.ts`).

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
