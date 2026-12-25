# Visual craft and data display: a specification for Gas

Research report, 24 Dec 2026. Read-only: no repository file was changed. Branch read: `claude/ultracode-s6` at
`9226b725`. Screenshots read are from 19 Dec (`ops/audits/shots/ultracode/`), so a fault seen in them may already be
fixed; each such claim says so.

## One-screen summary

- Gas already has the hard parts of a premium system: a fixed iOS type scale, text roles with tabular numerals, a
  4 pt grid, four radii, role-based colour, a 7:1 increased-contrast palette and an OR-dim scheme
  (`expo/constants/theme.ts:11-45, 94-97, 235-254, 283-309`). The gap is in craft, not in tokens.
- The five biggest gains, in order: (1) fewer boxes: grouped lists for like items, cards only for single objects;
  (2) a three-step vertical rhythm instead of one 16 pt gap; (3) iOS leading on one- and two-line rows; (4) a small,
  consistent chart family (ring, week bars, bullet bar, sparkline, calendar heat map) with a headline sentence and a
  detail view; (5) glass kept to navigation, with a scroll-edge effect so text never ghosts through the tab bar.
- Colour: keep the meanings (D-60). Move the source of truth to OKLCH, halve the chroma of the dark neutrals, keep
  the elevation ladder by lightness, and keep shadows out of dark and OR-dim.
- Numbers: tabular where digits line up or change in place, units lighter, no-break space before the unit, en dash
  for positive ranges and the word "to" where a sign or comparator is involved, ISMP dose-format rules as a test.
- Nothing here needs a recorded decision changed, except where a line says "needs owner decision".
- Not verified: anything that needs a phone (SF Pro Rounded digits, P3 teal, glass legibility in the four system
  settings, symbol weights). Each is marked.

## 1. What Gas has today (evidence)

| Area | State | Where |
|---|---|---|
| Type scale | iOS text styles at Large; running text 16/23; reading leading about 1.45 | `expo/constants/theme.ts:11-22`, `ops/design/TOKENS.md:9-11` |
| Text roles | screenTitle 28/34 700, sectionTitle 20/26 600, cardTitle 17/25 600, body 16/23, secondary 13/19, label 12/17 600, numeral 17 and 22 at 600 tabular, numeralHero 34/41 700 | `expo/constants/theme.ts:34-45` |
| Dynamic Type | caps per role; titles drop to 17 pt and lose their cap at AX1 and up | `expo/constants/theme.ts:52-92` |
| Spacing | 4 pt grid; screen padding 20, gap 16; card padding 16, gap 12 | `expo/constants/theme.ts:94-95`, `expo/components/ui/styles.ts:6-18` |
| Radius | badge 8, control 12, card 22, pill 999 | `expo/constants/theme.ts:97` |
| Colour | light, dark, increased contrast (7:1), OR-dim; roles map to tones | `expo/constants/theme.ts:112-165, 235-254, 261-275, 283-309` |
| Elevation | three levels; one shadow for floating things in light; a border in dark | `ops/v3/fable/04-DESIGN-SYSTEM.md:127-129`, `expo/components/ui/Toast.tsx:11, 108` |
| Icons | SF Symbols on iOS at one weight (regular), monochrome; Lucide on web at stroke 1.8 or 2 | `expo/components/ui/Symbol.ios.tsx:16-23`; `rg strokeWidth` in `components/ui` gives 9 of 2 and 4 of 1.8 |
| Charts | a 36 pt ring with a 4 pt stroke and seven 10 pt week bars, 28 pt tall, drawn in SVG and hidden from VoiceOver because the card says the numbers | `expo/features/today/TodayCharts.tsx:7-25, 62-93` |
| Progress | a labelled bar with ACGME's part outlined and the rest solid | `expo/components/ui/clinical.tsx:385-420` |
| Skeleton | static bars on the raised colour, nothing moves | `expo/components/ui/Skeleton.tsx:8-41` |
| Empty state | a 46 pt icon tile, title, detail, one action | `expo/components/ui/EmptyState.tsx:15-51` |
| Glass | native tabs with the chrome colour behind; `minimizeBehavior="never"` | `expo/components/shell/NativeShellTabs.ios.tsx:84-90` |

Measured for this report (WCAG contrast and OKLCH worked out from the hex values in `theme.ts`):

| Pair | Ratio |
|---|---|
| Light card border `#C8D1DF` on white | 1.54:1 |
| Dark card border `#435570` on surface `#172134` | 2.13:1 |
| Light muted text on white / on page | 6.36:1 / 5.83:1 |
| Light teal on white; dark teal on dark surface | 6.21:1; 10.13:1 |
| Dark surface on dark page; raised on surface | 1.16:1; 1.18:1 |

| Colour | OKLCH L, C, H |
|---|---|
| Light inks: teal, rose, purple, amber | L 0.482, 0.507, 0.484, 0.477 (C 0.084 to 0.172) |
| Dark inks: teal, rose, purple, amber | L 0.835, 0.804, 0.821, 0.866 (C 0.10 to 0.12) |
| Dark neutrals: page, surface, raised, line | L 0.184, 0.248, 0.301, 0.446; C 0.030, 0.039, 0.048, 0.050; H 258 to 266 |
| Light neutrals: page, surface, raised | L 0.970, 1.000, 0.953; C 0.007, 0, 0.013 |
| OR-dim neutrals | L 0.121, 0.172, 0.212; C under 0.01 |

Reading: the inks already sit at one lightness per scheme, which is what a perceptual palette is meant to give. The
dark neutrals carry four to seven times the chroma of the light ones, so dark Gas reads navy, not neutral.

Seen in screenshots (19 Dec):

- Today stacks eight separately outlined or filled blocks with one gap between all of them
  (`ops/audits/shots/ultracode/today_light_default_after.png`).
- A row's text shows faintly through the tab bar, behind the tab labels, in light and in dark
  (same file, and `today_dark_default_after.png`, bottom 60 px).
- The case page nests a rail, a card border, an outlined button and a second rail in one block
  (`ops/audits/shots/ultracode/case-case-demo-lap-chole_light_default_after.png`).
- The drug page sets the dose large and its unit lighter, with one quiet source line, which is right
  (`ops/audits/shots/ultracode/library-drug-1_dark_default_after.png`).

## 2. How a few data-heavy apps keep calm (sources)

- **Flight tracking (Flighty, Apple Design Award).** The founder's stated aim is an app that works so well it feels
  "almost boringly obvious", and the layout copies airport boards: one line per flight.
  https://developer.apple.com/news/?id=970ncww4
- **Developer tools (Linear).** The March 2026 refresh dimmed navigation so content leads, cut icon use and icon
  size, removed coloured icon backgrounds, softened and rounded borders, and moved the neutrals from a cool blue to
  a less saturated, warmer grey. https://linear.app/now/behind-the-latest-design-refresh . The 2024 redesign built
  light, dark and high-contrast themes from three inputs (base colour, accent colour, contrast) in LCH, and aligned
  labels, icons and buttons on both axes. https://linear.app/now/how-we-redesigned-the-linear-ui (2024, older)
- **Weather and health (Apple's own).** Weather puts a one-sentence summary above the hourly chart; Health's small
  trend charts are previews that open a detailed chart in the same style and colours.
  https://developer.apple.com/design/human-interface-guidelines/charting-data
- **Tides (Tide Guide, 2026 Apple Design Award, Visuals and Graphics).** Cited for a crisp presentation of data
  anyone can read, full-screen charts with custom animation and restrained glass.
  https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/
- **Finance (Stripe).** A palette built in a perceptual colour space so that any two colours five levels apart pass
  4.5:1 for small text and four levels apart pass 3:1. https://stripe.com/blog/accessible-color-systems (2019, older)
- **Clinical (NHS service manual; ASA labelling statement).** NHS: one typeface, no italics, a tinted page
  background to cut glare, colour used for a stated meaning. https://service-manual.nhs.uk/design-system/styles/typography
  and https://service-manual.nhs.uk/design-system/styles/colour . ASA: the drug name and concentration are the most
  prominent thing, text has maximum contrast, and class colours are an aid only; the label is always read.
  https://www.asahq.org/standards-and-practice-parameters/statement-on-labeling-of-pharmaceuticals-for-use-in-anesthesiology

What they share: few surfaces, one accent, numbers treated as the content, structure carried by alignment and space
more than by lines, and a sentence that says what the data means.

## 3. The rules

Format: rule, value, why, source, how it bends. "AX" means the accessibility text sizes (AX1 and up). "Crisis" means
`or/crisis/*` pages.

### A. Type and rhythm

**R1. Sizes per screen: at most four, weights at most three.** Use the existing roles only; a screen that needs a
fifth size has a hierarchy problem. Weights 400, 600, 700; never under 400.
Source: Apple HIG Typography (minimise typefaces; avoid Ultralight, Thin and Light; iOS default 17 pt, minimum
11 pt) https://developer.apple.com/design/human-interface-guidelines/typography
In Gas: add a count of distinct `fontSize` values per route to `scripts/style-inventory.js` and fail over four on a
tab root. Bend: at AX sizes the titles already drop to 17 pt (`theme.ts:75-80`), so the count falls by itself.

**R2. Leading follows the line count.** One- and two-line rows, labels and chips take the iOS leading: 13/18, 15/20,
16/21, 17/22, 20/25. Text of three lines or more keeps Gas's reading leading: 16/23, 17/25.
Why: Gas uses the loose leading everywhere (`theme.ts:11-22`), which costs 2 to 3 pt per line in every row and
makes lists look slack. HIG allows tight leading where height is short and says to avoid it at three lines or more.
Source: HIG Typography, "Modify the built-in text styles" and the Large (default) table (same URL).
In Gas: add `lineTight` to `typeScale` and use it in `Row`, `Chip`, `CaseCard` glance lines and `Txt` when
`numberOfLines` is 1 or 2. Measure the row heights before and after. Bend: at AX sizes use the loose leading
everywhere, because wrapped rows become paragraphs. Crisis: steps are read as paragraphs; keep loose.

**R3. Leave tracking to the system font.** Do not set `letterSpacing` on SF text. SF Pro changes its own tracking by
size (minus 0.43 pt at 17 pt, plus 0.38 pt at 28 pt).
Source: HIG Typography, tracking tables (same URL); WWDC20 "The details of UI typography" (2020, older)
https://developer.apple.com/videos/play/wwdc2020/10175/
In Gas: two hand-set values exist, the screen title at minus 0.7 (`expo/components/ui/index.tsx:489`) and the date
banner at 2 (`expo/components/ui/CaseDateBanner.tsx:34`). Keep them only if a side-by-side on a phone shows they
look better than the system's; not verified here.

**R4. Vertical rhythm in three steps: 8, 12, 24.** 8 pt between parts of one thing, 12 pt between sibling cards or
rows of a group, 24 pt between sections, with a section label at the top of each section. The gap inside a group is
never more than half the gap between groups.
Why: Today uses one 16 pt gap between eight unlike blocks (`styles.ts:8`; `today_light_default_after.png`), so
nothing reads as grouped. HIG: use negative space, container shapes or separator lines to show what belongs
together. Source: HIG Layout https://developer.apple.com/design/human-interface-guidelines/layout ; Carbon spacing
scale (multiples of 2, 4, 8) https://carbondesignsystem.com/elements/spacing/overview/
In Gas: `s.screen.gap` becomes 12 and a `Section` wrapper adds 24 above. Bend: surface budgets are not raised
(D-61); measure each tab root, and where 24 pt pushes a budgeted control off the first screen use 20. Crisis: 12 pt
between steps, no section gaps wider than 16, so more steps fit.

**R5. Every edge lines up with one of three verticals.** The page margin (20 pt), the text edge inside a container
(margin plus 16), and the text edge after a leading icon (plus 20 pt icon plus 12 pt gap). Nothing sits between.
Source: HIG Layout (aligned items read as related, indented items as subordinate); Linear on aligning labels, icons
and buttons on both axes https://linear.app/now/how-we-redesigned-the-linear-ui
In Gas: a debug overlay in `/catalogue` that draws the three lines; fix what misses. Bend: at AX1 and up cards
already narrow their side padding to 8 (`Card.tsx:28-30`); the three lines move in together.

### B. Numerals and units

**R6. Tabular where digits line up or change in place, proportional in prose.** Tabular: columns, counts at a row's
end, timers, progress fractions, calculator results, anything that updates while it is on screen. Proportional:
a number inside a sentence.
Source: Butterick, Practical Typography, alternate figures https://practicaltypography.com/alternate-figures.html ;
Vercel web interface guidelines ("Tabular numbers for comparisons") https://vercel.com/design/guidelines
In Gas: already done for the numeral roles (`theme.ts:41-44`). Add the missing case: any `Text` that shows a
running timer or a count that ticks must carry `tabular-nums`, with a test. No bend.

**R7. The number leads, the unit follows lighter, and they never split.** Value at 600 in the text colour; unit at
400 in the muted colour at the same size for inline doses; a no-break space between; the unit never breaks inside
"mcg", "kg" or "min".
Source: NIST SP 811 section 7.2 (a space between the value and the unit symbol)
https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-7-rules-and-style-conventions-expressing-values ;
Vercel guidelines (no-break space for glued terms). In Gas: already the rule (`NumberChip.tsx:9-23`,
`04-DESIGN-SYSTEM.md:118-121`); keep it and extend it to chart values and widgets. Bend: at the largest sizes a dose
may break before its unit, as `openTooLong` does today; never inside the unit.

**R8. Hero numbers: one per screen, 34 pt, with a smaller unit.** `numeralHero` 34/41 700; its unit at 17 pt 600
muted on the same baseline; a label above at 13 pt.
Source: HIG Typography (use weight, size and colour for hierarchy). The half-size unit is a convention seen in
health and finance apps; no primary source found, so confidence is low. Bend: `numeralHero` is capped at 1.3
(`theme.ts:57`); at AX sizes drop the hero to the 22 pt numeral with no cap so the number is never smaller than the
text beside it. Crisis: no hero numbers except a timer.

**R9. Rounded digits only for the hero and chart values, and only if they pass on a phone.** `fontFamily:
"ui-rounded"` on `numeralHero` and on the ring and bar values; never on doses, drug names or running text.
Why: HIG offers the rounded variants to match soft, rounded UI or as a second voice; Gas's cards and ring are
round. A dose must look like reference text.
Source: HIG Typography (rounded variants); React Native text style props (`ui-rounded` is supported on iOS)
https://reactnative.dev/docs/text-style-props ; local check `RCTFontUtils.mm:381`.
Not verified: that tabular figures and weight 700 draw as intended in SF Pro Rounded through React Native, and how
the web preview falls back. Decide on a phone; `04-DESIGN-SYSTEM.md:121` already lists it as "an option to try".

**R10. Ranges and signs.** A range of positive values uses an en dash with no spaces (2–2.5 mg/kg). Use the word
"to" when either end has a sign, a comparator or its own unit (minus 2 to plus 2; 12 to under 65 years), and after
"from". A minus sign is U+2212, not a hyphen.
Source: Butterick, hyphens and dashes https://practicaltypography.com/hyphens-and-dashes.html ; NIST SP 811
section 7 (prefers "to" because a dash can be read as a minus sign; same NIST URL).
In Gas: the en dash is the rule (`04-DESIGN-SYSTEM.md:120`) and "12 to <65 years" already follows the second half.
Add a content test for a hyphen between two numbers and for a hyphen used as a minus.

**R11. Dose formats follow ISMP, held by a test.** No trailing zero (1 mg, not 1.0 mg); "mcg", never the micro
sign; a space between drug name, dose and unit; commas in doses of 1,000 or more.
Source: ISMP List of Error-Prone Abbreviations, Symbols and Dose Designations, 2024
https://online.ecri.org/hubfs/ISMP/Resources/ISMP_ErrorProneAbbreviation_List.pdf (items read from the PDF:
trailing zero, "Use mcg", name and dose run together, large doses without commas). The leading-zero item (0.5, not
.5) was seen in a search summary of the same list and not read in the PDF by me.
In Gas: a lint over `expo/content` that reports, not rewrites. A change to existing clinical wording needs a
Corrections row; v1.0.0 content stays verbatim (D-12), so the lint lists v1 hits for the owner instead of fixing
them.

### C. Lists, tables, cards

**R12. Like items go in one grouped list; a card is for one object.** A set of the same kind of thing (drugs,
logged cases, minimums, checklist items, settings) is one container with rows and inset hairlines. A card is a
single object with its own action (the case, a result, a caution). Target: at most three bordered containers in the
first screen of any tab root.
Why: cards suit browsing unlike items and hide ranking; lists scan faster. Linear's 2026 refresh removed borders
that had "quietly proliferated".
Source: NN/g, Cards: UI-Component Definition (2016, older) https://www.nngroup.com/articles/cards-component/ ;
HIG Lists and tables https://developer.apple.com/design/human-interface-guidelines/lists-and-tables ;
Linear 2026 (URL above).
In Gas: Log's Progress draws one `Card` per minimum (`expo/features/log/MinimumCard.tsx:56`); make it one grouped
list of rows with a bullet bar each (R29). Today: join "Repeat last" and "ready to file" into one two-row group.
Bend: at AX sizes rows stack their parts (`Row.tsx` already does); the group stays one container.

**R13. Row anatomy.** One-line row 48 pt, two-line row 64 pt, never three lines of secondary text. Leading icon
20 pt in a 28 pt slot, 12 pt gap. Title 16 pt 600 or 400, one line; secondary 13/18 muted, one line. Trailing value
right-aligned in the numeral role; chevron 13 pt in the muted colour. Hairline separators start at the text edge,
not the container edge, and the last row has none.
Source: HIG Lists and tables ("Keep item text succinct"); HIG Accessibility (44 by 44 pt default control size)
https://developer.apple.com/design/human-interface-guidelines/accessibility ; Matthew Ström, Design Better Data
Tables (numbers right-aligned, text left-aligned, headers aligned with their data, rules extremely light; 2016,
older) https://mattstromawn.com/writing/tables/
In Gas: `Row.tsx` is the one place. Bend: glove mode 64 pt for every row (`theme.ts:104`); at AX sizes no
truncation, the row grows and the value drops under the title. Crisis: rows of steps are never truncated at any
size.

**R14. Borders or fills, never both, and borders quiet.** A resting container has either a 1 px border or a fill
step. Decorative borders sit between 1.3:1 and 1.6:1 against their ground; only a control's own boundary (a check
box, an empty field) must reach 3:1.
Why: the light card border is 1.54:1, in range; the dark one is 2.13:1, which makes dark Gas look boxed in.
Source: Linear 2026 ("structure should be felt not seen"); WCAG 2.2 SC 1.4.11 Non-text Contrast (3:1 applies to
what is needed to identify a control or understand a graphic)
https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
In Gas: dark `line` for containers near L 0.36 (about 1.5:1 on surface); keep the present `line` for controls as a
new `controlLine` token. Bend: with increased contrast every line takes the muted colour as it does now
(`theme.ts:245`). Crisis: step cards keep a visible border in every scheme.

**R15. Tables on a phone: at most three columns.** Text left, numbers right in tabular figures, the unit in the
header, not in every cell; one decimal convention per column; no zebra stripes, hairlines only.
Source: Ström (URL above); Butterick (tabular figures for columns). In Gas: dose tables by population, the weekly
review counts (`expo/app/weekly-review.tsx:52`). Bend: at AX sizes a table becomes a list of labelled values.
D-86: a dose column never goes behind a tap.

### D. Shape and space

**R16. Concentric corners from the four radii.** A shape nested in a card (radius 22) takes radius = 22 minus its
inset, snapped down to a token: inset 8 to 12 gives control 12, inset 16 or more gives badge 8. A band that touches
the card's edge is clipped by the card, not rounded itself. Never 22 inside 22.
Source: WWDC25 "Get to know the new design system" (concentric shapes subtract padding from the parent's radius;
watch for corners that look pinched or flared) https://developer.apple.com/videos/play/wwdc2025/356/ ; Vercel
guidelines ("Nested radii. Child radius ≤ parent radius & concentric").
In Gas: check the drug page's "Dosing context" band, the checklist rail and any tile inside a card. No bend.

**R17. Capsules at the screen edge.** A control that floats near the bottom or top edge of the phone is a capsule
with at least 16 pt side margin; controls inside content stay rounded rectangles (radius 12).
Source: WWDC25 session 356 (on iPhone, a capsule with extra margin near the screen edge; rounded rectangles suit
compact, dense layouts). In Gas: the sticky "Case done · log it" bar button is radius 12
(`case-case-demo-lap-chole_light_default_after.png`); try the pill there and on the tab accessory. Confidence
medium: it is a look to judge on a phone. Bend: glove mode keeps 64 pt height.

**Also, with R13: Targets.** 48 pt minimum (Gas), 64 pt in glove mode, 8 pt between neighbouring targets. A glyph smaller than
its target gets the full target as hit area.
Source: HIG Accessibility (44 pt default, 28 pt minimum, "spacing between controls as important as size");
NN/g on iOS 26 crowding targets https://www.nngroup.com/articles/liquid-glass/
In Gas: already `metrics.target` and `gloveTarget` (`theme.ts:102-104`). Crisis: 64 pt always, whatever the glove
setting (a proposal, not a recorded rule).

### E. Colour

**R18. One colour, one meaning; meaning never by colour alone.** Teal acts, purple is Suggested, rose is crisis or
destructive (D-60). Every role shows its icon and its word.
Source: HIG Color ("Avoid using the same color to mean different things")
https://developer.apple.com/design/human-interface-guidelines/color ; WCAG 2.2 SC 1.4.1
https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
In Gas: already built (`theme.ts:257-275`). One consequence worth writing down: do not adopt the syringe-label
class colours for drug categories. The ASA statement calls them an aid only, and they would reuse red and violet
for classes. If the owner ever wants them: needs owner decision: D-60.

**R19. Keep the palette in OKLCH and generate the hex.** Inks at one lightness per scheme (light L 0.48 to 0.51,
dark L 0.80 to 0.87, as now); fills at L 0.95 to 0.97 with C at most 0.035 in light and L 0.30 to 0.33 in dark;
contrast guaranteed by lightness distance and checked by the existing `contrastRatio`.
Source: Evil Martians, OKLCH in CSS (updated Sept 2025)
https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl ; Stripe (URL above); Linear 2024 (three inputs
generate light, dark and high-contrast themes).
In Gas: a small Node script holds L, C, H per token and writes the hex into `theme.ts`; the app still ships hex, so
nothing changes at run time. Increased contrast stays the 7:1 `strengthen` pass (`theme.ts:225-254`).

**R20. Quieter neutrals in dark.** Dark neutrals at C 0.015 to 0.025 (today 0.030 to 0.050), same lightness ladder.
Try two hues on a phone: the present 262 (slate) and 185 to 200 (toward the teal).
Why: saturated dark greys fight the coloured role fills. Radix pairs teal with a green-tinted grey and warns that
saturated greys clash with colourful components, most of all in dark; Linear moved to a less saturated grey in
2026. Source: Radix Colors, composing a palette
https://www.radix-ui.com/colors/docs/palette-composition/composing-a-palette ; Linear 2026.
Confidence medium: it changes the look of every dark screen, so it needs before-and-after shots and the owner's
eye. OR-dim is already near-neutral (C under 0.01) and does not change.

**R21. Elevation in dark is lightness, not shadow.** Page L 0.18, surface 0.25, raised 0.30, floating 0.35; each
step 0.05 to 0.065. No shadow in dark or OR-dim; one shadow for floating things in light. A sheet's ground is the
surface level, so cards inside it use raised.
Source: HIG Dark Mode (base and elevated background sets)
https://developer.apple.com/design/human-interface-guidelines/dark-mode ; Material Components dark theme notes
(shadows are less visible on dark, so higher surfaces get lighter)
https://github.com/material-components/material-components-android/blob/master/docs/theming/Dark.md
In Gas: the ladder exists for three levels (0.184, 0.248, 0.301); add the fourth for sheets and toasts in place of
the border-only treatment (`Toast.tsx:108`). OR-dim keeps its lower peak luminance.

**Also, with R19: Wide colour for two things only.** The action teal in dark and chart fills may use Display P3; text never.
Every P3 colour has an sRGB fallback, and contrast is measured on the fallback.
Source: HIG Color (wide colour can make status indicators more meaningful). React Native's iOS side handles a
`display-p3` colour space (`node_modules/react-native/React/Base/RCTConvert.mm:931-940`); the JavaScript syntax and
the web fallback were not verified. Confidence low; a device trial, not a plan item.

### F. Glass and bars

**R22. Glass is for navigation; clinical text sits on opaque surfaces.** No glass in the content layer, none on a
custom control unless it is the one floating action, and never behind a dose, a step or a number.
Source: HIG Materials ("Don't use Liquid Glass in the content layer"; "Use Liquid Glass effects sparingly"; the
regular variant for text-heavy components; clear only over media with a 35% dim layer)
https://developer.apple.com/design/human-interface-guidelines/materials
In Gas: `theme.ts:3` already says clinical text uses opaque surfaces. If `expo-glass-effect` (already installed as a
dependency of expo-router, version 58.0.6) is used, limit it to the capture button and the room accessory, regular
style, with the opaque fallback when Reduce Transparency is on. Crisis: no glass at all; bars opaque.

**R23. Text must never show through a bar.** Every scrolling screen under the tab bar or a floating bar has a
scroll-edge effect at that edge, and its content ends with enough inset to scroll clear. One edge effect per view;
the hard style under a pinned header.
Why: a row's text ghosts through the tab labels on Today in the 19 Dec shots. Apple: glass needs clear separation
from content, and the edge effect is how. NN/g found text on text under floating bars to be the main legibility
failure of iOS 26.
Source: WWDC25 session 356; NN/g, Liquid Glass (Oct 2025) https://www.nngroup.com/articles/liquid-glass/ ;
`UIScrollEdgeEffect` https://developer.apple.com/documentation/uikit/uiscrolledgeeffect
In Gas: react-native-screens exposes `scrollEdgeEffects` (`node_modules/react-native-screens/src/types.tsx:274-296`);
whether expo-router's native tabs pass it through was not checked. Test matrix on a phone: Liquid Glass Clear and
Tinted (iOS 26.1 setting), each with Reduce Transparency and Increase Contrast, in light, dark and OR-dim, at AX3.
Source for the settings: https://sixcolors.com/post/2025/11/soaping-up-liquid-glass-less-transparency-more-contrast/

**Also, with R22: Colour on glass sparingly.** Tint only the selected tab and one primary action; a badge is the only other
colour on a bar.
Source: HIG Color, Liquid Glass color ("Apply color sparingly"; emphasise a primary action by colouring its
background). In Gas: the header Crisis chip is the one rose item and stays as recorded (D-74 governs Today and OR).

### G. Icons

**R24. Three sizes, weight matched to the text beside it.** 20 pt in rows, 24 pt in headers and empty states,
28 pt in the tab bar. A symbol beside 600 text is semibold; beside 400 text, regular. Monochrome by default;
hierarchical only for empty-state art and the tab bar; palette and multicolour never (they would add meanings).
Source: HIG SF Symbols (nine weights that match SF text weights; rendering modes)
https://developer.apple.com/design/human-interface-guidelines/sf-symbols ; expo-symbols `weight`, `scale`, `type`
props https://docs.expo.dev/versions/latest/sdk/symbols/ (local types `SymbolModule.types.d.ts:22-41`).
In Gas: `Symbol.ios.tsx:21` fixes regular; pass the weight from the text role. Sizes in use on icon components
today: 13, 14, 17, 18, 20, 24, 28; snap to three. Bend: icons grow with text between 1 and 2 times, as
`CautionGlyph` does (`Card.tsx:66-70`).

**Also, with R24: Web fallback icons at one stroke.** Lucide at stroke 2 on its 24 px grid, round caps and joins; one value,
not 1.8 and 2. An icon beside bold text may need a heavier stroke.
Source: Lucide icon design guide https://lucide.dev/guide/design/icon-design-guide ; Vercel guidelines ("Balance
contrast in lockups"). In Gas: `components/ui/Icon.tsx`, `Card.tsx:70`. No bend.

**R25. Fewer icons.** An icon earns its place when it replaces a word or marks a state; a row whose title already
says what it is gets none. No coloured tile behind a list icon.
Source: Linear 2026 (reduced icon use, smaller sizes, removed coloured icon backgrounds). In Gas: the 46 pt tile is
right for empty states (`EmptyState.tsx:31-44`); review leading icons in Library lists. Categories keep their icon,
because D-60 made the icon the cue.

### H. Small charts

**R26. One chart family, five forms.** Ring for one share of a whole. Bars for counts per day or week. Bullet bar
for a count against a minimum. Sparkline for a trend beside a number. Calendar heat map for a year. Prefer these
familiar forms; nothing novel without an introduction.
Source: HIG Charting data ("prefer using common chart types"; consistency across charts)
https://developer.apple.com/design/human-interface-guidelines/charting-data

**Also, with R26: A headline sentence says what the chart shows.** Each chart has a one-line summary in words above or beside
it ("On pace for 14 of 16 minimums"), and the value in the numeral role. The picture supports the sentence.
Source: HIG Charting data (Weather's summary line); HIG Charts, descriptive content
https://developer.apple.com/design/human-interface-guidelines/charts
In Gas: Today's cards already carry the words ("of minimums on pace", "3 logged · 2 filed"). Keep that as the rule
for every new chart.

**R27. Small charts are static previews that open a detail.** Under about 120 pt wide: no axes, no grid lines, no
legend, no touch on marks; the whole card is one target and opens a full-width chart in the same colours and
style, which has axis labels and values.
Source: WWDC22 "Design app experiences with charts" (2022, older)
https://developer.apple.com/videos/play/wwdc2022/110342/ ; WWDC22 "Design an effective chart"
https://developer.apple.com/videos/play/wwdc2022/110340/
In Gas: `PaceRing` and `WeekBars` are the previews (`TodayCharts.tsx:27-93`); the detail is Log's Progress.

**R28. Marks.** Ring: 36 to 44 pt, stroke 10 to 12% of the diameter, round cap, starts at 12 o'clock, track in the
line colour, fill teal, never red (being behind is not an alarm). Bars: zero baseline always, bar 10 pt, gap 4 pt,
corner 2 pt, a zero day drawn as a 3 pt stub, today marked by the text colour or a dot under it. Range fixed where
the bounds mean something (0 to 100%), dynamic where they do not (cases per day). Marks that carry a value reach
3:1 against the card.
Source: HIG Charts (fixed against dynamic range; zero lower bound for bars; avoid colour alone; separate touching
areas of colour); WCAG 2.2 SC 1.4.11 (graphics needed to understand content, 3:1).
In Gas: the ring and bars match (36 pt, 4 pt stroke; 10 pt bars, 4 pt gap, 2 pt corner, 3 pt stub). Two gaps: the
bars take a `letter` per day but do not draw it and do not mark today (`TodayCharts.tsx:65-90`), and the zero stub
uses the line colour at 1.54:1. Add today's mark; leave the stub, because the count is in words beside it.
Do not copy the three-ring Activity look; Apple asks that other rings be told apart from Activity rings
https://developer.apple.com/design/human-interface-guidelines/activity-rings

**R29. Bullet bar for a minimum.** Track 8 pt tall, the done part solid, ACGME's part outlined (as now), a 2 pt
tick 14 pt tall at where the resident should be today, the track ending at the minimum. Ranges, if any, are tints
of one hue, never red, amber and green. Value and total at the row's end in tabular figures.
Source: Stephen Few, Bullet Graph Design Specification (2013, older): a featured bar, a comparative marker,
qualitative ranges as intensities of one hue so colour-blind readers can tell them apart
https://www.perceptualedge.com/articles/misc/Bullet_Graph_Design_Spec.pdf
In Gas: extend `Progress` (`clinical.tsx:385`) with a `pace` tick; whether a tick already exists was not checked
past line 440. Spoken value: "12 of 20, 3 from ACGME, on pace", extending the present `aria-valuetext`.

**R30. Sparkline and heat map.** Sparkline: as tall as the text line it sits in (20 to 24 pt), about 5 times as
wide as tall, 1.5 pt line, the last point marked with a 4 pt dot in teal, an optional band for the expected range,
no axes. Heat map: one hue in four or five lightness steps, empty days in the raised colour, cells at least 10 pt
with a 2 pt gap, a legend "fewer to more", and the count on the detail view because cells are too small to tap.
Source: Tufte, Sparkline theory and practice (2004, older; word-sized graphics, the normal-range band, aspect about
5 to 1) https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/ ; Datawrapper, Which color
scale to use (sequential scales in one direction, classed steps)
https://www.datawrapper.de/blog/which-color-scale-to-use-in-data-vis
In Gas: a 12-week cases sparkline on the Log header; a year grid in `features/log/YearInGas.tsx`. Bend: at AX1 and
up hide the sparkline and keep the number; the heat map becomes a list of months with counts.

**R31. Chart accessibility.** A preview chart is hidden from VoiceOver when its card already says the numbers
(as now). A detail chart gives each mark, or each sensible group of marks, a label with its context ("Tuesday,
3 cases"), and the screen states the chart type and what each axis is. Charts drawn in Swift (widgets, Live
Activities) use Swift Charts, which gives mark labels and Audio Graphs by default.
Source: HIG Charts, "Enhancing the accessibility of a chart"; Swift Charts
https://developer.apple.com/documentation/charts
In Gas: React Native has no Audio Graph, so the summary sentence and per-mark labels are the whole experience.
With Reduce Motion a chart appears finished. Crisis: no charts.

**Also, with R31: Chart motion.** A value change animates over 240 ms ease-out (the existing `fillMs`); a chart may draw on
once when its screen first appears, in 400 ms or less; nothing repeats; nothing moves under Reduce Motion.
Source: HIG Charting data (Activity introduces its rings by animating them once); Tide Guide's award note (custom
chart animation). In Gas: `metrics.motion.fillMs` is 240 (`theme.ts:110`). A 400 ms draw-on breaks the "nothing
over 200 ms outside navigation" rule in `ops/design/MOTION-HAPTICS.md` §2, which has one recorded exception; adding
a second is the owner's call (a program rule, not a numbered decision).

### I. Loading, empty states, art

**R32. Loading.** Under 200 ms show nothing new. From 200 ms show a skeleton that has the exact shape of what is
coming, and keep it at least 400 ms so it does not flash. No shimmer and no pulse. Content replaces it with one
160 ms fade. A wait that can pass 10 s (filing, a suggestion) shows named steps or a determinate bar, not a
skeleton.
Source: NN/g, Skeleton Screens 101 (reviewed Sept 2026): not needed under 1 s, for waits under 10 s, a frame-only
skeleton is no better than a spinner, animation can distract https://www.nngroup.com/articles/skeleton-screens/ ;
Vercel guidelines (show-delay about 150 to 300 ms, minimum visible about 300 to 500 ms, skeletons mirror final
content); HIG Loading https://developer.apple.com/design/human-interface-guidelines/loading
In Gas: `Skeleton` is already static (`Skeleton.tsx:8-11`); add the delay and the minimum, and one skeleton per
list shape. Crisis: never a skeleton; the content is in the bundle and draws at once.

**R33. Empty states do three jobs.** Say the state ("No cases logged this week"), teach what will appear here, and
offer one action. Never a blank panel, never only art.
Source: NN/g, Designing Empty States in Complex Applications (2021, older)
https://www.nngroup.com/articles/empty-state-interface-design/ ; SwiftUI `ContentUnavailableView` (label,
description, actions) https://developer.apple.com/documentation/swiftui/contentunavailableview
In Gas: `EmptyState` has the three parts (`EmptyState.tsx:15-51`). Check every list for one; the states audit
already visits them.

**R34. Art is drawn, small and silent.** Original SVG or a composed SF Symbol, at most 96 by 96 pt, the neutral ink
plus at most one teal accent, no gradient outside a hero, no people, no monitor readings, no stock images. It is
decorative: hidden from VoiceOver, absent at AX1 and up, absent on crisis pages.
Source: HIG Dark Mode (use SF Symbols; make art work in both appearances); Flighty's Behind the Design (custom art
kept for the shareable recap, the working screens stay plain); D-10 (original or openly licensed only).
In Gas: `PlanArt` is original and says it shows no readings (`expo/components/ui/PlanArt.tsx:13`); it uses two
gradients, fine for a hero. A set of six to eight line vignettes in the rail motif would cover every empty state.

### J. Authority

**R35. Look like a reference, not a dashboard.** The source line stays visible and quiet (D-86). No dose, maximum
or caution behind a tap (D-86). Drug names and numbers in the system face, never rounded, never coloured for
decoration. One accent. Exact numbers with units, not "about". No italics for emphasis; weight 600 instead.
Source: ASA labelling statement (name and concentration most prominent; maximum contrast); NHS typography (no
italics); Flighty ("boringly obvious"). In Gas: this is today's drug page; the rule protects it from later polish.

## 4. Where the rules bend

| Context | What changes |
|---|---|
| AX1 and up | Loose leading everywhere (R2); titles at 17 pt uncapped (existing); rows stack, nothing truncates (R13); tables become labelled lists (R15); hero number drops to 22 pt uncapped (R8); sparklines and art hidden (R30, R34); icons grow up to 2 times (R24) |
| Increased contrast | Lines take the muted colour, muted text takes the text colour, inks reach 7:1 (existing); decorative-border softness (R14) is off; tinted fills gain an outline |
| OR-dim | No tinted fills (existing); no shadow; neutrals unchanged by R20; chart fills use the dim teal; no glass custom views |
| Glove mode | 64 pt rows and controls (R13); pill and capsule heights follow |
| Reduce Motion | Charts and skeleton swaps are instant (R31, R32) |
| Reduce Transparency, Liquid Glass Tinted | Bars go opaque; anything custom on glass must have an opaque style that passes contrast alone (R22, R23) |
| Crisis pages | Opaque bars, no glass, no charts, no art, no skeleton, no hero number but a timer, no haptics, nothing loops, loose leading, borders always visible, pinned safety strings untouched |

## 5. Pitfalls

- Softening borders (R14) and neutrals (R20) can drop a control's edge under 3:1. Split `line` into a container
  line and a control line before touching either, and run the contrast script on both.
- Tight leading (R2) clips descenders and stacked diacritics if applied to wrapped text. Apply it by line count,
  and never at AX sizes.
- A larger section gap (R4) costs height. Surface budgets are not raised (D-61): measure every tab root at iPhone SE
  and at 393 pt before and after.
- Grouped lists (R12) change tap targets and the order VoiceOver reads. Re-run the a11y audit and the flow audit;
  keep each row one element.
- `ui-rounded` and P3 (R9, R19) are iOS-only in practice. The web export is the automated gate, so both need a
  fallback that the gate still measures, and a phone check that the gate cannot do.
- A chart without its sentence is decoration. Do not add a chart to a screen that has no number worth a sentence.
- Rings invite gamification. Being behind on a minimum is not an alarm; the ring stays teal and never red.
- Glass is judged on a phone in four system settings, not in the simulator's default. A custom glass view that
  looks right in Clear can fail in Tinted or with Reduce Transparency.
- The dose-format lint (R11) must report and not rewrite: existing clinical wording changes only with a Corrections
  row, and v1.0.0 content is verbatim (D-12).
- The syringe-label class colours look like "authority" and are tempting. They break D-60 and the ASA itself calls
  them an aid only.
- Weight matching (R24) needs the symbol weight to exist for every symbol at iOS 16.4; a missing weight falls back
  silently. Check in the SF Symbols app.

## 6. What was not verified

- Anything on a phone: rounded digits, P3 teal, glass in the four settings, symbol weights, the pill at the screen
  edge, the dark neutral trial.
- Whether expo-router's native tabs pass `scrollEdgeEffects` through to the screen.
- Whether the tab-bar ghosting in the 19 Dec screenshots is still present.
- The JavaScript syntax for a Display P3 colour in React Native 0.88 and its web fallback.
- The ISMP leading-zero item (read in a search summary, not in the PDF).
- SF Pro's stylistic sets (open four, straight six and nine, high legibility). React Native exposes
  `stylistic-one` and later sets in `fontVariant`
  (`node_modules/react-native/Libraries/StyleSheet/StyleSheetTypes.js:968-990`); which set does what was not
  checked, so no rule is written on it.
- IEC 60601-1-8 alarm colours: the standard's table could not be read, so no rule cites it.
- No primary source was found for the half-size unit beside a hero number (R8).

## 7. Source list

Apple
- HIG Typography https://developer.apple.com/design/human-interface-guidelines/typography
- HIG Layout https://developer.apple.com/design/human-interface-guidelines/layout
- HIG Color https://developer.apple.com/design/human-interface-guidelines/color
- HIG Dark Mode https://developer.apple.com/design/human-interface-guidelines/dark-mode
- HIG Materials https://developer.apple.com/design/human-interface-guidelines/materials
- HIG SF Symbols https://developer.apple.com/design/human-interface-guidelines/sf-symbols
- HIG Lists and tables https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- HIG Charting data https://developer.apple.com/design/human-interface-guidelines/charting-data
- HIG Charts https://developer.apple.com/design/human-interface-guidelines/charts
- HIG Activity rings https://developer.apple.com/design/human-interface-guidelines/activity-rings
- HIG Loading https://developer.apple.com/design/human-interface-guidelines/loading
- HIG Accessibility https://developer.apple.com/design/human-interface-guidelines/accessibility
- WWDC25 356, Get to know the new design system https://developer.apple.com/videos/play/wwdc2025/356/
- WWDC22 110340, Design an effective chart https://developer.apple.com/videos/play/wwdc2022/110340/
- WWDC22 110342, Design app experiences with charts https://developer.apple.com/videos/play/wwdc2022/110342/
- WWDC20 10175, The details of UI typography https://developer.apple.com/videos/play/wwdc2020/10175/
- Swift Charts https://developer.apple.com/documentation/charts
- UIScrollEdgeEffect https://developer.apple.com/documentation/uikit/uiscrolledgeeffect
- ContentUnavailableView https://developer.apple.com/documentation/swiftui/contentunavailableview
- Behind the Design: Flighty https://developer.apple.com/news/?id=970ncww4
- 2026 Apple Design Awards https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/

Design systems and write-ups
- Linear, A calmer interface for a product in motion (12 Mar 2026) https://linear.app/now/behind-the-latest-design-refresh
- Linear, How we redesigned the Linear UI (28 Mar 2024) https://linear.app/now/how-we-redesigned-the-linear-ui
- Evil Martians, OKLCH in CSS (17 Sept 2025) https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl
- Radix Colors, Understanding the scale https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
- Radix Colors, Composing a palette https://www.radix-ui.com/colors/docs/palette-composition/composing-a-palette
- Stripe, Designing accessible color systems (15 Oct 2019) https://stripe.com/blog/accessible-color-systems
- Vercel, Web Interface Guidelines https://vercel.com/design/guidelines
- Carbon, Spacing https://carbondesignsystem.com/elements/spacing/overview/
- Material Components, dark theme notes https://github.com/material-components/material-components-android/blob/master/docs/theming/Dark.md
- Lucide, Icon design guide https://lucide.dev/guide/design/icon-design-guide
- NHS service manual, Typography https://service-manual.nhs.uk/design-system/styles/typography
- NHS service manual, Colour https://service-manual.nhs.uk/design-system/styles/colour

Research and standards
- NN/g, Liquid Glass Is Cracked (10 Oct 2025) https://www.nngroup.com/articles/liquid-glass/
- NN/g, Skeleton Screens 101 (2023, reviewed 2 Sept 2026) https://www.nngroup.com/articles/skeleton-screens/
- NN/g, Designing Empty States in Complex Applications (2021) https://www.nngroup.com/articles/empty-state-interface-design/
- NN/g, Cards: UI-Component Definition (2016) https://www.nngroup.com/articles/cards-component/
- WCAG 2.2, 1.4.11 Non-text Contrast https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- WCAG 2.2, 1.4.3 Contrast (Minimum) https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- WCAG 2.2, 1.4.1 Use of Color https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
- NIST SP 811, chapter 7 https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-7-rules-and-style-conventions-expressing-values
- ISMP, List of Error-Prone Abbreviations, Symbols and Dose Designations (2024) https://online.ecri.org/hubfs/ISMP/Resources/ISMP_ErrorProneAbbreviation_List.pdf
- ASA, Statement on Labeling of Pharmaceuticals for Use in Anesthesiology https://www.asahq.org/standards-and-practice-parameters/statement-on-labeling-of-pharmaceuticals-for-use-in-anesthesiology
- Stephen Few, Bullet Graph Design Specification (2013) https://www.perceptualedge.com/articles/misc/Bullet_Graph_Design_Spec.pdf
- Edward Tufte, Sparkline theory and practice (2004) https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/
- Datawrapper, Which color scale to use when visualizing data https://www.datawrapper.de/blog/which-color-scale-to-use-in-data-vis
- Matthew Butterick, Practical Typography: alternate figures; hyphens and dashes https://practicaltypography.com/alternate-figures.html https://practicaltypography.com/hyphens-and-dashes.html
- Matthew Ström, Design Better Data Tables (2016) https://mattstromawn.com/writing/tables/
- Six Colors, Liquid Glass settings matrix (Nov 2025) https://sixcolors.com/post/2025/11/soaping-up-liquid-glass-less-transparency-more-contrast/

Framework
- React Native, Text style props https://reactnative.dev/docs/text-style-props
- Expo Symbols https://docs.expo.dev/versions/latest/sdk/symbols/
- Expo Glass Effect https://docs.expo.dev/versions/latest/sdk/glass-effect/
