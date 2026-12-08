# Design audit and overhaul: plan and tools

**Rows:** Phase Y (Y-01 is this document). **Written:** 7 December 2026 (73rd run), at the owner's request: "a
thorough, intelligent design overhaul, as if designed by one of the best designers at Apple, Facebook or Google".
**When:** after the Phase W case workspace screens exist (the audit needs the real flows), before the final review
(Phase Z) and release (Phase L). **Must hold:** D-07, D-12, D-13, D-18 (glove and voice), `ops/design/IA.md`,
`ops/design/CASE-WORKSPACE.md`.

## 1. The bar

A resident between cases, gloved, interrupted, tired, does the common things (log, check the next case, find a dose)
in seconds without reading; a learner reads comfortably. Measured, not asserted: every claim of "better" has a number
before and after (studio rules §2).

## 2. What the audit covers (Y-02 to Y-08)

| Part | How | Output |
|---|---|---|
| **Screen inventory** (Y-02) | Every route in `expo/app/` captured at iPhone SE, 15 and 15 Pro Max, light and dark, and at the largest Dynamic Type size | A contact sheet per tab; a count of distinct layouts, fonts, colours and spacings in use |
| **Heuristic review** (Y-03) | Apple Human Interface Guidelines (current iOS), Nielsen's ten heuristics, and clinical-context checks: one-handed reach, gloved targets (≥ 60 pt in glove mode), interruption recovery, 10-second tasks, no dead ends | Findings with severity 0–4, screen, screenshot and a proposed fix |
| **Flow audit by user** (Y-04) | The Logger, Planner, Power user and Learner journeys of CASE-WORKSPACE §2, scripted and timed (Maestro on the Simulator), counted against the tap budgets in IA §4 | Taps and seconds per task, before and after |
| **Information density** (Y-05) | Words per block in Tool view (target ≤ 40), lines per bullet (≤ 2), reading level of Tool-view text | A report per page; ties to W-14 |
| **Accessibility** (Y-06) | VoiceOver labels and order, contrast (WCAG 2.2 AA in light, dark and increased contrast), Dynamic Type to AX5, reduced motion, colour never alone | Pass/fail per screen; ties to B-09, B-10, B-13, B-25 |
| **Motion, haptics and feel** (Y-07) | Transitions, sheet and list behaviour, press states, haptic events (B-12), loading and empty states | A motion and haptics spec: durations, curves, when each haptic plays |
| **Words** (Y-08) | Labels, buttons, notices, errors: plain, specific, verbs on buttons, no review-status text (product-copy test) | A microcopy list with old → new |

Each finding becomes a ledger row (D-19) with its severity; severity 3–4 are fixed before Phase Z.

### Y-05 report: information density (8 December 2026, 83rd run)

Measured on the web export at 393 × 852 px (iPhone 15 width) by `scripts/line-audit.js`, which renders every library
page in Tool view, finds each block's text on screen and counts its rendered lines; words and reading level by
`npm run readability`. Per-page numbers: `ops/design/Y-05-LINES.csv` (blocks, blocks over 2 lines, most lines, most
words). Measured before the labor epidural page (M-17) was added: 643 pages, 13,346 blocks, 13,338 found on screen.

| Measure | Target | Now |
|---|---|---|
| Words per block | ≤ 40 | 0 of 13,380 over (W-14a) |
| Lines per block at 393 px | ≤ 2 | 5,009 of 13,338 over, on 542 pages: summary key points 478 of 794, Quick lines 601 of 918, At a glance rows 61 of 82, checklist items 3,869 of 11,544 |
| Reading level (Flesch-Kincaid grade) | none set | 10.5 for all Tool-view text (summary 13.0, Quick 10.5, glance 9.4, checklist 10.6); median block 12.3 |

Lines per block: 1 line 4,617; 2 lines 3,712; 3 lines 2,020; 4 lines 1,237; 5 lines 859; 6 or more 893 (most 10).
A block that fits in 2 lines has a median of 7 words and 9 words at the 90th centile; the longest 2-line block has 21
words. So "2 lines or less" at this width means about 9–12 words a bullet, against the 40-word limit. Over 3 lines:
2,989 blocks; over 4 lines: 1,752. Most over 2 lines: `gas-anticoag-table` (58), `cabg-step-by-step` (57),
`setup-cabg` (47), `setup-vats` (39), `setup-craniotomy-tumor` (35).

Reading level is reported, not targeted: drug names, units and abbreviations raise the syllable estimate, so the grade
reads high for any clinical text. It is a trend to watch after rewording.

What it means: every block is short enough to scan, but 38% wrap past two lines on a phone. Bringing them to two lines
is rewording about 5,000 clinical lines (each with a source and a Corrections row under the additive rule), or a
different target; the choice is the owner's (ops/OWNER-REVIEW.md, Y-05a).

## 3. The overhaul (Y-09 to Y-13)

- **Design system v2** (Y-09): type scale (iOS text styles so Dynamic Type works), spacing scale, colour tokens for
  light, dark and increased contrast, the section colours of M-10 as tokens, elevation, corner radii, iconography
  (consider SF Symbols through `expo-symbols` for a native look; the app uses Lucide today).
- **Component library** (Y-10, with B-15): buttons, chips, segmented controls, steppers, cards, list rows, sheets,
  sticky action footers, banners, empty states; each with states (pressed, disabled, loading, error) and a catalogue
  page (`/dev/components`, hidden in production) for review.
- **Native feel** (Y-11): native tab bar and large titles where Expo supports them; bottom sheets for create/edit
  (Capnolog's new-case sheet pattern); swipe actions on lists; press-and-hold quick actions; Liquid Glass materials on
  iOS 26 only if they keep contrast (verify the Expo SDK 54 support with `npx expo install`, never assume).
- **Motion and haptics** (Y-12): Reanimated-driven transitions within the spec, respecting reduced motion.
- **Re-skin every screen** (Y-13) to v2, tab by tab, with before/after screenshots in the row's evidence.
- **Usability sessions** (Y-14): 3–5 residents on TestFlight do the four journeys; findings become rows.

## 4. Tools and services worth adding (owner asked)

Ranked by value for this app. Prices and plan names change; check them before buying.

| Tool | What it adds | Account? | Recommendation |
|---|---|---|---|
| **Figma** + Apple's iOS UI kit (Apple Design Resources) + the **SF Symbols** app | A place to draw and compare screens before code, with Apple's own components; the Figma Dev Mode MCP server lets Claude Code read frames and tokens directly | Figma account (Dev Mode and its MCP server need a paid seat); Apple resources are free | **Yes**, if you or a designer will mock screens; otherwise sessions work from screenshots |
| **Mobbin** | Library of real app screens and flows (logging, onboarding, sheets, settings) to study patterns | Paid subscription | Useful for the audit's pattern study (Y-03); optional |
| **Maestro** | Scripted app flows on the iOS Simulator: taps, timings and screenshots for every journey, rerun after every change | Free CLI on a Mac with Xcode (cloud runs are paid) | **Yes**: it makes the flow audit (Y-04) measurable and repeatable |
| **Storybook for React Native** | A catalogue of every component and state | Free, no account | Good alongside Y-10; a simple in-app catalogue page also works |
| **Reanimated, Gesture Handler, expo-symbols, expo-haptics** | Motion, gestures, SF Symbols, haptics | Free libraries (no account) | Yes, as the overhaul needs them |
| **TestFlight** with 3–5 residents (Lookback or a recorded call optional) | Real users on real phones | Existing | **Yes** for Y-14 |

Nothing here may receive patient data; screenshots and recordings use synthetic cases only (D-07).

## 5. Order

Y-01 (this) → Phase W screens built → Y-02 → Y-03 → Y-04 → Y-05 → Y-06 → Y-07 → Y-08 → Y-09 → Y-10 → Y-11 → Y-12 →
Y-13 → Y-14 → fixes → Phase Z (final review, `ops/prompts/FINAL-REVIEW.md`) → Phase L.
