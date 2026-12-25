# Cross-cutting report: the design system as built, and a tightened visual system for Gas 2.0

Read-only planning report, 24 Dec 2026, branch `claude/ultracode-s6` at `9226b725`. Nothing in the repository was
changed. All screenshots are of synthetic data.

**Where this file is.** The task asked for `/private/tmp/claude-501/s/886859442005/scratchpad/reports/cross-design-system.md`.
Plan mode allowed writing only this plan file, so the full report is here instead. Copy it across if the workflow
needs it at the other path.

Path shorthand used below:

- `N/` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s5/native/end/` (iOS simulator, 22 Dec)
- `W/` = `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/` (web export of HEAD, 24 Dec)
- `S/` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/`
- code paths are relative to `/Users/viren/Developer/Gas-TestFlight/expo/`

---

## 0. One-screen summary

1. **The token layer is sound and well guarded.** No raw `fontSize`, no raw `lineHeight`, four radii, a 4-pt grid, 9 raw
   hex values in one file, and four tested colour schemes (light, dark, OR-dim, increased contrast at 7:1).
2. **The component layer is about half of the Flowline specification.** `EvidenceBadge` and `DeepDive` have 0 screen
   uses; `numeralHero` is drawn nowhere; `Chip` and `Segmented` have 2 uses each; text roles carry 92 uses against
   591 `<Txt>` uses that pick a raw size or the default.
3. **Why it reads clean but generic:** every object is the same thing, a white rounded rectangle with a hairline, and
   nothing on the screen is drawn in a voice only Gas has. Depth is one fill step of 1.09:1, so borders do all the
   separating; Today stacks eight outlined boxes (`N/pro_light_default_today.png`).
4. **The identity already exists in the repo, used once each:** the petrol panel with the anesthesia machine vignette
   on Plan, the rail on case cards, and the large dose numerals on drug pages. None is a system yet.
5. **Proposal, "Flowline 2", three signatures:** the **flow tube** (the rail with a visible float), **instrument
   numerals** (SF Rounded, tabular, through `fontFamily: "ui-rounded"`, no font file and no native module), and the
   **instrument panel** (the petrol surface, one per screen at most).
6. **Under those, four clean-ups:** containers are a fill and never a border; controls are capsules and stop looking
   like cards; one icon family per platform (today Lucide and SF Symbols share an iPhone screen); native chrome with no
   custom bar background.
7. **Colour meanings do not move.** Teal stays the action, purple "Suggested", red crisis or destructive. Three
   as-built points touch D-60 and need an owner word (§7).
8. **Order of work:** surface model, numerals, icons, chrome, then the signature. About 6 build units; each is
   style-only and can be gated on the existing contrast, token and Dynamic Type checks.

---

## 1. What was looked at

**Code read in full:** `constants/theme.ts`, `constants/colors.ts`, `constants/legacyPalette.ts`, `components/ui/index.tsx`,
`Txt.tsx`, `Card.tsx`, `Button.tsx`, `clinical.tsx`, `styles.ts`, `theme.tsx`, `navTheme.ts`, `Symbol*.tsx`, `Heading.tsx`,
`Result.tsx`, `EmptyState.tsx`, `Skeleton.tsx`, `PressableScale.tsx`, `flow/Rail.tsx`, `flow/index.ts`; the style lines
of `Row.tsx`, `Chip.tsx`, `Segmented.tsx`, `Toast.tsx`, `Field.tsx`, `Check.tsx`, `Appear.tsx`, `NumberChip.tsx`,
`CaseCard.tsx`, `features/DoseLine.tsx`, `features/today/TodayCharts.tsx`, `shell/NativeShellTabs.ios.tsx`,
`ui/Icon.tsx`, `ui/icons.ts`, `ui/PlanArt.tsx`. Docs: `ops/v3/fable/04-DESIGN-SYSTEM.md`, `ops/design/TOKENS.md`,
`MOTION-HAPTICS.md`, `DESIGN-AUDIT.md` (first 60 lines), `ops/prompts/ULTRACODE-PROGRAM.md` §3, and the D-51, D-60,
D-61, D-74, D-75, D-86, D-97 and D-118 rows of `ops/DECISIONS.md`.

**Screenshots viewed first-hand (24):**

| # | File | What |
|---|---|---|
| 1, 2 | `N/pro_light_default_today.png`, `N/pro_dark_default_today.png` | Today, light and dark |
| 3 | `N/pro_light_default_case-case-demo-lap-chole.png` | Case page |
| 4 | `N/pro_dark_default_library-drug-1.png` | Propofol, dark |
| 5 | `N/se_light_default_library.png` | Library root, SE |
| 6 | `N/pro_dark_default_or.png` | OR tab in OR-dim |
| 7 | `N/pro_light_default_log.png` | Log, Cases |
| 8 | `N/pro_light_default_tool-apfel.png` | Apfel calculator |
| 9 | `N/pro_light_default_or-crisis-mh.png` | MH protocol |
| 10 | `N/pro_dark_default_weekly-review.png` | Weekly review, dark |
| 11 | `N/pro_light_default_plan.png` | Plan |
| 12 | `N/pro_light_default_or-tools.png` | Tools list |
| 13 | `N/se_dark_largest_today.png` | Today at the largest text, SE, dark |
| 14 | `N/pro_light_default_capture.png` | Capture sheet |
| 15 | `S/s6/shots/native/s7/sheet1.png` | Sugammadex and MH, SE |
| 16 | `S/s10/shots/p1.png` | Albuterol, SE |
| 17 | `S/s10/shots/sheet1.png` | Today, OR, Log, 24 Dec native |
| 18 | `W/library-block-interscalene__promax__light.png` | Block page |
| 19 | `W/catalogue__promax__light.png` | Kit gallery |
| 20 | `W/appstore-crisis__promax__dark.png` | v1 crisis list |
| 21 | `W/library-setup-lap-chole__se__dark.png` | Case setup, SE, dark |
| 22 | `S/s6/rev/critic343/progress-demo-promax.png` | Log, Progress, light and dark |
| 23 | `S/baseline/native/pro_light_default_today.png` | Today before the redesign (17 Dec) |
| 24 | `S/s6/rev/s6-095-SvVeqf/year-ca1-430.png` | Year view chart |

`S/s6/shots/native/s7/progress.png` and `prefs.png` show only the Touch ID prompt, so Preferences was not seen.
`W/report.json` totals: 144 shots, 0 page errors, 0 horizontal overflow, 0 cut text, 0 broken words.

**Outside sources fetched:** Apple Human Interface Guidelines pages for Typography, Materials, Charting data and
SF Symbols, and Apple's "Adopting Liquid Glass" overview (URLs beside each claim). Counts below come from one Python
pass over `app/`, `features/` and `components/` (54 route files outside the catalogue, 168 feature files, 57 component
files).

---

## 2. Inventory: the system as built

### 2.1 Colour

Source: `constants/theme.ts:112-165` (light, dark), `:283-309` (OR-dim), `:235-254` (increased contrast).

| Token | Light | Dark | OR-dim | Used for |
|---|---|---|---|---|
| `bg` | `#F3F5FA` | `#0C1220` | `#050607` | page |
| `surface` | `#FFFFFF` | `#172134` | `#0E1012` | cards, rows |
| `raised` | `#EAF0F8` | `#202E46` | `#16191C` | tracks, segmented, skeleton |
| `chrome` | `#F9FBFF` | `#152034` | `#0E1012` | stack bar, JS tab bar |
| `text` | `#18253E` | `#F1F5FF` | `#CDBFA8` | |
| `muted` | `#526078` | `#AFBFD7` | `#9A8F7E` | |
| `line` | `#C8D1DF` | `#435570` | `#3A3A36` | every border and hairline |
| `accent` / `onAccent` | `#006D66` / `#FFFFFF` | `#77DFCB` / `#092B29` | `#5DB8A8` / `#04110F` | the action |
| `danger` | `#B22943` | `#FF9FB0` | `#E58A97` | crisis, destructive |
| `warning` | `#825000` | `#F4CD81` | `#D3A24E` | caution |
| `hero` / `onHero` / `heroMuted` | `#163A4A` / `#F1FCFF` / `#C4DFEA` | `#183B4B` / same | `#16191C` / text | Plan's "Start a case" only |

- **Tones:** seven (teal, blue, purple, amber, rose, green, slate), each `ink`, `fill`, `line` (`theme.ts:129-137`,
  `:155-163`). OR-dim tones have no tinted fill: fill is `raised`, line is the ink (`theme.ts:283`).
- **Roles:** `action, danger, caution, info, success, suggested, neutral` map one-to-one to tones (`theme.ts:261-275`).
- **Increased contrast:** every ink is mixed towards black or white until 7:1 on every ground; `line` takes `muted`,
  `muted` takes `text` (`theme.ts:235-254`).
- **Category colour is gone:** `categoryTone()` returns slate for everything (`theme.ts:171-173`).

Measured in this session (WCAG relative luminance):

| Pair | Ratio | What it means |
|---|---|---|
| light `surface` on `bg` | 1.09 | a card barely lifts off the page, so borders do the work |
| light `raised` on `bg` | 1.05 | the segmented track almost disappears on the page |
| light `chrome` on `bg` | 1.05 | the bar is a faint band, not a surface |
| light `line` on `surface` | 1.54 | under 3:1; a field's only boundary |
| dark `surface` on `bg` | 1.16 | enough without a border |
| dark `line` on `surface` | 2.13 | bright outlines round every dark card |
| OR-dim `surface` on `bg` | 1.06 | OR-dim does need its lines |
| light `onHero` on `hero` | 11.57 | the petrol panel is safe for text |
| mint `#77DFCB` on `hero` | 7.60 | and for an accent numeral |

Adoption: palette tokens are read as `t.muted` 77 times, `t.text` 71, `t.line` 43, `t.surface` 41, `t.accent` 41,
`t.bg` 11, `t.danger` 10, `t.chrome` 6, `t.raised` 5, `t.hero` 2. `roles(t)` appears 15 times in 13 files; direct
`t.tones.<name>` 19 times in 10 files (slate 11, rose 4, amber 3, teal 1); `tones[tone]` through a prop 22 times in
8 files. The step-4 guard of `04-DESIGN-SYSTEM.md` §9 (no `tones.purple` or `tones.rose` outside `roles`) is not in
`tests/design-tokens.test.ts`; rose is still read directly in 4 places.

### 2.2 Type

- **Font:** the platform system font. No `fontFamily` is set in any Gas 2.0 file; `rg fontFamily` finds only `Menlo`
  for formulas in four v1 files (`app/appstore/references.tsx:672`, `airway.tsx:605`, `calculators.tsx:777`,
  `pediatric.tsx:341`). `expo-font` is a dependency and a config plugin (`package.json:44`, `app.json:53`) but no font
  is loaded and `assets/` holds only `images/`.
- **Scale:** the ten iOS text-style sizes, 11 to 34 (`theme.ts:11-22`). Leading is looser than Apple's for reading
  styles on purpose (16/23 and 13/19 against Apple's 16/21 and 13/18). The comment says titles keep the iOS leading
  (`theme.ts:8`), but `title3` is 20/26 and `body` 17/25 where Apple lists 20/25 and 17/22
  (https://developer.apple.com/design/human-interface-guidelines/typography).
- **Roles:** nine (`theme.ts:34-45`): screenTitle 28/34 700, sectionTitle 20/26 600, cardTitle 17/25 600, body 16/23,
  secondary 13/19, label 12/17 600, numeral 17/25 600 tabular, numeralLarge 22/28 600 tabular, numeralHero 34/41 700
  tabular. Dynamic Type caps per role and an AX1 title drop are built (`theme.ts:52-92`).
- **Weights in use:** 700 (25 style lines), 600 (23), 400 (6), 500 (1). `<Txt bold>` is 700 (`Txt.tsx:142`) and is used
  111 times, so the same kind of label is 600 in a role and 700 through `bold`.
- **Tracking:** one value, `letterSpacing: -0.7` on the screen title (`components/ui/index.tsx:489`).
- **Adoption:** role uses 92 (`textRoles.*` 79, `role=` 13) in 36 files. `<Txt>` uses 585: 328 at the default 16,
  169 at 13, 67 at 15, 12 at 17, 12 at 12, 2 at 11, 1 at 22. `muted` is set on 291 of them. So half of all text nodes
  are grey and the commonest explicit size is 13.
- **`numeralHero` is not drawn.** It is named in `theme.ts:44`, in a comment in `Result.tsx:28` (which draws title1
  28/34 instead) and in a comment in `features/DoseLine.tsx:27`. Today's pace number is `numeralLarge` or `numeral`
  (`features/today/TodayCharts.tsx:108`). The count on a case card is 15 pt, 700, muted (`flow/CaseCard.tsx:151-153`).
- **Tabular figures:** 11 files.

### 2.3 Spacing, radius, borders

- **Spacing:** `space` 2, 4, 8, 12, 16, 20, 24, 28, 36 plus 32, 40, 48 (`theme.ts:94-95`). The screen is padding 20,
  gap 16 (`ui/styles.ts:6-12`); `Heading` adds 12 above (`Heading.tsx:17`). Every block on a screen is therefore 16
  apart, or 28 before a heading. There is no tighter or wider tier.
- **Radius:** badge 8, control 12, card 22, pill 999 (`theme.ts:97`). Literal uses in 2.0 files: 12 (18), 22 (16),
  8 (10), 999 (7).
- **Which radius a container gets is not consistent:** `Card`, `Panel`, `Tile` and `CaseCard` are 22
  (`styles.ts:16`, `clinical.tsx:243`, `:333`, `flow/CaseCard.tsx:115`); `RowGroup`, `Accordion` and `Notice` are 12
  (`Row.tsx:168`, `Appear.tsx:137`). On Log the "Ready to file" card is 22 and the "Logged (139)" fold under it is 12
  (`N/pro_light_default_log.png`).
- **Border widths:** 1 (25), 2 (6), hairline (4), 1.5 (1), 3 (1), 4 (1).
- **Border or fill:** program rule 2 says never both. `Card` draws both (`Card.tsx:31-33` with `styles.ts:13-18`),
  `CaseCard` both unless `grouped` (`flow/CaseCard.tsx:116`), `Tile` both unless `plain` (`clinical.tsx:335`); `Panel`
  and `RowGroup` are fill only. `04-DESIGN-SYSTEM.md` §2.5 itself says a card has a 1-pt border, so the spec and the
  program rule disagree and the code follows each in turn. The same case card is bordered on Today and borderless on
  Plan (`N/pro_light_default_today.png`, `N/pro_light_default_plan.png`).

### 2.4 Elevation and materials

- **Shadow:** one, `0 8 24 rgba(12,18,32,0.12)`, on the toast only (`Toast.tsx:11`, `:108`); dark draws a 1-pt line
  instead. One `elevation:` in `app/(tabs)/_layout.tsx`.
- **Glass:** system only. The iOS tab bar is `NativeTabs` (`shell/NativeShellTabs.ios.tsx`), and the bar buttons get
  the system capsule. `expo-glass-effect` is in `node_modules` only because `expo-router` depends on it
  (`node_modules/expo-router/package.json:286`); nothing imports it, and ledger row Y-11e (custom Liquid Glass) is
  marked moved to 2.x.
- **Custom bar background:** `headerStyle: { backgroundColor: t.chrome }` (`ui/MotionStack.tsx:35`). On iOS this
  shows as a pale band above the title on every screen that has a bar, ending about 114 pt from the top of the screen
  with the status bar included (`N/pro_light_default_plan.png`, top 340 px of 2622 at 3x).
- **Pinned footer:** a surface slab with a top hairline (`components/ui/index.tsx:503-516`), not the floating bar of
  `04` §2.5. With the floating tab bar it reads as two stacked bars (`N/pro_light_default_log.png`).
- **No blur, no gradient** outside one SVG illustration (`ui/PlanArt.tsx:26-33`).

### 2.5 Icons

- **Two maps.** `iconMap` (`ui/Icon.tsx:63-106`, 42 names) pairs an SF Symbol with a Lucide fallback and is drawn by
  `<Icon>`: SF on iOS, Lucide on the web. `symbols` (`ui/clinical.tsx:49-78`, 24 names) is Lucide only and is drawn by
  `Badge`, `IconBox`, `SymbolGlyph`, `Panel` and `Tile`.
- **So an iPhone screen mixes families.** `<Icon>` has 25 uses in 17 files (rows, chips, checks, empty states).
  33 files import Lucide components from `ui/icons` and draw them directly on iOS too: the header gear and feedback
  (`components/ui/index.tsx:389`, `:413`), the search glass (`clinical.tsx:491`), panel and tile chevrons
  (`clinical.tsx:229`, `:350`), every panel header glyph (`clinical.tsx:128`). The tab bar under them is SF Symbols.
  Visible in `N/pro_dark_default_library-drug-1.png`: Lucide pill and gear above an SF tab bar.
- **Sizes:** `<Icon>` defaults to 20, with 13, 14, 18, 24, 28 passed; direct Lucide sizes include 14, 17, 19, 20, 22,
  23. Stroke widths 2 (30 uses), 1.8 (4), 2.5 (4), 3 (2). SF weight is fixed at regular, monochrome
  (`Symbol.ios.tsx:20-21`).
- **Meaning mismatches between the maps:** `caution` is a circle in `symbols` (`clinical.tsx:62`) and a triangle in
  `iconMap` (`Icon.tsx:88`); `airway` is a stethoscope in both (`Icon.tsx:76`), where `04` §2.6 asked for lungs; the
  calculator is the ƒ symbol on iOS and a calculator on the web (`Icon.tsx:67`).
- **Tab bar:** Plan and Library swap to the fill variant when selected; Today (`calendar`) and Log
  (`square.and.pencil`) do not (`NativeShellTabs.ios.tsx:108-141`). Apple: "an iOS tab bar prefers the fill variant"
  (https://developer.apple.com/design/human-interface-guidelines/sf-symbols).

### 2.6 Motion tokens

`metrics.motion`: press 90, settle 160, expand 200, fill 240, stagger 60, fold delay 600 ms (`theme.ts:110`).
`Animated.timing` in 6 files; no `Animated.spring`; no Reanimated import. `PressableScale` (opacity and optional 3%
shrink) has 11 uses; `Button` draws its own opacity press (`Button.tsx:173`).

### 2.7 Kit components and adoption

Files that use each component (catalogue excluded), then total uses.

| Component | Route files | Feature files | Kit files | Uses | Note |
|---|---|---|---|---|---|
| `Txt` | 24 | 74 | 10 | 585 | |
| `Button` | 22 | 66 | 8 | 286 | |
| `Notice` | 20 | 46 | 2 | 135 | the most used container |
| `AsyncButton` | 15 | 32 | 0 | 129 | |
| `Field` | 14 | 25 | 1 | 88 | |
| `Choice` | 12 | 20 | 0 | 82 | |
| `Card` | 8 | 24 | 2 | 63 | border and fill |
| `Screen` | 28 | 6 | 0 | 60 | |
| `Heading` | 14 | 17 | 1 | 60 | |
| `Panel` | 8 | 9 | 0 | 44 | tinted header band |
| `Row` / `RowGroup` | 8 / 8 | 13 / 11 | 2 / 2 | 43 / 35 | the grouped list |
| `Check` | 8 | 10 | 0 | 29 | |
| `Accordion` | 5 | 9 | 1 | 27 | |
| `Icon` | 3 | 3 | 11 | 25 | |
| `CitationPanel` | 8 | 6 | 0 | 18 | |
| `Appear` | 2 | 4 | 6 | 16 | |
| `Toast` | 2 | 6 | 0 | 12 | |
| `ScreenFooter` | 4 | 6 | 1 | 12 | |
| `PanelRows` | 5 | 3 | 0 | 12 | |
| `PressableScale` | 2 | 1 | 7 | 11 | |
| `SymbolGlyph` / `IconBox` | 2 / 0 | 4 / 1 | 1 / 1 | 11 / 10 | Lucide on iOS |
| `Skeleton` | 4 | 1 | 0 | 10 | three grey bars |
| `Badge` / `Tile` | 2 / 1 | 4 / 1 | 0 | 8 / 8 | |
| `CaseCard` | 3 | 2 | 0 | 6 | |
| `MotionStack` | 6 | 0 | 0 | 6 | |
| `EmptyState` | 4 | 1 | 0 | 5 | |
| `NumberChip`, `ToolChip`, `QuestionCard`, `StatusRow`, `SwipeRow`, `Progress`, `CloseMessage` | | | | 3 each | |
| `Chip`, `Segmented`, `Rail`, `Grid` | | | | 2 each | |
| `Result`, `InfoSheet`, `AdaptiveSlider`, `PlanArt`, `CaseDateBanner`, `SearchField`, `TodoItem`, `ChecklistSection`, `LogConfirmCard`, `Assemble` | | | | 1 each | |
| **`EvidenceBadge`, `DeepDive`** | 0 | 0 | 0 | **0** | catalogue only, as on 17 Dec |

Program §3 said on 17 Dec that Flowline was about one third adopted. On 24 Dec `roles()` is in 13 files and
`CaseCard` on 3 routes, but `EvidenceBadge` and `DeepDive` are still catalogue-only and `NumberChip` has 3 uses.

### 2.8 Leftovers of the old palette

- `constants/colors.ts` (the v1 fixed dark palette, `#00E5B0` accent) has one importer:
  `content/appstore/acgmeRequirements.v1.ts`. That file is v1 content kept verbatim (D-12), so the import stays.
- The six v1 screens read colour through `useLegacyStyles` (7 files) and `legacyColorsFor` (`constants/legacyPalette.ts:44-77`),
  which resolves v1 names to 2.0 tokens. `v1HexToLegacy` maps 9 v1 hex values (`legacyPalette.ts:83-93`).
- v1 files keep their own literals: radius 12 (34 uses) and 8 (20), border widths 1, 2, 1.5, 4, uppercase with
  letter-spacing 0.3 to 1 (11 uses), Menlo for formulas. They are on the token grid but not on the kit.
- Raw hex in 2.0 code: 9 values, all in `features/BlockImages.tsx`. Raw `rgba`: 2 (`features/CaseEditorSheet.tsx`
  scrim, `ui/Toast.tsx` shadow).
- The v1 crisis list still shows "GO" buttons, rose icon tiles and a 4-pt rose leading edge on every card
  (`W/appstore-crisis__promax__dark.png`): a third card style beside 2.0's two.

### 2.9 Inconsistencies, numbered

| # | What | Evidence |
|---|---|---|
| I-1 | Containers: border and fill on some, fill only on others; the same case card differs by tab | §2.3; PNGs 1 and 11 |
| I-2 | Container radius 22 or 12 with no rule | §2.3; PNG 7 |
| I-3 | Three section-header styles: `Heading` 20/600 ("Checklist (0/19)"), bold 17 ("Shortcuts", "Ready to file (1)"), muted 13 regular ("Tomorrow", "Get ready") | PNGs 3, 7, 11 |
| I-4 | Two icon families on one iPhone screen | §2.5; PNG 4 |
| I-5 | Disclosure chevrons at 17, 20 and about 24 pt, regular weight, larger than the row text's x-height | `clinical.tsx:229`, `:350`; PNGs 7, 11 |
| I-6 | Weights 600 and 700 for the same job | §2.2 |
| I-7 | Today's charts are teal, Progress bars slate, the year view slate squares on dashes; bar corners 2, about 12 and 8 pt | `TodayCharts.tsx:49`, `:87-88`; `clinical.tsx:385-457`; PNGs 1, 10, 22, 24 |
| I-8 | Today has no bar; Plan, Log and pushed pages start under a chrome band that ends about 114 pt from the top of the screen (status bar included); on Plan the title sits at about 150 pt and the first content at about 183 pt | `components/ui/index.tsx:300-305`; PNGs 1, 11 |
| I-9 | Bar right group puts the gear and the "Crisis" text pill in one glass capsule, a pill inside a pill with two outlines | PNGs 7, 4. Apple: "don't mix text and icons across items that share a background" (https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) |
| I-10 | Crisis entry has four looks: subtle rose pill in the bar, rose chip on Today, outlined on OR, solid red in the capture sheet | PNGs 1, 6, 7, 14 |
| I-11 | On Today the capture bar, "Repeat last", Search and "Preferences, backups & about" are four near-identical outlined rounded rectangles | PNG 1. Program anti-pattern: "a control that looks like every other control" |
| I-12 | Amber `Notice` carries scope notes, not cautions, and is the loudest block on tool and crisis pages | PNGs 8, 9 |
| I-13 | The rail at 0 progress is an empty grey bar; it reads as a quote mark, not as an instrument | PNGs 1, 7, 11 |
| I-14 | Rail geometry differs from the spec: `04` §2.5 says inset 0 inside the card's corner clip, radius 2; built as a floating pill inside the padding | `flow/Rail.tsx:28-36` |
| I-15 | The Log tab badge is the system red; red means crisis or destructive only (D-60) | `NativeShellTabs.ios.tsx:136-138`; PNG 7 |
| I-16 | `Panel` header is a slate band with a slate icon tile; every reference page opens with the same grey strip | `clinical.tsx:232-238`; PNGs 4, 12, 16, 21 |
| I-17 | Secondary buttons are white with a grey line; `04` §4 specifies a tinted teal fill with teal text | `Button.tsx:107-126` |
| I-18 | `Skeleton` is three bars; `04` §5.11 asks for the real layout's shape | `Skeleton.tsx:6-41` |

---

## 3. Why it reads clean but generic

Judged from the screenshots, as a design director would in a review.

**1. Everything is the same object.** White rounded rectangle, 1-pt blue-grey line, 16 pt of padding, 16 pt to the
next one. On Today that describes the capture bar, the case card, Repeat last, Pace, This week, Search and
Preferences (PNG 1). A case, a number, a search field and a settings link have the same silhouette, so the eye gets
no ranking and the screen reads as a form. The 17 Dec baseline (PNG 23) and the 22 Dec screen differ in order and
count, not in kind.

**2. Depth is one step of 1.09:1.** With nothing floating and nothing recessed, the hairline is the only separator,
and hairlines round everything is the look of a wireframe. In dark the line is 2.13:1 on the card, so the wireframe
gets brighter (PNG 2).

**3. Numbers are not yet the heroes.** Rule 3 asks for it. On the drug page it is delivered and is the best-looking
screen in the app: "2–2.5 mg/kg IV" in a large numeral with a light unit (PNG 4). Everywhere else numbers are small:
"0/19" is 15 pt muted, "87%" is 22 pt beside a 36-pt ring, Progress counts are 17 pt at the far right of a row with
three lines of 13-pt grey under them (PNGs 1, 22). `numeralHero` is drawn nowhere.

**4. The type has no second voice.** One face, sizes 28, 20, 17, 16, 13. 17 and 16 are one point apart, so the middle
of every screen is one grey-blue texture: 291 muted text nodes, 169 at 13 pt. A premium product usually has one more
typographic idea than the default: a display cut, a numeral style, a consistent small label.

**5. Three shape languages meet.** System chrome is capsules (Back, the bar group, the tab bar). Gas controls are
12-pt rounded rectangles. Gas containers are 22-pt. The 12-pt buttons are the web-looking ones, and they sit directly
against iOS 26 capsules (PNG 3: capsule Back and Crisis, pill tool chips, 12-pt segmented, 12-pt primary).

**6. The chrome is not quite native.** A custom-coloured bar band, a pill inside the glass capsule, a white footer
slab over a floating tab bar, Lucide glyphs in the bar. Each is small. Together they are what a resident feels as
"an app made with a toolkit" without being able to say why. Apple's guidance is to "reduce your use of custom
backgrounds in controls and navigation elements" (https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass).

**7. The grey icon tile.** After D-60 every category is slate, which is right. But the tile it leaves behind, a pale
grey square with a thin outline glyph, now carries no information and appears on every panel header and four Library
tiles (PNGs 5, 12, 21). It is the single most template-looking element.

**8. The signature is there but silent.** The rail is the one idea no other app has, and at zero it is an empty grey
line (I-13). The petrol panel with the anesthesia machine drawing (PNG 11) is the only moment that looks like Gas and
nobody else, and it appears once.

**9. Amber is loud where nothing is wrong.** The first thing on Apfel and on the MH protocol is a large amber block
that is a scope note (PNGs 8, 9). It spends the caution colour on context and pushes the content down.

What is already good and should be kept: the palette's temperature (cool paper, navy ink, one deep teal), the
drug-page numerals, the grouped rows on Plan and Tools, OR-dim (PNG 6 looks like nothing else on the App Store), the
Dynamic Type work (PNG 13 holds at the largest size), and the discipline of the token guards.

---

## 4. Flowline 2: the tightened system

Principle, unchanged from `04` §1: **Gas is a calm instrument.** What changes is that the instrument becomes visible.
An anesthesia machine has a matte body, one dark display with luminous numerals, and a flow tube with a float.
Flowline 2 gives each of those a token: paper surfaces without outlines, an instrument panel, instrument numerals,
and the flow tube.

Nothing below changes a colour's meaning, a surface budget, where Crisis sits, what a drug page shows, or any
content. Everything is style in the kit, so the D-12 screens can follow by the Y-13 route (style only, parity test
unchanged).

### 4.1 Type scale and numerals

Keep the ten sizes and the system face. Add a numeral voice and close the gaps.

| Role | Size / leading | Weight | Face | Tracking | Change |
|---|---|---|---|---|---|
| `screenTitle` | 28 / 34 | 700 | system | −0.6 | tracking becomes a token (was a literal −0.7) |
| `sectionTitle` | 20 / 26 | 600 | system | 0 | unchanged |
| `groupLabel` (new) | 13 / 19 | 600 | system | 0 | the label over a grouped list; replaces bold-17 and regular-13 headers (I-3) |
| `cardTitle` | 17 / 25 | 600 | system | 0 | unchanged |
| `body` | 16 / 23 | 400 | system | 0 | unchanged |
| `secondary` | 13 / 19 | 400 | system | 0 | unchanged; at most one per row |
| `label` | 12 / 17 | 600 | system | 0 | unchanged |
| `numeral` | 17 / 25 | 600 | **rounded**, tabular | 0 | face |
| `numeralLarge` | 22 / 28 | 600 | **rounded**, tabular | 0 | face |
| `numeralHero` | 34 / 41 | 700 | **rounded**, tabular | −0.5 | face; finally used |
| `unit` (new, was a convention) | the body size | 400 | system, `muted` | 0 | named so screens stop restyling it |

- **Rounded numerals.** `fontFamily: "ui-rounded"` maps to the system's rounded design in the installed React Native
  (`node_modules/react-native/ReactCommon/react/renderer/textlayoutmanager/platform/ios/react/renderer/textlayoutmanager/RCTFontUtils.mm:381`).
  No font file, no `expo-font` call, no native module. `04` §2.4 already lists it as "an option to try on a device".
  Apple describes the rounded variants as a way "to provide an alternative typographic voice"
  (https://developer.apple.com/design/human-interface-guidelines/typography). On the web export the name falls back
  to the system face in Chromium (not verified), so gates see today's widths.
- **Not verified:** whether SF Rounded's digit widths equal SF Pro's. The dose line-break code (`useDoseRoom`,
  `openDoses`, `Txt.tsx:57-60`) is tuned to measured widths, so phase the change: first counts, results and charts
  (the 11 tabular files of §2.2 less `DoseLine`), then dose numerals after a simulator pass at AX5.
- **Fraction style for counts.** "0/19" becomes `0` in `numeral`, text colour, then `/19` in `unit`. The done part
  is the number; the total is context. Applies to `CaseCard`, `ChecklistSection`, `Progress`.
- **Where `numeralHero` goes:** a calculator result (`Result.tsx`), the pace percentage on Progress, the count at
  the top of Weekly review. One per screen.
- **Weights:** 400 and 600 everywhere; 700 only for `screenTitle` and `numeralHero`. `<Txt bold>` becomes 600
  (111 uses get slightly narrower, so nothing can overflow that fits today). The one 500 goes.
- **Grey budget:** a row or card shows at most one `muted` line. This is a review rule for builders, not a token.
- **Leave the leading alone.** Tightening 16/23 to Apple's 16/21 would move every page's height and the AX layouts
  for little visible gain.

### 4.2 Colour: values that move, meanings that do not

| Token | Now | Proposed | Why | Checked |
|---|---|---|---|---|
| light `bg` | `#F3F5FA` | `#EEF1F6` | surface on page 1.09 → 1.13, so cards hold without a line | text 13.51, muted 5.62, accent 5.49, rose ink 5.64, amber 5.99, purple 6.11 on it |
| light `raised` | `#EAF0F8` | `#E2E8F1` | a track that shows on the page (1.05 → 1.09) and under a white segment (1.23) | muted 5.16, text 12.42 on it |
| `separator` (new) | uses `line` | light `#E1E6EE`, dark `#2A3852`, OR-dim `#3A3A36` | a hairline inside a surface; quieter than a boundary | 1.25 and 1.37 on surface: decoration only |
| `outline` (new) | uses `line` | light `#7C8BA3`, dark `#6B7FA0`, OR-dim `#6E675A` | the boundary of a text field, the one place the line is the only cue | 3.45 on white, 3.05 on new bg, 3.96 on dark surface, 3.41 on OR-dim surface (WCAG 2.2 SC 1.4.11 asks 3:1) |
| `floating` (new) | none | light `surface` plus shadow; dark `#2A3A56`; OR-dim `raised` plus 1-pt `line` | toasts, the floating primary, menus | dark: text 10.47, muted 6.12, mint 7.18 on it |
| dark `accentFill` (new) | filled buttons use `accent` `#77DFCB` | `#3CC4AE`, on-colour `#04211E` | a full-width mint slab glows in the dark (PNG 10); text and icons keep `#77DFCB` | on-colour 7.81; fill on bg 8.64 |
| `line` | `#C8D1DF` / `#435570` | kept, but only for control borders in increased contrast and OR-dim | see §4.3 | |

- Every moved value must go through the existing contrast suite in all four schemes before it lands; the ratios
  above are this session's arithmetic, not the suite's.
- Purple and rose are untouched. `hero`, `onHero`, `heroMuted` are untouched and get a job (§4.3).
- Teal's uses get narrower, which strengthens D-60: charts stop being teal except for "now" (§4.7).
- Add the guard `04` §9 step 4 promised: no `tones.purple` or `tones.rose` outside `roles()`.

### 4.3 Surface and depth model

Four kinds of surface. Each has one look and a rule for when.

| Surface | When | Look | Token |
|---|---|---|---|
| **Paper** (card or grouped list) | Content. A **grouped list** for two or more like rows that navigate or set something; a **card** for one object with an identity (a case, a chart, a result, a dose block) | `surface` fill, **no border**, radius 22, padding 16; rows 48 min with `separator` hairlines inset to the text | e1 |
| **Well** | A control's track or a recessed field: segmented track, search field, progress track, skeleton | `raised` fill, no border | e2 |
| **Instrument panel** | The one focal object of a screen, when it is a number or a state: the next case on Today, pace on Progress, a tool's result, "Start a case" on Plan | `hero` fill, `onHero` text, mint or white rounded numerals, radius 22, no border; **at most one per screen; never clinical prose, never on a crisis page** | panel |
| **Floating** | Things over content: toast, the pinned primary, menus, sheets | light: `surface` plus `0 1 2 rgba(12,18,32,0.08)` and the existing `0 8 24 rgba(12,18,32,0.12)`; dark: the `floating` fill, no shadow, no line | e3 |
| **Glass** | System chrome only: tab bar, bar buttons, sheet edges | whatever iOS draws; Gas sets no bar background | none |

Rules:

1. **A container is a fill. A control may have a line. Never both on one element.** This settles the conflict between
   `04` §2.5 and program rule 2 in favour of the rule. `Card`, `CaseCard` and `Tile` lose their border in light and
   dark.
2. **Increased contrast and OR-dim put the line back** on containers (1 pt, `line`). In OR-dim the fills are 1.06
   apart, so the line is needed; with Increase Contrast it matches what iOS does.
3. **No surface inside a surface of the same kind.** Inside paper, use a well or a hairline.
4. **`Panel` loses its tinted header band and icon tile** (I-16). A reference section is a `groupLabel` or
   `sectionTitle` over paper, with the section glyph inline at 20 pt in text ink. D-86 is untouched: nothing folds
   that does not fold today.
5. **Glass stays the system's.** Apple: "Don't use Liquid Glass in the content layer" and "Use Liquid Glass effects
   sparingly" (https://developer.apple.com/design/human-interface-guidelines/materials). Custom glass would also make
   `expo-glass-effect` a direct dependency: **needs owner decision: D-97** (and ledger Y-11e moved it to 2.x). Not
   recommended.
6. **The bar has no custom background.** Remove `headerStyle.backgroundColor` (`ui/MotionStack.tsx:35`) so the
   system draws its own edge. How the content inset and the scroll-edge effect behave with react-native-screens 4.31
   is **not verified** and needs a simulator spike before the unit is sized.
7. **The pinned footer floats.** One capsule primary with the floating shadow, 12 pt above the tab bar, the page
   scrolling under it, with a 24-pt fade of `bg` above it drawn with `react-native-svg`'s gradient (already a
   dependency, already used in `PlanArt.tsx`). No slab, no hairline.

### 4.4 Radius and spacing rhythm

Radius: the four values stay, so the token test stays green. What changes is the assignment.

| Thing | Radius | Was |
|---|---|---|
| Every container: card, grouped list, fold, notice, tile, panel, sheet top | 22 | 22 or 12 |
| A one-line control: button, chip, search field, segmented | pill | 12 |
| A control that wraps, and every text field | 12 | 12 |
| A mark: badge, checkbox, chart bar cap, inner segment | 8 | 8 |

- `Chip` already drops from pill to 12 when it wraps (`Chip.tsx:61`); `Button` takes the same rule. Buttons then
  speak the same shape as the iOS 26 chrome beside them.
- Add `borderCurve: "continuous"` to containers and controls on iOS for the system's corner shape. It is a React
  Native style prop and is ignored on the web; confirm on the simulator (**not verified** here).
- Apple's note that "sections have an increased corner radius to match the curvature of controls"
  (https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass) supports one container radius.

Spacing: the grid stays. Name four vertical tiers so a screen has a rhythm instead of an even 16.

| Token | Value | Between |
|---|---|---|
| `stack.tight` | 8 | a label and its group; a title and its glance line |
| `stack.related` | 12 | objects in one group (two cards, a card and its strip) |
| `stack.block` | 16 | unrelated blocks in one section (today's only tier) |
| `stack.section` | 32 | sections |

- Build it as one kit component, `Section` (optional `groupLabel`, children, the tier spacing), so screens stop
  placing headings by hand. `Screen` keeps gap 16; `Section` adds the rest.
- Page margin 20, card padding 16, row padding 16 and 8, minimum row 48 and 64 in glove mode: unchanged.

### 4.5 Controls: stop looking like cards

| Control | Look | Was |
|---|---|---|
| Primary (one per screen) | `accent` fill (dark: `accentFill`), on-colour text 17/600, capsule, 52 pt | 12-pt rectangle, 48 pt |
| Secondary action | teal `fill` with teal `ink`, capsule, 48 pt, no line (`04` §4) | white with grey line |
| Navigation ("Preferences, backups & about", "Open the case log") | a row in a grouped list with a disclosure chevron | a full-width outlined button |
| Tertiary | plain teal text | unchanged |
| Text field | `surface`, 1-pt `outline`, radius 12; focus 2-pt `accent` | 1-pt `line` at 1.54:1 |
| Search | a well: `raised` fill, capsule, no line, magnifier leading | outlined field identical to a button |
| Capture bar (Today) | reads as an input: placeholder-weight text, a leading glyph, and the paste glyph trailing; keeps its teal line because it is the screen's action | bold label in an outlined box |
| Choice chip | outlined capsule; selected is teal `fill` with a 2-pt `accent` line and a tick | 12-pt rectangle |
| Crisis | one family: rose `fill`, rose `ink`, shield glyph and the word, capsule; solid `danger` only for a destructive confirm | four looks (I-10) |

`FilledButtons` (`ui/theme.tsx:55`) and the OR tab's focal outline keep working: they change which of these a button
draws, not the shapes. D-74 is untouched: this restyles the Crisis control where it already is.

### 4.6 Icon rules

1. **One family per platform.** On iOS every glyph is an SF Symbol; on the web every glyph is Lucide. Fold `symbols`
   (`clinical.tsx:49-78`) into `iconMap` and draw `Badge`, `IconBox`, `SymbolGlyph`, `Panel`, `Tile`, the header gear
   and the search glass through `<Icon>`. Guard: a test that fails when a file outside `ui/Icon.tsx` and `ui/icons.ts`
   renders a Lucide component.
2. **Four sizes:** 16 beside 13-to-16-pt text, 20 in rows, 24 in headers and empty states, 28 in the tab bar.
   Every other literal goes.
3. **Weight follows the text.** SF: regular at 20 and 24, medium at 16 or beside 600 text (`expo-symbols` accepts a
   weight per symbol, `node_modules/expo-symbols/build/SymbolModule.types.d.ts:81`). Lucide: stroke 1.75 at 20 and 24,
   2 at 16. Apple frames this as "precise weight matching between symbols and adjacent text"
   (https://developer.apple.com/design/human-interface-guidelines/sf-symbols).
4. **Disclosure chevron:** 14 pt, semibold, `muted`. One spec for rows, tiles, folds and strips (I-5).
5. **Outline in content, fill in the tab bar when selected.** Give Today and Log their fill pairs.
6. **Colour:** `muted` for a leading row glyph, text ink for a section glyph, a role's ink only with the role's word.
   Never teal on a glyph that is not tappable.
7. **One name, one picture.** Settle `caution` (triangle) against `owed` (circle) and use each for one thing; pick
   lungs or wind for airway and keep the stethoscope for assessment; decide whether the calculator is ƒ or a
   calculator and use the same on both platforms.
8. **The icon tile** survives in two places only: the four Library root tiles (44 pt, hierarchical rendering on iOS,
   which `expo-symbols` supports at `SymbolModule.types.d.ts:180`) and `EmptyState`.
9. **No symbol animation on crisis pages; elsewhere at most a single replace on a state change.** Apple: "Apply
   symbol animations judiciously" (same SF Symbols page).

### 4.7 Charts: one grammar

Today each chart has its own marks (I-7). One set of rules:

| Part | Spec |
|---|---|
| Ink | marks in slate ink (`tones.slate.ink`); track in `raised`; **teal marks "now" only** (today's bar, the arc of the current pace, the float) |
| Bars | width 60% of the band, top corners 3 pt, square base; a zero day is a 2-pt tick in `separator` |
| Ring | 44 pt with a 5-pt stroke on Today (36 and 4 now, `TodayCharts.tsx:24-25`); 120 pt with a 10-pt stroke and `numeralHero` in the centre on Progress; round caps |
| Linear progress | 6 pt tall, radius 3; the part ACGME gave stays outlined (`clinical.tsx:455`); **new: an "expected by today" tick**, 2 by 12 pt in text ink |
| Numbers | numeral roles, rounded and tabular; the value first, the unit or total in `unit` |
| Labels | `label` 12/17 `muted`; weekday initials; no gridlines; one baseline |
| Words | one headline line over every chart saying what it shows now; values in the accessibility label |
| Motion | marks grow once over `fill` (240 ms); nothing loops; Reduce Motion is instant |
| Sizes | spark 28 pt tall, standard 96, full 160 |

- The expected tick turns Progress's three grey lines per requirement ("Behind by 3 (expected 10 by today) · forecast
  14 at this rate · …", PNG 22) into a picture, with the sentence kept as one line and in the spoken label.
- Apple: "Aid comprehension by adding descriptive text to the chart", "Make every chart in your app accessible" and
  "Prefer consistency across multiple charts"
  (https://developer.apple.com/design/human-interface-guidelines/charting-data).
- Charts stay hand-drawn in `react-native-svg`. No chart library.

### 4.8 Illustration and data-art

- **One hand.** `PlanArt` (`ui/PlanArt.tsx`) sets the style: flat shapes, the petrol, mint and ice of the hero
  palette, one amber spark, no people, no readings. Draw four more in it: no case yet, nothing to file, no results,
  offline. Each is an original SVG component reading palette tokens, with a credits entry "original to Gas" (D-10).
- **Where:** empty states, onboarding, the Plan panel. Never on a crisis page, a drug page or a calculator.
- **Skeletons take the layout's shape** (I-18): a tube, a title bar, two lines for a case card; rows with hairlines
  for a list. Still static.
- **Data-art:** the year view (PNG 24) is the natural keepsake. Draw it as twelve flow tubes, one per month, in the
  chart grammar. It is the one place a resident might screenshot Gas.

### 4.9 Dark elevation and OR-dim

| Level | Light | Dark | OR-dim |
|---|---|---|---|
| e0 page | `#EEF1F6` | `#0C1220` | `#050607` |
| e1 paper | `#FFFFFF` | `#172134` | `#0E1012` plus 1-pt `line` |
| e2 well | `#E2E8F1` | `#202E46` | `#16191C` |
| e3 floating | white plus shadow | `#2A3A56` | `#16191C` plus 1-pt `line` |
| panel | `#163A4A` | `#183B4B` (1.35 on paper, 1.57 on page) | `#16191C` plus 1-pt accent line |

- In dark, lighter means nearer. No outlines on containers, hairlines in `separator`. The bright 2.13:1 frames of
  PNG 2 go.
- Filled primaries use `accentFill` in dark.
- OR-dim keeps its rule of no tinted fills (`theme.ts:283`), and keeps lines because its fills are too close to work
  alone. Crisis keeps its full red there, as `04` §5.10 says.
- Increased contrast: `increasedContrast()` is unchanged; add `separator → line` and `outline → text` to it.

### 4.10 The signature: the flow tube

The rail becomes legible as an instrument.

| Part | Spec |
|---|---|
| Tube | 6 pt wide (4 now), radius 3, `raised` track, full height of the object, 12 pt from the leading edge |
| Fill | the role's ink below the float (`action` teal by default; the `role` and `full` props at `Rail.tsx:15-16` already let a filed case draw whole in its own colour) |
| Float | a 10-pt disc in the role's ink with a 2-pt ring in the surface colour, centred on the tube at the fill's top. **At zero it rests at the bottom**, so an untouched case shows a teal bead in a tube, not a grey line |
| Motion | the float rises over `fill` (240 ms, ease-out) with one small settle; Animated only; nothing loops; Reduce Motion is instant; no haptic per item |
| Horizontal form | the linear progress of §4.7 is the same object on its side, with the expected tick |
| Accessibility | decorative, as now (`Rail.tsx:28-30`); the count is in the text and the spoken label |

Where it appears, and nowhere else: case cards, checklist sections, Progress requirements (horizontal), the year view,
empty-state art, and the launch screen. Whether the app icon should carry it is for the owner (the icon was not looked
at; **not verified**).

The three signatures together: a **tube** with a float, **numerals** in a rounded instrument face, one petrol
**panel**. A screenshot of Today with all three cannot be mistaken for another app.

### 4.11 Motion and touch

- One press behaviour for every pressable: `PressableScale` (opacity 0.75 over 90 ms; the 3% shrink for cards and
  rows only). `Button`, `Tile` and `Panel` headers draw their own today (`Button.tsx:173`, `clinical.tsx:339`, `:256`).
- Add one token, `settleSpring`, for the float and for a sheet's content arriving. React Native's `Animated.spring`
  is available without Reanimated; a single spring does not loop.
- Crisis pages: no change. No haptics, no entrance motion.

---

## 5. Recommendations, ranked

Effort: S is under half a session, M about one unit, L more than one. All are style-only unless marked.

| # | Recommendation | Effort | Risk | Decision needed |
|---|---|---|---|---|
| 1 | **Surface model:** containers are a fill with no border (light, dark), one container radius 22, the line returns in increased contrast and OR-dim; move light `bg` and `raised` (§4.2, §4.3) | M | Every screenshot baseline changes; contrast suite must be re-run in four schemes | Confirms rule 2 over `04` §2.5 |
| 2 | **Instrument numerals:** `ui-rounded` tabular on the numeral roles; fraction counts; draw `numeralHero` on results, Progress and Weekly review. Phase 1 without dose lines (§4.1) | M | Digit widths against the dose line-break code; web gates see the fallback face | Owner: rounded on doses, yes or no, after a device look |
| 3 | **One icon family per platform:** fold `symbols` into `iconMap`, draw everything through `<Icon>`, four sizes, chevron spec, fill pairs in the tab bar, guard test (§4.6) | M | SF names must exist at iOS 16.4 (the existing catalogue test covers it) | None |
| 4 | **Controls stop looking like cards:** capsule buttons, tinted secondary, navigation as rows, search as a well, capture bar as an input, 3:1 field outline (§4.5) | M | Button height 48 → 52 for the primary moves footers; glove mode sizes re-checked | None |
| 5 | **Native chrome:** no custom bar background; Crisis not a pill inside the capsule; consistent top of tab roots (§4.3 rules 6, I-8, I-9) | M, after an S spike | react-native-screens behaviour on iOS 26 not verified | None |
| 6 | **Flow tube:** the rail with a float, visible at zero, with the horizontal form (§4.10) | S to M | Collapsed-section height bug history (`Rail.tsx:39-41`) | None |
| 7 | **Instrument panel as a system surface:** tokens, the one-per-screen rule, first on Plan (exists), a tool result and Progress pace (§4.3) | M | Using it on Today changes which object is focal | Owner: is Today's focal object the next case or the capture bar |
| 8 | **Section rhythm:** `Section` component, `groupLabel` role, four spacing tiers; three header styles become two (§4.4) | M | Page heights move; surface budgets count words and controls, so they should not | None (D-61 untouched) |
| 9 | **Chart grammar:** one mark style, teal for "now" only, the expected tick on Progress, ring sizes, headline and labels (§4.7) | M | The expected tick needs the pace arithmetic exposed as a number | None |
| 10 | **Floating footer:** one capsule primary with the floating shadow instead of the slab (§4.3 rule 7) | S to M | Keyboard and reveal logic lives in `Screen` (`components/ui/index.tsx:502-520`) | None |
| 11 | **Weight discipline:** 400 and 600; 700 for the screen title and hero numerals; `Txt bold` to 600 | S | Low | None |
| 12 | **Finish the text roles:** replace raw `<Txt size>` (263 uses) with roles; guard that a route file passes no raw size | L, mechanical | Low per file; many files | None |
| 13 | **`Panel` without the band and tile** (44 uses) (§4.3 rule 4) | M | Reference pages are the D-86 pages: check nothing moves behind a fold | None |
| 14 | **Dark elevation:** `separator`, `outline`, `floating`, `accentFill` (§4.9) | S, with 1 | Contrast suite | None |
| 15 | **Notice roles:** scope notes in neutral; amber only for a caution; smaller on tool and crisis tops (I-12) | S | Crisis pages keep their pinned safety strings: restyle only, and only where the text is not a pinned caution | Owner if any pinned string would change colour |
| 16 | **One Crisis control family** (I-10) | S | Must stay the same size and place (D-74) | None |
| 17 | **Illustration set and shaped skeletons** (§4.8) | M | Licence entry per drawing (D-10) | None |
| 18 | **Adopt or retire the orphans:** `EvidenceBadge` and `DeepDive` (0 uses), `Result` (1), `Chip` and `Segmented` (2): put them on screens or take them out of the kit and the catalogue | S | Low | None |
| 19 | **Continuous corners** on iOS (`borderCurve`) | S | Not verified on this React Native version's views | None |
| 20 | **Log badge colour and the v1 card style:** badge in teal or ink if the native tabs allow it; v1 crisis cards take the paper look by the Y-13 route | S | Badge API not verified; v1 is style only (D-12) | **D-60** if the badge must stay red |

Suggested build order: 1 and 14 together, then 11, 2, 3, 4, then 5 and 10, then 6, 9, 7, 8, then the rest. 1 first
because every later screenshot depends on it.

### Guards to add with the work

| Guard | Catches |
|---|---|
| No `borderWidth` on a kit container outside increased contrast and OR-dim | I-1 returning |
| No Lucide component rendered outside `ui/Icon.tsx` | I-4 |
| No `tones.purple` or `tones.rose` outside `roles()` | D-60 drift |
| Font weights limited to 400, 600, 700 | I-6 |
| No raw `size=` on `<Txt>` in route files | role adoption |
| At most one instrument panel per route file | panel overuse |
| Every `iconMap` size is one of 16, 20, 24, 28 | icon sizes |
| Catalogue shows every surface in light, dark, OR-dim and increased contrast | the model itself |

---

## 6. What was not verified

- Preferences was not seen (the only shots show the Touch ID prompt).
- Nothing here was seen on a phone. Rounded digit widths, `borderCurve`, the bar without a custom background and the
  native tab badge colour all need the simulator.
- Whether Chromium falls back cleanly for `ui-rounded` in the web gates.
- The proposed colour values were checked by arithmetic for the pairs listed, not by the repository's contrast suite.
- The app icon and launch screen were not looked at.
- Android was not considered; the task and the screenshots are iOS and web.
- No ledger row numbers are proposed; the ledger was not read whole, by instruction.

## 7. Open questions for the owner

1. **Rounded numerals on dose lines.** Yes after a device look, or counts and results only? If nothing is decided:
   counts, results and charts only.
2. **Today's focal object.** If the instrument panel is used on Today, it holds the next case and the capture bar
   becomes an input above it. If nothing is decided: the panel stays off Today.
3. **Log tab badge.** It is red today, and D-60 keeps red for crisis and destructive. Recolour it if the native tabs
   allow, or accept the system badge as outside D-60? If nothing is decided: it stays red and the exception is
   recorded.
4. **OR tab's rose icon in the tab bar.** It is rose on every tab, selected or not. Is "OR" itself a crisis signal,
   or should only the Crisis control be rose? If nothing is decided: unchanged.
5. **Light page colour.** `#F3F5FA` to `#EEF1F6` is a small visible shift across the whole app. If nothing is
   decided: it goes in with recommendation 1 and is shown in the first native build.
6. **App icon and launch screen.** Should they carry the flow tube? If nothing is decided: untouched.
