# Packet 002 · Flowline foundation: roles, tokens, flags, core components, surface budgets

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class. Sets the pattern every later screen copies. |

## Goal
The design system of 04 exists in code and in the catalogue, with guards, before any screen adopts it.

## Why
01 R1, R2, R8, R9: no enforced hierarchy or budgets. 07 A8, A10.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/04-DESIGN-SYSTEM.md §2–§5, §8, §9
- expo/constants/theme.ts
- expo/components/ui/index.tsx and clinical.tsx (existing Button, Chip, Accordion, symbols)
- expo/tests/design-tokens.test.ts, expo/tests/catalogue.test.ts
- expo/app/catalogue.tsx
- scripts/review-pack.js (how words and controls above the fold are measured)

## Spec
04 §2.1 roles and provenance; §2.3 OR-dim palette (values and ratios given); §2.7 motion tokens; §4 action hierarchy; components §5.1–5.4, 5.8, 5.9, 5.13 (`Rail`, `NumberChip`, `ProvenanceTag`, `ChecklistSection`, `TodoItem`, `ToolChip`, `CaseCard`, `EvidenceBadge`, `DeepDive`). Run 133 may already have added `roles()` and the `orDim` palette to theme.ts with tests: check `git log -- expo/constants/theme.ts` and extend, do not duplicate. New `expo/content/flags.ts` (typed map, defaults off, override only from /catalogue). New `scripts/surface-budget.js`: for each tab root and the case page at 375×667, fail when controls or words above the fold exceed 03 §4.4 (start in report-only mode for screens not yet redesigned; a screen moves to enforced when its packet lands).

## Files to create or change
- expo/constants/theme.ts
- expo/components/flow/*.tsx (new folder, one component per file, index.ts)
- expo/content/flags.ts
- expo/app/catalogue.tsx
- expo/tests/design-tokens.test.ts, expo/tests/flow-components.test.ts, expo/tests/flags.test.ts
- scripts/surface-budget.js
- ops/design/TOKENS.md (one pointer line to 04)

## Acceptance tests and evidence required
- Every role resolves in light, dark and OR-dim and meets 4.5:1 on its fill and on surface (test computes it).
- `tones.purple` and `tones.rose` are not imported outside constants/ and components/ (token guard).
- Each new component appears in /catalogue in all its states; catalogue test passes.
- Static test: no route file renders more than one primary button variant (report-only list of current offenders committed).
- SF Symbol names in 04 §2.6 checked in the SF Symbols app or replaced; note which were checked.
- axe and contrast audits on /catalogue: 0 findings.
- No screen changes yet: screenshots of the five tabs are pixel-identical before and after.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-51 (purple = Suggested only)
- D-12 (no v1 value or screen content changes)
- No new dependencies (propose instead)
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.

## Notes
Use the frontend-design and Expo/React Native skills as advice only.

## Status (run 133)
Built: roles, `orDim`, flags, the nine components with catalogue entries and tests, `scripts/surface-budget.js`
(report-only). Not built: the static one-primary-button report (see `ops/BATON.md`), any screen adoption, the native
check. `QuestionSheet` and `LogConfirmCard` belong to packet 005.
