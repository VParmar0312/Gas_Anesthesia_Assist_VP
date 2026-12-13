# 04 · Design system: "Flowline"

**Row:** Z-03, Pass 4. **Decision:** this **extends** `ops/design/TOKENS.md` and `expo/constants/theme.ts`; it does not
replace them. The type scale, 4-pt grid, four radii, light and dark palettes and the increased-contrast function stay
(they are measured: 3,188 text elements, minimum 5.42:1). Flowline adds a semantic layer, one new palette (OR-dim),
ten components and enforceable content rules. Migration path in §9.
**Clinical text in the wireframes** is either quoted from what the app already shows (lap chole checklist, Jaffe 6e
7.7; propofol label doses; interscalene summary) or written as `‹placeholder›`. Wireframes illustrate layout; they
assert no clinical content. All patient details are synthetic.
**Verified:** the contrast ratios in §2.2 and §2.3 were computed in this session (WCAG relative luminance). Nothing
here has been seen on a phone.

## 1. Brand concept

**Gas is a calm instrument.** An anesthesia machine is quiet until it matters: matte surfaces, a few precise numerals,
one float rising in a flow tube. Flowline borrows that. Pages are pale and flat; numerals are set like an instrument
(tabular, semibold, unit in a lighter weight); colour appears only when it means something. The personality is a
senior resident who has done this case: brief, exact, never alarmed, never chatty.

**Recognisable at a glance by three things:**

1. **The rail.** Every case object (card, section, to-do) carries a 4-pt vertical rail on its leading edge. On a case
   or a section the rail *fills from the bottom* as items are done, like a flowmeter float rising. On a to-do item the
   rail's colour and icon say where the item came from. The rail replaces coloured borders, category chips and
   progress sentences.
2. **Instrument numerals.** Any dose, size, score or count is a `NumberChip`: value in tabular semibold, unit in
   regular, never split across lines.
3. **One teal action.** A screen has one filled teal control. Red belongs to crisis and nothing else.

## 2. Tokens

### 2.1 Semantic roles (new layer over the existing palette)

Components use roles, never tones. `theme.ts` gains `roles(palette)`; the seven `tones` stay as the raw material.

| Role | Meaning | Tone | Icon (always with it) | Word (always with it) |
|---|---|---|---|---|
| `action` | The primary control; progress fill | teal (`accent`) | — | the label |
| `danger` | Crisis entry, crisis pages, destructive confirm | rose | `exclamationmark.triangle.fill` | "Crisis", "Delete" |
| `caution` | Needs attention before proceeding; a field owed | amber | `exclamationmark.circle` | "Needs", "Check" |
| `info` | Neutral notice; evidence item | blue | `info.circle` / `doc.text` | "Note", "Evidence" |
| `success` | Done, filed, read back | green | `checkmark.circle.fill` | "Done", "Filed" |
| `suggested` | Anything proposed by the model until accepted (D-51) | **purple, reserved for this alone** | `sparkles` | "Suggested" |
| `neutral` | Everything else, including checklist categories | slate | section icon | section name |

Consequences: checklist categories stop being six colours (01 R8); they become section icons in `neutral`. Purple
leaves `categoryTone` (induction, sedation) so that purple always and only means "Suggested". Rose leaves category use
(vasopressor, cardiac) so that red always and only means crisis or danger.

**Provenance** (where a to-do item or a field value came from) uses four roles, each icon + word + rail colour:

| Provenance | Role | Icon | Tag text | Tapping the tag shows |
|---|---|---|---|---|
| From your note | `neutral` (ink) | `text.quote` | "Your note" | The words of the note it came from |
| Gas library | `action` (teal) | `book.closed` | "Gas · ‹source short name›" | The setup or card and its citation |
| Evidence | `info` (blue) | `doc.text.magnifyingglass` | "Evidence · ‹year›" | The guideline or paper with PMID/DOI (only ones fetched and validated, D-09) |
| Suggested | `suggested` (purple) | `sparkles` | "Suggested" | Why, in one line, and Accept / Dismiss |
| You | `neutral` | `person` | "You" | — |

**Evidence level** keeps the existing `evidenceLevels` (guideline / strong / moderate / limited; label + 0–3 bars +
colour, rose never used). The `EvidenceBadge` component (§5.8) renders it.

### 2.2 Colour: light and dark (existing values; contrast recomputed for the role pairs)

| Pair (ink on fill) | Light | Ratio | Dark | Ratio |
|---|---|---|---|---|
| text on page | `#18253E` on `#F3F5FA` | (pack: ≥ 5.42 min overall) | `#F1F5FF` on `#0C1220` | — |
| muted on surface / page | `#526078` on `#FFFFFF` / `#F3F5FA` | 6.36 / 5.83 | — | — |
| action on its fill | `#006D66` on `#E2F4F0` | 5.45 | — | — |
| danger on its fill | `#B22943` on `#FDEBF0` | 5.57 | — | — |
| caution on its fill | `#825000` on `#FFF3DC` | 6.17 | — | — |
| info on its fill | `#2756B1` on `#E9F0FF` | 6.02 | — | — |
| success on its fill | `#326C39` on `#EAF5E8` | 5.61 | — | — |
| suggested on its fill / surface | `#7541A2` on `#F2EAFC` / `#FFFFFF` | 5.92 / 6.92 | `#D5B2FF` on `#332648` / `#172134` | 7.70 / 8.93 |
| neutral on its fill | `#465265` on `#ECEFF4` | 6.86 | — | — |

All ≥ 4.5:1 (WCAG AA). Colour-blind safety does not rest on hue: every role has an icon and a word, the rail has a
fill level, and the pairs that confuse most (teal/green, red/amber) never appear without their icon. The
increased-contrast palette (7:1) continues to apply to every ink.

### 2.3 Colour: OR-dim (new third scheme)

For a darkened room (laparoscopy, endoscopy, eye cases). Lower peak luminance than dark mode and a warm text colour,
so the phone does not light the field or the resident's face. Switch: automatic when the OR tab is open and the
system is in dark mode, or manually from the OR header (sun/moon control); never changes crisis pages' red.

| Token | Value | Ratio on bg `#050607` | on surface `#0E1012` | on raised `#16191C` |
|---|---|---|---|---|
| text | `#CDBFA8` (relative luminance 0.53; dark mode's text is 0.91) | 11.21 | 10.54 | 9.76 |
| muted | `#9A8F7E` | 6.38 | 6.00 | 5.55 |
| action | `#5DB8A8` (on-action `#04110F`, 8.14) | 8.58 | 8.07 | 7.47 |
| danger | `#E58A97` | 8.12 | 7.64 | 7.07 |
| caution | `#D3A24E` | 8.74 | 8.21 | 7.60 |
| info | `#8FA9D6` | 8.51 | 8.00 | 7.41 |
| success | `#8FBF86` | 9.62 | 9.05 | 8.37 |
| suggested | `#B79AD6` | 8.31 | 7.81 | 7.23 |
| line | `#3A3A36` | (non-text) | | |

Tone fills in OR-dim are the `raised` colour with the role ink as a 1-pt line; no tinted fills (they glow).
Whether warm text helps in a real dark OR is a hypothesis to test with residents (Y-14), not a claim.

### 2.4 Typography

System font (SF Pro on iOS). The existing scale stays; roles are fixed so that screens stop choosing sizes.

| Role | Style | Weight | Used for | Dynamic Type cap |
|---|---|---|---|---|
| `screenTitle` | title1 28/34 | 700 | One per screen. No tagline subtitle under it (01 R9) | ×1.5 |
| `sectionTitle` | title3 20/26 | 600 | Collapsible section headers | ×1.6 |
| `cardTitle` | body 17/25 | 600 | Case title, row titles | ×1.8 |
| `body` | callout 16/23 | 400 | Running text, to-do items | none |
| `secondary` | footnote 13/19 | 400 | Glance lines, provenance, sources | none |
| `label` | caption 12/17 | 600, uppercase off | Tags, chips | ×2.0 |
| `numeral` | body 17 or title2 22 | 600, `fontVariant: ['tabular-nums']` | Value in a `NumberChip` or result | none |
| `numeralHero` | largeTitle 34/41 | 700, tabular | A calculator result, the pace ring number | ×1.3 |
| `unit` | same size as its numeral | 400, `muted` | Unit beside a numeral | follows numeral |

Rules: the "GAS / COMPANION" brand label is removed from tab roots (it stays on the launch screen and About). At
accessibility sizes (≥ AX1) headers drop to `cardTitle` size and single-line truncation is replaced by wrapping at
word boundaries (fixes "Reside / nt case / log"). Numerals and their units are joined by U+00A0; a dose range uses an
en dash without spaces (2–2.5 mg/kg). `ui-rounded` for `numeralHero` is an option to try on a device; not assumed.

### 2.5 Spacing, radius, elevation

- **Spacing:** existing 4-pt grid. Page margin 20. Gap between cards 12. Inside a card 16. Between a section header
  and its first row 8. Rows are at least 48 pt tall (64 in glove mode).
- **Radius:** existing four: badge 8, control 12, card 22, pill 999. Sheets use 22 on the top corners.
- **Elevation:** three levels only. *Page* (bg). *Surface* (card: white, 1-pt `line` border, no shadow). *Floating*
  (sheets, the sticky action bar, toasts: surface + one shadow `0 8 24 rgba(12,18,32,0.12)`; in dark and OR-dim, a
  1-pt lighter border instead of a shadow). Nothing else casts a shadow.
- **Rail:** 4 pt wide, full height of its object, radius 2, inset 0 from the leading edge inside the card's corner
  clip. Track colour `line`; fill colour by role.

### 2.6 Iconography

SF Symbols on iOS (through `expo-symbols`, already the Y-11 plan), Lucide on the web preview, both behind the existing
`symbols` map so screens name icons by meaning. One weight (regular), one size per context (20 in rows, 24 in
headers, 28 in the tab bar).

| Meaning | SF Symbol | Lucide fallback |
|---|---|---|
| Today / Plan / OR / Log / Library tabs | `sun.max` / `list.clipboard` / `waveform.path.ecg` / `square.and.pencil` / `book` | sun / clipboard-list / activity / square-pen / book-open |
| Capture: paste / dictate / board / photo | `doc.on.clipboard` / `mic.fill` / `tablecells` / `camera` | clipboard / mic / table / camera |
| Section: Room / Airway / Drugs / Lines & monitors / Blocks / Attending / Watch for / Post-op | `cube.box` / `lungs` / `syringe` / `waveform.path` / `scope` / `person.crop.circle` / `eye` / `bed.double` | box / wind / syringe / activity / crosshair / user / eye / bed |
| Tool chip | `function` | calculator |
| Provenance: note / library / evidence / suggested / you | `text.quote` / `book.closed` / `doc.text.magnifyingglass` / `sparkles` / `person` | quote / book / file-search / sparkles / user |
| State: done / owed / filed / pending | `checkmark.circle.fill` / `exclamationmark.circle` / `checkmark.seal.fill` / `clock` | check-circle / alert-circle / badge-check / clock |
| Expand / collapse | `chevron.down` (rotates 180°) | chevron-down |

Symbol names are from memory of Apple's catalogue and **must be checked in the SF Symbols app** before use (packet
002 lists this as an acceptance step); a missing name falls back to the Lucide icon.

### 2.7 Motion

Extends `MOTION-HAPTICS.md`; its principles hold (quiet, system first, reduced motion respected).

| Token | Value | Used for |
|---|---|---|
| `press` | 90 ms | Opacity 1 → 0.75 on press (existing) |
| `settle` | 160 ms, ease-out | Notices, toasts, tag appearing (existing) |
| `expand` | 200 ms, ease-in-out | Section open/close (height + chevron), `DeepDive` open |
| `fill` | 240 ms, ease-out | Rail fill and progress ring moving to a new value |
| `assemble` | 60 ms stagger, max 6 items, 160 ms each | A case page's sections appearing after capture, once per build |
| sheet | system spring | Capture, Log and question sheets |

What animates and why: *the rail fills* (the reward for a tick, and the one piece of delight); *sections assemble*
after capture (shows that Gas built something from the note); *the answered question slides away and the next one
rises* (pace). Nothing loops. With Reduce Motion everything is instant.

### 2.8 Haptics (additions to the existing table)

| Event | Pattern | Why |
|---|---|---|
| A follow-up answer chosen | Selection tick | Confirms the tap with gloves on; the sheet advances |
| A section's last item ticked (rail full) | Light impact | One buzz per section, not per item (existing rule: no buzz per item) |
| Case built from a capture | Success | "Your case is ready" |
| Case logged / filed (read back) | Success (existing) | — |
| Filing needs attention (mismatch) | Warning | Look at the diff |
| Anything on a crisis page | None (existing) | — |

## 3. Layout frame (every screen)

```text
┌──────────────────────────────────────────┐
│ ‹ Back           [title on scroll]   ⚑ ⋯ │  44 pt bar. ⚑ = Crisis (red, always). ⋯ = page actions
│                                          │  (favourite, note, share) — never full-width buttons.
│ Screen title                             │  screenTitle, one line; no tagline.
│ glance line (optional, ≤ 12 words)       │  secondary.
│                                          │
│ content …                                │  cards and sections, 20-pt margins.
│                                          │
├──────────────────────────────────────────┤
│ [ One primary action ]                   │  Floating bar, only when the screen has a primary.
└──────────────────────────────────────────┘  Tab bar below on tab roots.
```

## 4. Action hierarchy (fixes 01 R2)

| Level | Look | Count per screen | Examples |
|---|---|---|---|
| Primary | Filled teal, 52 pt, full width in the floating bar or the capture bar | exactly 1 (0 on Library and OR) | "Case done · log it", "Log a case", "File all ready" |
| Secondary | Tinted teal fill, teal text | ≤ 2 | "Repeat last", "Add to case" |
| Tertiary | Text button or icon in the header | any | "Edit", favourite, note |
| Inline | Chips and rows | any | tool chips, answers |
| Danger | Rose filled only for Crisis; rose text for destructive | 1 | Crisis |

Test (packet 002): a static check counts `variant="primary"` per route file and fails above 1.

## 5. Components

Each: anatomy, states, do / don't, accessibility. Names are the React components to build in `expo/components/flow/`.

### 5.1 `CaseCard`

```text
┌─┬────────────────────────────────────────┐
│█│ Tomorrow · 07:30 · OR 4        ◔ 6/24  │  when · where (secondary)      progress (numeral)
│█│ Lap chole                              │  cardTitle
│▒│ GETA · ASA 3 · 67 y · Dr ‹A›           │  glance chips (≤ 4, from the case)
│▒│ ⚠ Needs: age band                      │  owed line (caution) OR next step (neutral) — one line
└─┴────────────────────────────────────────┘
 └ rail: fills bottom→top with checklist progress; colour by stage
```

- **Sizes:** `hero` (Today's next case: adds the next unchecked item and a "Continue" secondary), `row` (lists),
  `compact` (one line: title · progress · owed dot; for Log history).
- **States by stage:** Planned (rail track only) → Preparing (teal fill) → In room (teal, pulsing never) → Done,
  to finish (amber owed line) → Ready to file (teal, "Ready to file") → Filed (green rail, seal icon) → Private.
- **Do:** show at most one owed line; date as "Tomorrow", "Mon 14 Dec", never ISO. **Don't:** add buttons inside the
  card other than the hero's one secondary; never show an identifier.
- **Accessibility:** one button; label "Lap chole, tomorrow 7:30, 6 of 24 done, needs age band". Rail is decorative
  (`accessible={false}`); progress is in the label.

### 5.2 `ChecklistSection` (collapsible, with progress)

```text
┌─┬────────────────────────────────────────┐
│█│ 💉 Drugs                    3/7     ⌄  │  icon · sectionTitle · numeral · chevron
│▒│ Next: ‹first unchecked item›           │  glance line when collapsed (≤ 12 words)
└─┴────────────────────────────────────────┘
  expanded: rows of `TodoItem`; footer line "Sources: Jaffe 6e 7.7 · Barash 9e ch 44" (collapsed sources)
```

- **States:** collapsed (default for all but the first incomplete section), expanded, complete (rail full, title in
  `success`, auto-collapses 600 ms after the last tick, once), empty (not rendered).
- **Do:** keep order fixed (Room, Airway, Drugs, Lines & monitors, Blocks, Attending prefs, Watch for, Post-op);
  remember open state per case. **Don't:** nest sections; put more than 9 items in a section (overflow becomes
  "Show 4 more").
- **Accessibility:** header is a button with `accessibilityState.expanded`; label "Drugs, 3 of 7 done"; hint
  "Double tap to expand". Reduce Motion: no height animation.

### 5.3 `TodoItem` (with provenance)

```text
│▍ ◯  ‹Action in ≤ 14 words›                       ⌄ │  rail colour = provenance · checkbox 28 pt · text · expand
│     ❝ Your note                                    │  provenance tag (label size): icon + word
│     ⌈ƒ Apfel PONV ›⌉ ⌈ƒ LA maximum ›⌉              │  ≤ 2 `ToolChip`s that serve this item
```

- **Variants:** *do* (checkbox) and *know* (no checkbox, an eye icon; lives in "Watch for"). This separates actions
  from considerations (01 R8).
- **States:** unchecked, checked (text `muted`, strikethrough off; check filled), suggested (purple rail, tag
  "Suggested", buttons Accept ✓ / Dismiss ✕ replace the checkbox until accepted), expanded (tier-3 "Why" text and
  the citation), editing (swipe: Edit, Remove; long-press: reorder).
- **Do:** start with a verb; one line preferred, two maximum. **Don't:** put a dose in prose; use a `NumberChip`.
- **Accessibility:** checkbox role with state; label "‹text›. From your note."; custom actions: "Why", "Open Apfel
  PONV", "Remove". Target 48 × full width.

### 5.4 `ToolChip` (opens a pre-filled calculator inline)

```text
 ⌈ ƒ LA maximum · 70 kg › ⌉      collapsed: icon · tool name · the key pre-filled input
 expands in place (card under the item) or as a half sheet:
 ┌──────────────────────────────────────────┐
 │ LA maximum                    From case ▸│  inputs pre-filled; each shows its source
 │ Weight  70 kg  ❝note   Agent ‹chosen›    │
 │ ───────────────────────────────────────  │
 │   ‹result›  mg      formula ⌄            │  numeralHero + unit; formula one tap (D-14)
 └──────────────────────────────────────────┘
```

- **States:** ready (all inputs known: chip shows the result value), needs input (chip shows "＋ weight", caution
  dot), open, unavailable offline (never: tools are on-device).
- **Do:** compute only with Gas's functions; show which inputs came from the note. **Don't:** show more than 2 chips
  on an item or 4 in the page's tool row (05 §5).
- **Accessibility:** button; label "LA maximum, weight 70 kilograms from your note, opens calculator".

### 5.5 `QuestionSheet` (follow-up questions, LLM-app style)

```text
┌──────────────────────────────────────────┐
│  2 quick questions to finish the log   ✕ │  count; ✕ = Finish later (keeps the case in To finish)
│  ●○                                      │  progress dots
│                                          │
│  Patient age band?                       │  question: ≤ 8 words, sentence case, ends with "?"
│  ❝ Your note says "67M"                  │  evidence line when Gas has a hint
│                                          │
│  ⌈ ≥ 65 years            Suggested ✦ ⌉   │  likely answer first, marked; 52-pt rows
│  ⌈ 12 to < 65 years                  ⌉   │
│  ⌈ 3 to < 12 years                   ⌉   │
│  ⌈ Other…                            ⌉   │  opens the full list / a text field
│                                          │
│  Skip for now                            │  tertiary
└──────────────────────────────────────────┘
```

- **Behaviour:** one question per card inside one sheet; choosing an answer plays the selection tick and advances
  (no Next button). Multi-select questions (anesthesia types) show a "Done" primary. After the last answer the sheet
  becomes the `LogConfirmCard`. Decision and reasons: 05 §6.4.
- **States:** hint present / absent; single / multi; answered (brief check, then slide); offline (same; questions
  come from rules).
- **Do:** 2–5 options plus Other; options are ACGME's own values, written as ACGME writes them. **Don't:** preselect
  an answer; ask what the case already knows; ask more than 4 questions without offering "Finish later".
- **Accessibility:** sheet title announced with the count; options are radio buttons (or checkboxes); VoiceOver
  focus moves to the next question; Dynamic Type wraps option text, rows grow.

### 5.6 Log sheet (`QuickLogSheet`, redesign of Quick Log)

```text
┌──────────────────────────────────────────┐
│  Log a case                 OB rotation ▾│
│  ⌈ Repeat last · Labor epidural ⌉        │  secondary
│  ASA      ①  ②  ③  ④  ⑤  ⑥   E          │  chips, pre-selected only from the case or template
│  Age      <3m  <3y  <12y  <65y  ≥65y     │
│  Type     GA  Spinal  Epidural  MAC  Block  + │
│  More ⌄   airway · lines · category · site │
│ ──────────────────────────────────────── │
│  ✓ Counts toward: Epidural · OB vaginal  │  the count line (green) / "Needs: ASA" (amber)
│  [            Log case            ]      │  primary
└──────────────────────────────────────────┘
```

### 5.7 `LogConfirmCard` (ACGME field diff)

```text
┌──────────────────────────────────────────┐
│ Ready to log · Lap chole · Mon 14 Dec    │
│ ✓ Counts toward: ‹category› · ‹type›     │
│ ──────────────────────────────────────── │
│ ASA            3            ❝ note       │  field · value · provenance
│ Age band       ≥ 65 y       You          │
│ Anesthesia     General      ❝ note       │
│ Site           ‹hospital›   usual        │
│ Attending      Dr ‹A›       ❝ note       │
│ Category       ‹category›   Gas rules  ⓘ │  ⓘ opens the ACGME rule and citation (K64 explainer)
│ ──────────────────────────────────────── │
│ [ Log ]            [ Log and file now ]  │  one primary: "Log and file now" when signed in to ACGME
└──────────────────────────────────────────┘
At filing (on device) the same card gains a diff column:
│ ASA            3     form: 3      ✓      │
│ Age band       ≥65   form: —      set ▸  │  amber row: "1 to set" · tap jumps to the field in the ACGME page
```

- **States:** all match (green summary "All 10 match"), n to set (amber), n differ (amber, both values shown, never
  resolved silently), filing, filed (after read-back only), failed (says what happened; never retries by itself).
- **Do:** let any row be tapped to change its value in place. **Don't:** hide a field; reorder ACGME's field order.
- **Accessibility:** each row "ASA, 3, from your note"; summary announced first; the two buttons are distinct labels.

### 5.8 `EvidenceBadge`

```text
⌈ ▮▮▯ Moderate evidence ⌉   or   ⌈ ◆ Guideline · 2025 ⌉      bars + word + colour; opens the source list
```
States: guideline / strong / moderate / limited / sources differ (shows "Sources differ ▸" in `caution`, D-52).
Never rose. VoiceOver: "Evidence: moderate" (existing `spoken`).

### 5.9 `DeepDive` (expandable pearl / deep dive)

```text
│ ✦ Pearl  ‹≤ 14-word takeaway›                          ⌄ │   collapsed: tier 2
│   ‹tier-3 paragraphs, ≤ 80 words each› … source line     │   expanded
```
Kinds: Pearl (teal), Why (neutral), Pitfall (caution), Sources differ (caution). One open at a time per section.

### 5.10 `CrisisEntry`

Unchanged in reach and colour: the red header control on every screen and the OR chip row (7 chips, 48 pt, 64 in
glove mode). Additions: in OR-dim it keeps full-saturation red; it is never covered by a sheet (existing rule); when
a case is open its weight is offered to the protocol's dose arithmetic as a pre-fill the resident confirms (reference
only, formula shown; D-05).

### 5.11 Empty, loading, error

| State | Pattern | Budget |
|---|---|---|
| Empty | Icon, one line saying what will appear here, one action | ≤ 14 words, 1 button |
| Loading | Skeleton of the real layout (rails and bars), no spinner, no text for < 400 ms | — |
| Building a case | The case page with section skeletons assembling; a single line "Reading your note on this phone…" then "Adding suggestions…" only if the model runs | 1 line |
| Error | What happened, what is safe, one action (existing B-20 rules) | ≤ 30 words |
| Offline | A one-line banner; everything on-device keeps working; suggestions "will arrive when online" | 1 line |

### 5.12 `Search`

One field, 48 pt, placeholder "Search cases, drugs, tools, blocks". Results grouped with a kind tag; a crisis name is
always the first result (existing rule); recent searches as chips when empty. VoiceOver announces result counts.

### 5.13 `NumberChip` and `ProvenanceTag` (primitives used above)

`NumberChip`: `⌈ 2–2.5 mg/kg IV ⌉` value in `numeral`, unit in `unit`, optional basis ("per kg, label"), tappable to
its source. `ProvenanceTag`: icon + word in `label` style, role colour, 28-pt tall with a 44-pt hit area.

## 6. Six flagship screens

### 6.1 Today

```text
┌──────────────────────────────────────────┐
│ Mon 14 Dec                       ⚑   ◯   │  date as title-small; Crisis; avatar → Preferences
│ ┌──────────────────────────────────────┐ │
│ │ ✎ Paste, type or say a case     🎤 📋│ │  CAPTURE BAR = the primary. Tap → Capture sheet;
│ └──────────────────────────────────────┘ │  mic and paste icons jump straight to that mode
│                                          │
│ NEXT                                     │
│ ┌─┬──────────────────────────────────┐   │
│ │█│ Tomorrow · 07:30         ◔ 6/24  │   │  hero CaseCard
│ │█│ Lap chole                        │   │
│ │▒│ GETA · ASA 3 · 67 y · Dr ‹A›     │   │
│ │▒│ Next: ‹first unchecked item›     │   │
│ │▒│ ⌈ Continue ⌉                     │   │
│ └─┴──────────────────────────────────┘   │
│ ▸ 2 more tomorrow                        │  collapsed rows
│                                          │
│ ┌──────────────────────────────────────┐ │
│ │ 3 cases ready to file    ⌈ File › ⌉  │ │  filing strip, only when > 0 (no explanation text)
│ └──────────────────────────────────────┘ │
│ ┌────────────┐ ┌───────────────────────┐ │
│ │  ◔ 82%     │ │ This week  ▂▅▇▃▁      │ │  pace ring → Log · Progress;  week bars → Weekly review
│ │  on pace   │ │ 6 logged · 3 filed    │ │
│ └────────────┘ └───────────────────────┘ │
└──────────────────────────────────────────┘
 Today · Plan · OR · Log · Library
```
Above the fold at SE: 6 controls, ≈ 30 words (today: 11 and 65). No case yet → the hero becomes the empty state "No
case yet. Paste tomorrow's note above." Logging stays 2 taps: Log tab → Repeat last, or hold the capture bar's "+".

### 6.2 Capture (one sheet; paste / dictate / board / photo / three words)

```text
┌──────────────────────────────────────────┐
│ New case                               ✕ │
│ ┌──────────────────────────────────────┐ │
│ │ Paste the note you'd text your       │ │  one field, auto-focused; multi-line
│ │ attending, an OR board, or just      │ │  Gas detects what it was given (note / board lines /
│ │ "lap chole tomorrow"                 │ │  a few words) — the resident never picks a mode
│ └──────────────────────────────────────┘ │
│  ⌈📋 Paste⌉  ⌈🎤 Dictate⌉  ⌈📷 Board⌉    │  inline chips
│  🔒 Names and numbers are removed on     │  ONE line of privacy (tap → sheet with the full text)
│     this phone first.            How ›   │
│  ✦ Suggestions on · Change               │  one line; first use: "Turn on suggestions?" → sheet (D-57)
│ ──────────────────────────────────────── │
│ When   ⌈Today⌉ ⌈Tomorrow✓⌉ ⌈Pick⌉        │
│ [          Build case          ]         │  primary
└──────────────────────────────────────────┘
After Build, only if identifiers were found — an inline review, not a separate screen:
│ Removed before saving:  ⌈ NAME ✕ keep ⌉ ⌈ MRN ⌉ ⌈ DOB ⌉      [ Looks right ]   │
If nothing was found, there is no review step at all (the line says "Nothing identifying found").
```
Dictation: the mic chip turns the field into a live transcript with a large stop button; no heading discipline.
Board: several lines → "3 cases found" with a row each → Build all. Taps: paste path = open (1) + Paste (1) + Build
(1) = 3; today 5–6.

### 6.3 Case page

```text
┌──────────────────────────────────────────┐
│ ‹ Plan                          ⚑   ⋯    │  ⋯: add note, add plan text, share plan, depth, delete
│ Lap chole                                │
│ Tomorrow 07:30 · GETA · ASA 3 · 67 y     │  glance chips (tap any to edit in place)
│ ⌈ Prep ✓⌉ ⌈ In room ⌉ ⌈ Log ⌉            │  STAGE switch (segmented)
│                                          │
│ ⌈ƒ Apfel PONV 3⌉ ⌈ƒ ETT size⌉ ⌈ƒ IBW⌉ +2 │  tool row: ≤ 4 chips, results shown when inputs known
│                                          │
│ ┌─┬──────────────────────────────────┐   │
│ │█│ ▣ Room               5/5      ⌄  │   │  complete → collapsed, green
│ ├─┼──────────────────────────────────┤   │
│ │▒│ 🫁 Airway             1/3      ⌃  │   │  first incomplete → expanded
│ │ │ ▍◯ ‹airway item›                 │   │
│ │ │    Gas · Jaffe 6e 7.7            │   │
│ │ │ ▍◯ CPAP machine for PACU         │   │  (example from PASTE-TO-PLAN.md)
│ │ │    ❝ Your note                   │   │
│ │ │ ▍✦ ‹suggested item›    ✓  ✕      │   │  purple rail: Accept / Dismiss
│ ├─┼──────────────────────────────────┤   │
│ │▒│ 💉 Drugs              0/6      ⌄  │   │
│ │▒│ 〰 Lines & monitors   0/2      ⌄  │   │
│ │▒│ 👤 Dr ‹A› prefers     0/2      ⌄  │   │
│ │▒│ 👁 Watch for           4       ⌄  │   │  "know" items: count, no checkbox
│ │▒│ 🛏 Post-op            0/2      ⌄  │   │
│ └─┴──────────────────────────────────┘   │
│ ＋ Add item        Read: Lap chole setup ›│
├──────────────────────────────────────────┤
│ [ Start case ]                    6/24   │  sticky action by stage: Prep → "Start case";
└──────────────────────────────────────────┘  In room → "Case done · log it"; Log → "File now"
```
**In room** stage: unchecked items only, larger rows, doses for this weight, timers; OR-dim available. **Log** stage:
the `LogConfirmCard` with any questions first. The OR tab opens this page at the In-room stage (D-55).
Above the fold at SE: ≤ 7 controls, ≈ 35 words (today 80 words; 88 controls rendered → about 20 with sections
collapsed).

### 6.4 Log fast path with follow-up questions

```text
Log tab                         Log sheet (from a case)            Toast
┌───────────────────────┐      ┌────────────────────────────┐    ┌──────────────────────────┐
│ Log        ⚑  ⋯       │      │ 1 quick question         ✕ │    │ ✓ Logged · Lap chole     │
│ ⌈Cases⌉ ⌈Progress⌉    │      │ Patient age band?          │    │ General 141→142 of ‹min› │
│ [ Log a case ]        │  →   │ ❝ note says "67M"          │ →  │ ⌈File now⌉  Undo         │
│ ⌈ Repeat last · … ⌉   │      │ ⌈ ≥ 65 years   Suggested✦⌉ │    └──────────────────────────┘
│ TO FINISH (2)         │      │ ⌈ 12 to < 65 years ⌉       │
│ ▍Lap chole ⌈age band?⌉│      │ ⌈ Other… ⌉                 │    then LogConfirmCard → [Log and file now]
│ ▍EGD       ⌈ASA?⌉     │      └────────────────────────────┘
│ READY TO FILE (3)  ›  │
│ FILED THIS WEEK (3)   │
└───────────────────────┘
```
"To finish" rows carry their missing field as a chip; tapping it opens that single question in place.

### 6.5 Library topic page (a drug)

```text
┌──────────────────────────────────────────┐
│ ‹ Library                    ☆  ✎  ⚑     │  favourite and note are header icons
│ Propofol                                 │
│ Induction / sedation · Diprivan          │  glance (secondary)
│ ⌈ 2–2.5 mg/kg IV ⌉ ⌈ onset ‹…› ⌉         │  NumberChips from the existing page content
│ ⌈ Quick ✓ ⌉ ⌈ In-depth ⌉      for 70 kg ▾│  depth; weight from the open case (optional)
│                                          │
│ ┌─┬──────────────────────────────────┐   │
│ │ │ Dose                          ⌃  │   │
│ │ │ Adult < 65, ASA I–II  2–2.5 mg/kg│   │  a table, not three paragraphs
│ │ │ Elderly / ASA III–IV  ≈1–1.5 mg/kg   │  (values as the app shows today, from the US label)
│ │ │ Sources: US label ›               │   │
│ │ ├──────────────────────────────────┤   │
│ │ │ ⚠ Cautions                    ⌄  │   │
│ │ │ Preparation                   ⌄  │   │
│ │ │ ✦ Pearls                      ⌄  │   │
│ │ │ Related tools  ⌈ƒ ‹tool›⌉        │   │
│ └─┴──────────────────────────────────┘   │
│ ⌈ ＋ Add to Lap chole ⌉                  │  only when a case is open
└──────────────────────────────────────────┘
```
First content at ≈ 150 px instead of ≈ 300 px today (View label, toggle and badge rows removed).

### 6.6 Regional block page

```text
┌──────────────────────────────────────────┐
│ ‹ Regional                   ☆  ✎  ⚑     │
│ Interscalene block                       │
│ Shoulder and proximal humerus            │  glance (the existing summary, shortened)
│ ┌──────────────────────────────────────┐ │
│ │        [ ultrasound image ]          │ │  IMAGE FIRST, edge to edge, pinch to zoom
│ │ ⌈Labels⌉ ⌈Mirror⌉ ⌈Probe⌉ ⌈Area⌉     │ │  overlay toggles on the image, not rows of buttons
│ └──────────────────────────────────────┘ │
│ ⌈ volume ‹…› mL ⌉ ⌈ƒ LA max · 70 kg ⌉    │  NumberChip + ToolChip (capped maximum, G-12)
│ ┌─┬──────────────────────────────────┐   │
│ │ │ Set up                        ⌃  │   │  ≤ 5 bullets
│ │ │ Landmarks and view            ⌄  │   │
│ │ │ Needle and injectate          ⌄  │   │
│ │ │ ⚠ Watch for                   ⌄  │   │  links LAST crisis
│ │ │ Pre-block checklist  0/13     ›  │   │
│ └─┴──────────────────────────────────┘   │
│ Image: ‹credit, licence› ›               │  D-10 credit line, always present
│ ⌈ ＋ Add block to Lap chole ⌉            │
└──────────────────────────────────────────┘
```
Image starts at ≈ 150 px on SE (today ≈ 480 px, after two full-width buttons and the View toggle).

## 7. Content design rules

| Rule | Standard | Example (format only) |
|---|---|---|
| Voice | A senior resident: brief, exact, calm. Second person only in actions. No exclamation marks, no "please", no "simply" | "Check suction" not "Please make sure that suction is available" |
| To-do item | Verb first; ≤ 14 words; one action | "Draw up ‹drug›" |
| Know item | Noun phrase + consequence; ≤ 14 words | "‹risk›: ‹what it changes›" |
| Clinical fact | Claim · number with unit · condition · source, in that order; the source is a tag, not a sentence | "‹drug› ⌈‹dose›⌉ for ‹use› · ‹source›" |
| Numbers | Numerals always; unit always; range with en dash; per-weight doses say "mg/kg"; never a trailing zero (5 mg not 5.0 mg), always a leading zero (0.5 mg); "mcg" not "µg" | 2–2.5 mg/kg |
| Uncertainty | "about", "sources differ ▸"; never "should" on a crisis or dose line (D-05: reference, basis shown) | — |
| Dates and times | "Today", "Tomorrow", "Mon 14 Dec", 24-hour clock as the device is set | — |
| Buttons | Verb + object, ≤ 3 words | "Build case", "File now" |
| Questions | ≤ 8 words, ends with "?", answer options in ACGME's wording | "Patient age band?" |
| Errors | What happened · what is safe · what to do | existing B-20 copy |
| AI (D-51) | "Suggested" only; no vendor or model names outside the disclosure sheet and About | — |
| Word budgets | Per screen (03 §4.4) and per tier (03 §5) | — |
| Explanations of Gas | Never on a working surface; one "How ›" link to a sheet | Capture's privacy line |

## 8. Accessibility baseline (every component)

1. Targets ≥ 48 pt (64 in glove mode); 8 pt between targets.
2. Role, label and state on every control; a section's progress is in its label.
3. Colour is never the only carrier (icon + word everywhere).
4. Dynamic Type to AX5 without truncation: headers collapse (§2.4), rows wrap, the first action stays above the fold
   on Today, Plan, Log and the case page (new check in `scripts/surface-budget.js --ax5`).
5. Reduce Motion: no height, slide or fill animation.
6. VoiceOver order follows visual order; sheets trap focus and return it to the opener.
7. Increased contrast: 7:1 through the existing `increasedContrast()`; OR-dim already exceeds 7:1 except `muted`.

## 9. Migration path (no big bang)

| Step | What changes | Guard | Packet |
|---|---|---|---|
| 1 | `theme.ts`: add `roles()`, the `orDim` palette, motion tokens `expand`, `fill`; no existing value changes | `design-tokens.test.ts` extended: roles resolve in all three schemes and meet 4.5:1 | 002 |
| 2 | New folder `expo/components/flow/`: `Rail`, `NumberChip`, `ProvenanceTag`, `ChecklistSection`, `TodoItem`, `ToolChip`, `CaseCard`, `QuestionSheet`, `LogConfirmCard`, `EvidenceBadge`, `DeepDive`; each shown in `/catalogue` | `catalogue.test.ts` (already fails on a missing component) | 002, 004, 005 |
| 3 | Screens adopt them one at a time: case page → Log sheet → Today → Capture → Library pages → v1 screens | Surface budgets per screen; existing flow, axe and contrast audits | 003–009 |
| 4 | Retire replaced pieces of `components/ui` and the category colour use of `tones` | Token guard forbids `tones.purple` and `tones.rose` outside `roles` | 010 |

`ops/design/TOKENS.md` gets a pointer to this file when step 1 lands; it remains the record of Y-09.

## 10. Mockups

`04-mockups.html` (the six screens as high-fidelity phone frames, light and dark) is listed in 00-EXECUTIVE with its
state; if it is absent, it was cut for budget and the ASCII frames above are the specification.
