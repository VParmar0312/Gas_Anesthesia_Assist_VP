# Tokens: the rules the numbers do not show

The numbers are in `expo/constants/theme.ts`, each with its comment. What is built on them, with every hex and ratio, is in
`ops/design/FLOWLINE-2.md`; times and curves are in `ops/design/MOTION-HAPTICS.md` §2, and only there. `/catalogue` in the web preview
shows every token and every shared component in its states; a component that is not on it fails `expo/tests/catalogue.test.ts`.

## Type

- A screen sets text with a role, `<Txt role>`. A raw size stands only at the few sites listed in `txt-roles-sweep.test.ts`.
- Running text is 16 pt, not iOS's 17: clinical pages are dense and must fit an iPhone SE.
- Reading text takes `line` (about 1.45). `lineTight`, the iOS leading, is for a row, label or chip of one or two lines, read through
  `leading()`, and goes back to `line` from AX1.
- Three weights: 400 to read, 600 for every emphasis, 700 for the screen title and hero numerals (and bold on a crisis page).
- The rounded numeral face is chosen for a screen, never by a role; never on the Library, tools, crisis pages, v1.0.0 screens or a dose.

## Space, corners, sizes

- A 4 pt grid. Between things: 8 inside one thing, 12 between siblings, 24 above a section (20 where 24 would push a budgeted control
  off the first screen).
- Four corners: 8, 12, 22, 999. A fill inside a container takes `nestedRadius(inset)`, which gives 8 or 12; it is no fifth corner. A
  button or chip is a pill on one line and takes 12 when it wraps.
- A control is at least 48 pt high, the filled primary 52 (not on a crisis page), 44 in a bar, 64 in glove mode (not in a bar).
- `rowFill` is the child that takes the rest of a row. Never in a column.

## Color

- Take a color by meaning, with `roles(p)`: action teal, danger rose, caution amber, info blue, success green, suggested purple, neutral
  slate. Slate says nothing, so it gets no bar. No color stands alone: a word and an icon say the same.
- A container is a fill without a line. `containerEdge` brings the line back in increased contrast and OR-dim.
- `line` is under 3:1. A control's outline is `controlLine`; a hairline between rows is `separator`.
- `secondaryFill` is for secondary buttons only. `flowTrack` is for a tube that lies on the page, where `raised` would vanish.
- One shadow in the whole app, under a message in light. A tint is an opaque fill, never a color with alpha (`design-tokens.test.ts`).
- A new ground must join `increasedContrast()`, or its inks are not raised to 7:1 on it.

## Icons

- Named by meaning in one map (`components/ui/Icon.tsx`): an SF Symbol on the iPhone, a Lucide icon on the web. 16, 20, 24 or 28 pt, one flat
  color, hidden from VoiceOver.

## Sheets

- One frame, `CaseEditorSheet`; `InfoSheet` for a short explanation. No other file mounts a `Modal` of its own: the lock must cover it.
- The draft lives on the screen that owns the sheet, so Crisis or the lock can take the sheet away.
- Leaving with changes asks; a failed write leaves the draft whole.

## The v1.0.0 screens

They take the same tokens, style only (D-12; `appstore-parity.test.ts`). To count what the screens really use:
`node scripts/style-inventory.js expo/dist`.
