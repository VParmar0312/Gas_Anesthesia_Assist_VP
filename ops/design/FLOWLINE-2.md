# Flowline 2

The design layer the craft program adds to Flowline (`ops/prompts/CRAFT-PROGRAM.md` §3, D-123, D-127, D-135).
`ops/v3/fable/04-DESIGN-SYSTEM.md` stays the specification. The lead writes this file from the tables the craft
units return; builders do not edit it. **State on 24 Dec 2026 (craft session C0b):** only section 1, the colour
tokens, is written. Nothing in it is in `expo/constants/theme.ts` yet: unit C1.1 applies the values, and the owner
judges them in Build A (D-135). Sections for shape, rhythm, type, chrome and motion follow from C1 to C3.

## 1. Colour tokens and the contrast suite (ledger T-C0b.hex)

**Result.** The dark elevation ramp of §3.2 (page L 0.18, surface 0.25, raised 0.30, floating 0.35, hue 262,
chroma 0.02) is `#0D121B`, `#1C222B`, `#282E38`, `#353B45`. The two light changes (`#F3F5FA` to `#EEF1F6`,
`#EAF0F8` to `#E2E8F1`) keep every text ink at 5.04:1 or better. New tokens: `floating`, `separator`,
`controlLine` (3.09:1 at its lowest, on light raised and on dark floating) and `accentFill` with `onAccentFill`
(dark `#3CC4AE` with `#04211E`, 7.81:1). **Suite: 588 counted pairs over six palettes (light, dark, OR-dim, and
increased contrast of each), 0 under 4.5:1 for text and 0 under 3:1 for control lines, hero numerals and marks.**
Glove mode is a size setting, not a colour scheme, so the four schemes are light, dark, OR-dim and increased
contrast.

**How it was made and checked.** `ops/design/tools/flowline2-palette.mjs` (Node, standard library; run from the
repository root; it reads `expo/constants/theme.ts`, never writes it, and exits 2 (after printing FAIL and still writing its table) if the theme no longer holds the
"from" values, which is the case once C1.1 has applied the table). A second agent wrote its own conversion and
recomputed every token and the pairs near a threshold: no hex differed by more than 1 in a channel and no ratio by
more than 0.02. Its two points are about coverage, not values:
- The suite does not list primary and muted text **on tone fills** (panel headers, notices, the selected subtle
  button, the neutral chip). Tone fills do not change here. Recomputed: the lowest is muted `#526078` on the light
  purple fill, 5.43:1; dark 6.58:1; OR-dim 5.55:1. C1.1 adds these pairs to the theme's contrast test.
- 588 is the number of cells; 376 are distinct ink, ground and rule combinations (some inks and grounds are equal
  within a scheme).

**Not decided here** (each keeps the default named in 1.6 until a unit or the owner changes it): the light value of
`floating`; the derived OR-dim and increased-contrast tokens; whether `increasedContrast()` should count
`floating` as a ground (four dark inks would change); dark `hero` and `chrome`, which are off the new ramp; tone
fills without a hairline on the new grounds; whether `separator` reuses today's `line`.

### 1.1 Token table

"Lowest text ratio" is the lowest ratio of any body text ink of that scheme (text, muted, accent, danger, warning
and the seven tone inks) on that ground; the rule is 4.5:1.

| Token | Light hex | Dark hex | OKLCH (L C h) | Where used | Ratio against its ground | Pass or fail |
|---|---|---|---|---|---|---|
| `bg` (page) | `#EEF1F6` | `#0D121B` | light 0.957 0.007 261; dark 0.182 0.020 262 | The screen behind every container | Lowest text ratio: light 5.49, dark 9.68 | pass |
| `surface` | `#FFFFFF` | `#1C222B` | light 1.000 0.000 -; dark 0.250 0.019 258 | Card, CaseCard, Tile, grouped rows (a fill, no border) | Lowest text ratio: light 6.21, dark 8.25 | pass |
| `raised` | `#E2E8F1` | `#282E38` | light 0.929 0.014 258; dark 0.300 0.020 261 | Nested fill inside a surface, the flow tube's track, note notices | Lowest text ratio: light 5.04, dark 7.05 | pass |
| `floating` (new) | `#FFFFFF` | `#353B45` | light 1.000 0.000 -; dark 0.351 0.019 261 | Sheets, menus, toasts, the docked bar: the top layer | Lowest text ratio: light 6.21, dark 5.82 | pass |
| `separator` (new) | `#CAD1DF` | `#424853` | light 0.860 0.021 264; dark 0.400 0.020 263 | Hairline between rows inside one filled surface | Decorative, no minimum. Light 1.24 to 1.53; dark 1.23 to 2.04 | n/a (decorative) |
| `controlLine` (new) | `#7D8390` | `#808693` | light 0.609 0.021 266; dark 0.619 0.021 266 | Outline of a control: field, unchecked box, unselected chip, segmented track | Lowest on any surface or tone fill: light 3.09, dark 3.09 (rule 3:1, WCAG 1.4.11) | pass |
| `accentFill` (new) | `#006D66` (= `accent`) | `#3CC4AE` | light 0.482 0.084 187; dark 0.743 0.119 180 | Fill of the filled primary button and a checked control | As a shape on the surfaces: light 5.04 lowest, dark 5.21 lowest (rule 3:1) | pass |
| `onAccentFill` (new) | `#FFFFFF` (= `onAccent`) | `#04211E` | light 1.000 0.000 -; dark 0.225 0.035 185 | Label on `accentFill` | On accentFill: light 6.21, dark 7.81 (rule 4.5:1) | pass |

Dark ramp, from the plan's lightness values at hue 262 and chroma 0.02 (all four in the sRGB gamut):

| Layer | OKLCH | Hex | Today in theme.ts | Step up from the layer below |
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
darkened-room scheme) and `increasedContrast(p)` (computed from each of the other three; the function is ported
line for line). Glove mode is not a colour scheme: it is a size setting (`metrics.gloveTarget`, 64 pt), so it has
no palette to measure. Light and dark carry the proposed values above; OR-dim is as it is today.

Counted: text inks on page, surface, raised, floating and chrome, and each tone ink on its own fill (4.5:1);
`onHero` and `heroMuted` on `hero` (4.5:1); the label on each filled accent (4.5:1); `controlLine` on every surface
and tone fill (3:1); a hero numeral in `text` and in `onHero` (3:1); the flow tube's marks and the filled accent as
a shape (3:1). Not counted: body inks on `hero` and `onHero` on the body surfaces (the theme never puts them
there: 3.1 gives the panel `onHero` text only), shown as n/a; the separator and the steps between surfaces
(decorative).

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

Control line `#7D8390` (rule 3:1): page 3.36, surface 3.80, raised 3.09, floating 3.80, chrome 3.67, teal fill 3.34, blue fill 3.33, purple fill 3.25, amber fill 3.46, rose fill 3.32, green fill 3.39, slate fill 3.30.

Hero numeral (rule 3:1): text (primary) on page 13.51, text (primary) on surface 15.29, text (primary) on raised 12.42, text (primary) on floating 15.29, text (primary) on chrome 14.76, onHero on hero 11.57.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 6.42; tube whole (green ink) on track (raised) 5.10; float (teal ink) on track (raised) 5.04; float (teal ink) on its ring (surface) 6.21; accentFill shape on page 5.49; accentFill shape on surface 6.21; accentFill shape on raised 5.04; accentFill shape on floating 6.21; accentFill shape on chrome 6.00.

Separator `#CAD1DF` (decorative, not counted): page 1.35, surface 1.53, raised 1.24, floating 1.53, chrome 1.48.

#### dark

Grounds: page `#0D121B`, surface `#1C222B`, raised `#282E38`, floating `#353B45`, chrome `#152034`, hero `#183B4B`.

| Text ink | Hex | page | surface | raised | floating | chrome | own fill | hero |
|---|---|---|---|---|---|---|---|---|
| text (primary) | `#F1F5FF` | 17.19 | 14.66 | 12.51 | 10.33 | 14.94 | n/a | n/a |
| muted | `#AFBFD7` | 10.06 | 8.57 | 7.32 | 6.04 | 8.74 | n/a | n/a |
| accent (links, text buttons) | `#77DFCB` | 11.79 | 10.05 | 8.58 | 7.09 | 10.25 | n/a | n/a |
| danger | `#FF9FB0` | 9.68 | 8.25 | 7.05 | 5.82 | 8.41 | n/a | n/a |
| warning | `#F4CD81` | 12.41 | 10.58 | 9.03 | 7.46 | 10.79 | n/a | n/a |
| action (teal ink) | `#77DFCB` | 11.79 | 10.05 | 8.58 | 7.09 | 10.25 | 7.71 | n/a |
| info (blue ink) | `#A7C5FF` | 10.79 | 9.19 | 7.85 | 6.48 | 9.37 | 7.44 | n/a |
| suggested (purple ink) | `#D5B2FF` | 10.40 | 8.87 | 7.57 | 6.25 | 9.04 | 7.70 | n/a |
| caution (amber ink) | `#F4CD81` | 12.41 | 10.58 | 9.03 | 7.46 | 10.79 | 8.53 | n/a |
| danger (rose ink) | `#FFABBB` | 10.54 | 8.98 | 7.67 | 6.33 | 9.16 | 7.72 | n/a |
| success (green ink) | `#AFE0A5` | 12.53 | 10.68 | 9.12 | 7.53 | 10.89 | 8.32 | n/a |
| neutral (slate ink) | `#C6CFDC` | 11.93 | 10.17 | 8.69 | 7.17 | 10.37 | 8.69 | n/a |
| onHero | `#F1FCFF` | n/a | n/a | n/a | n/a | n/a | n/a | 11.39 |
| heroMuted | `#C4DFEA` | n/a | n/a | n/a | n/a | n/a | n/a | 8.54 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#092B29` | `#77DFCB` | 9.50 |
| onAccentFill on accentFill | `#04211E` | `#3CC4AE` | 7.81 |

Control line `#808693` (rule 3:1): page 5.14, surface 4.38, raised 3.74, floating 3.09, chrome 4.46, teal fill 3.36, blue fill 3.54, purple fill 3.80, amber fill 3.53, rose fill 3.76, green fill 3.41, slate fill 3.74.

Hero numeral (rule 3:1): text (primary) on page 17.19, text (primary) on surface 14.66, text (primary) on raised 12.51, text (primary) on floating 10.33, text (primary) on chrome 14.94, onHero on hero 11.39.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 8.69; tube whole (green ink) on track (raised) 9.12; float (teal ink) on track (raised) 8.58; float (teal ink) on its ring (surface) 10.05; accentFill shape on page 8.66; accentFill shape on surface 7.39; accentFill shape on raised 6.31; accentFill shape on floating 5.21; accentFill shape on chrome 7.53.

Separator `#424853` (decorative, not counted): page 2.04, surface 1.74, raised 1.48, floating 1.23, chrome 1.77.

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

Control line `#6F6454` (rule 3:1): page 3.50, surface 3.29, raised 3.05, floating 3.05, chrome 3.29, teal fill 3.05, blue fill 3.05, purple fill 3.05, amber fill 3.05, rose fill 3.05, green fill 3.05, slate fill 3.05.

Hero numeral (rule 3:1): text (primary) on page 11.21, text (primary) on surface 10.54, text (primary) on raised 9.76, text (primary) on floating 9.76, text (primary) on chrome 10.54, onHero on hero 9.76.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 5.55; tube whole (green ink) on track (raised) 8.37; float (teal ink) on track (raised) 7.47; float (teal ink) on its ring (surface) 8.07; accentFill shape on page 8.58; accentFill shape on surface 8.07; accentFill shape on raised 7.47; accentFill shape on floating 7.47; accentFill shape on chrome 8.07.

Separator `#3A3A36` (decorative, not counted): page 1.78, surface 1.67, raised 1.54, floating 1.54, chrome 1.67.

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

Control line `#526078` (rule 3:1): page 5.62, surface 6.36, raised 5.16, floating 6.36, chrome 6.14, teal fill 5.58, blue fill 5.56, purple fill 5.43, amber fill 5.78, rose fill 5.55, green fill 5.67, slate fill 5.52.

Hero numeral (rule 3:1): text (primary) on page 13.51, text (primary) on surface 15.29, text (primary) on raised 12.42, text (primary) on floating 15.29, text (primary) on chrome 14.76, onHero on hero 11.57.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 7.15; tube whole (green ink) on track (raised) 7.13; float (teal ink) on track (raised) 7.06; float (teal ink) on its ring (surface) 8.69; accentFill shape on page 7.68; accentFill shape on surface 8.69; accentFill shape on raised 7.06; accentFill shape on floating 8.69; accentFill shape on chrome 8.39.

Separator `#526078` (decorative, not counted): page 5.62, surface 6.36, raised 5.16, floating 6.36, chrome 6.14.

#### increasedContrast(dark)

Grounds: page `#0D121B`, surface `#1C222B`, raised `#282E38`, floating `#353B45`, chrome `#152034`, hero `#183B4B`.

| Text ink | Hex | page | surface | raised | floating | chrome | own fill | hero |
|---|---|---|---|---|---|---|---|---|
| text (primary) | `#F1F5FF` | 17.19 | 14.66 | 12.51 | 10.33 | 14.94 | n/a | n/a |
| muted | `#F1F5FF` | 17.19 | 14.66 | 12.51 | 10.33 | 14.94 | n/a | n/a |
| accent (links, text buttons) | `#77DFCB` | 11.79 | 10.05 | 8.58 | 7.09 | 10.25 | n/a | n/a |
| danger | `#FFAEBD` | 10.76 | 9.17 | 7.83 | 6.46 | 9.35 | n/a | n/a |
| warning | `#F4CD81` | 12.41 | 10.58 | 9.03 | 7.46 | 10.79 | n/a | n/a |
| action (teal ink) | `#77DFCB` | 11.79 | 10.05 | 8.58 | 7.09 | 10.25 | 7.71 | n/a |
| info (blue ink) | `#A7C5FF` | 10.79 | 9.19 | 7.85 | 6.48 | 9.37 | 7.44 | n/a |
| suggested (purple ink) | `#D8B7FF` | 10.84 | 9.24 | 7.89 | 6.52 | 9.42 | 8.03 | n/a |
| caution (amber ink) | `#F4CD81` | 12.41 | 10.58 | 9.03 | 7.46 | 10.79 | 8.53 | n/a |
| danger (rose ink) | `#FFAEBE` | 10.76 | 9.18 | 7.83 | 6.47 | 9.35 | 7.88 | n/a |
| success (green ink) | `#AFE0A5` | 12.53 | 10.68 | 9.12 | 7.53 | 10.89 | 8.32 | n/a |
| neutral (slate ink) | `#C6CFDC` | 11.93 | 10.17 | 8.69 | 7.17 | 10.37 | 8.69 | n/a |
| onHero | `#F1FCFF` | n/a | n/a | n/a | n/a | n/a | n/a | 11.39 |
| heroMuted | `#C4DFEA` | n/a | n/a | n/a | n/a | n/a | n/a | 8.54 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#092B29` | `#77DFCB` | 9.50 |
| onAccentFill on accentFill | `#04211E` | `#3CC4AE` | 7.81 |

Control line `#AFBFD7` (rule 3:1): page 10.06, surface 8.57, raised 7.32, floating 6.04, chrome 8.74, teal fill 6.58, blue fill 6.94, purple fill 7.45, amber fill 6.91, rose fill 7.36, green fill 6.67, slate fill 7.32.

Hero numeral (rule 3:1): text (primary) on page 17.19, text (primary) on surface 14.66, text (primary) on raised 12.51, text (primary) on floating 10.33, text (primary) on chrome 14.94, onHero on hero 11.39.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 8.69; tube whole (green ink) on track (raised) 9.12; float (teal ink) on track (raised) 8.58; float (teal ink) on its ring (surface) 10.05; accentFill shape on page 8.66; accentFill shape on surface 7.39; accentFill shape on raised 6.31; accentFill shape on floating 5.21; accentFill shape on chrome 7.53.

Separator `#AFBFD7` (decorative, not counted): page 10.06, surface 8.57, raised 7.32, floating 6.04, chrome 8.74.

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
| heroMuted | `#9A8F7E` | n/a | n/a | n/a | n/a | n/a | n/a | 5.55 |

| Pair | Ink | Ground | Ratio (rule 4.5) |
|---|---|---|---|
| onAccent on accent | `#04110F` | `#5DB8A8` | 8.14 |
| onAccentFill on accentFill | `#04110F` | `#5DB8A8` | 8.14 |

Control line `#9A8F7E` (rule 3:1): page 6.38, surface 6.00, raised 5.55, floating 5.55, chrome 6.00, teal fill 5.55, blue fill 5.55, purple fill 5.55, amber fill 5.55, rose fill 5.55, green fill 5.55, slate fill 5.55.

Hero numeral (rule 3:1): text (primary) on page 11.21, text (primary) on surface 10.54, text (primary) on raised 9.76, text (primary) on floating 9.76, text (primary) on chrome 10.54, onHero on hero 9.76.

Marks (rule 3:1): tube fill (slate ink) on track (raised) 7.08; tube whole (green ink) on track (raised) 8.37; float (teal ink) on track (raised) 7.47; float (teal ink) on its ring (surface) 8.07; accentFill shape on page 8.58; accentFill shape on surface 8.07; accentFill shape on raised 7.47; accentFill shape on floating 7.47; accentFill shape on chrome 8.07.

Separator `#9A8F7E` (decorative, not counted): page 6.38, surface 6.00, raised 5.55, floating 5.55, chrome 6.00.

### 1.4 Failures

Pairs measured and counted: 588. Failures: **0**.

None.

### The 7:1 rule of the increased-contrast scheme

`tests/increased-contrast.test.ts` and `tests/roles.test.ts` hold every increased-contrast ink to 7:1 on page,
surface, raised, chrome and the tone fills. `floating` is a new ground that `increasedContrast()` does not know.
With the function as it is, text pairs under 7:1 (all are above 4.5:1, so none is in the count above): 5.

| Scheme | Ink | Ground | Ratio |
|---|---|---|---|
| increasedContrast(dark) | danger `#FFAEBD` | floating `#353B45` | 6.46 |
| increasedContrast(dark) | info (blue ink) `#A7C5FF` | floating `#353B45` | 6.48 |
| increasedContrast(dark) | suggested (purple ink) `#D8B7FF` | floating `#353B45` | 6.52 |
| increasedContrast(dark) | danger (rose ink) `#FFAEBE` | floating `#353B45` | 6.47 |
| increasedContrast(orDim) | heroMuted `#9A8F7E` | hero `#16191C` | 5.55 |

With `floating` added to the function's list of grounds: 1 under 7:1. increasedContrast(orDim) + floating ground: heroMuted #9A8F7E on hero 5.55

Increased-contrast inks that change value (the function recomputes them from the grounds):

| Scheme | Ink | Today | New grounds | New grounds with floating |
|---|---|---|---|---|
| light | accent | `#005954` | `#005550` | `#005550` |
| light | danger | `#922237` | `#8E2136` | `#8E2136` |
| light | warning | `#704500` | `#6B4200` | `#6B4200` |
| light | teal ink | `#005954` | `#005550` | `#005550` |
| light | blue ink | `#224A98` | `#214895` | `#214895` |
| light | purple ink | `#67398F` | `#623788` | `#623788` |
| light | amber ink | `#704500` | `#6B4200` | `#6B4200` |
| light | rose ink | `#922237` | `#8E2136` | `#8E2136` |
| light | green ink | `#29592F` | `#27542C` | `#27542C` |
| light | slate ink | `#434F61` | `#404B5D` | `#404B5D` |
| dark | danger | `#FFAEBD` | `#FFAEBD` | `#FFBAC6` |
| dark | blue ink | `#A7C5FF` | `#A7C5FF` | `#B3CDFF` |
| dark | purple ink | `#D8B7FF` | `#D8B7FF` | `#DDC0FF` |
| dark | rose ink | `#FFAEBE` | `#FFAEBE` | `#FFBAC7` |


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

Today's outline token `line` against the grounds (it is what Field, Check and Chip draw now):

| Scheme | line | page | surface | raised | floating | chrome |
|---|---|---|---|---|---|---|
| light | `#C8D1DF` | 1.36 | 1.54 | 1.25 | 1.54 | 1.49 |
| dark | `#435570` | 2.48 | 2.11 | 1.80 | 1.49 | 2.15 |
| orDim | `#3A3A36` | 1.78 | 1.67 | 1.54 | 1.54 | 1.67 |

Dark `hero` `#183B4B` (OKLCH 0.334 0.049 230) and dark `chrome` `#152034` (OKLCH 0.244 0.042 262) were left as they are; the plan
does not name them. Hero against the new dark grounds: page 1.58, surface 1.34, raised 1.15, floating 1.05.

### 1.6 Questions for the lead (each with the default used here)

1. Light `floating`: the plan gives the dark value only. Used `#FFFFFF` (the surface colour; a light sheet is lifted by its shadow). Default: keep.
2. Tokens in the other schemes are derived, not planned: OR-dim `floating` = its `raised` `#16191C`, `separator` = its `line` `#3A3A36`, `controlLine` `#6F6454` (the lowest L at its muted ink's hue and chroma that gives 3:1 on every OR-dim ground, lowest 3.05); increased contrast takes its `line` (the standard muted ink) for both, which is what 3.2 means by "the 1-pt line returns". Default: as listed.
3. `increasedContrast()` does not know `floating`. As coded, 4 dark inks are 6.46 to 6.52:1 on dark floating `#353B45`: above 4.5:1, under the 7:1 the repository's own tests ask of that scheme on the grounds they list. Proposed: add `p.floating` to the function's grounds; four dark inks change (table in 1.4). The two existing test files keep passing either way; a new assertion for floating would be a new pin.
4. Light increased-contrast inks all get slightly darker because `raised` is darker (ten values, 1.4). They are computed, not stored, so this needs no edit, but any screenshot baseline of that scheme moves.
5. Dark `hero` `#183B4B` and `chrome` `#152034` are off the new ramp (chroma 0.049 and 0.042 against 0.02) and the plan does not name them. Hero is 1.15:1 against dark raised and 1.05:1 against floating, so a borderless panel is only distinct on the page (1.58:1) and the surface (1.34:1). Default: left unchanged.
6. Tone fills were not re-tuned. With no hairline, dark rose, purple and slate fills are 1.00 to 1.02:1 on dark raised, and every light fill is 1.01 to 1.03:1 on the light page (table in 1.5). Default: no change here; a filled chip keeps its tone `line` or sits on `surface` only.
7. Today's `line` is under 3:1 as a control outline in every scheme (light 1.25 to 1.54, dark 1.49 to 2.48, OR-dim 1.54 to 1.78). That is the state before this work, not a regression; Field, Check and Chip reach 3:1 only when they move to `controlLine`.
8. Separator lightness (light L 0.86, dark L 0.40) is this unit's choice at the ramp's hue and chroma; the plan fixes no value. Light `#CAD1DF` is one step from today's `line` `#C8D1DF`; reusing `line` there would save a token.
9. In increased-contrast OR-dim, `heroMuted` `#9A8F7E` on `hero` is 5.55:1: above 4.5:1, under 7:1. `increasedContrast()` does not raise `heroMuted` or `onHero`; this is today's behaviour and no test covers it. Default: left; worth a ledger row.
10. 8-bit rounding: the ramp's hexes read back as L 0.182, 0.250, 0.300, 0.351 and hue 258 to 262. No nearer hex exists; the table gives the hexes as the values of record.
