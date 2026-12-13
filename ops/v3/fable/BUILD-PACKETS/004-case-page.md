# Packet 004 · The case page on a view-model: stages, sections, provenance, tool row, depth

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | L (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class. The reference screen; every later screen copies its patterns. |

## Goal
The case page is three stages with collapsible sections, provenance on every item, a ranked tool row and one sticky action.

## Why
01 §7 #3; brief items 1 and 2 (the customised to-do and tool surfacing). 07 A4, A6.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/04-DESIGN-SYSTEM.md §5.1–5.4, §6.3
- ops/v3/fable/05-CASE-FLOW-SPEC.md §4, §5
- expo/content/caseWorkspace.ts (types; `applyCaseBuild`, `addRoomChecklist`, `addAttendingPrefs`, `owed`)
- expo/content/caseChecklists.ts (types, `checklistFor`)
- expo/content/caseRisk.ts
- expo/features/CaseWorkspace.tsx (to strangle; read what it renders, do not extend it)
- expo/app/case/[id].tsx and the OR tab's case rendering

## Spec
Pure view-model `caseView(case, { depth, stage, profile })` returning header chips, tool row (≤ 4), sections (fixed order, progress, items with provenance and ≤ 2 tools), sticky action, owed line. `sectionFor`, `kindFor`, `tierFor` as pure functions with the typed ids of 05 §4.2. New optional fields on `CaseItem` (validated as optional; no migration). Depth Full / Focused / Minimal. Stage switch Prep · In room · Log (Log stage shows the existing fields until packet 005). OR tab opens the same page at In room. Old `CaseWorkspace.tsx` stays reachable behind flag `legacyCasePage` until journeys pass, then is deleted in the same packet's last commit. A Haiku-class helper may label the 200-item fixture under this spec; the builder reviews it.

## Files to create or change
- expo/features/case/caseView.ts, sections.ts, tools.ts (new, pure)
- expo/features/case/CasePage.tsx and parts (new)
- expo/content/caseWorkspace.ts (type additions only)
- expo/app/case/[id].tsx, expo/app/(tabs)/or/index.tsx
- expo/tests/case-view.test.ts, expo/tests/fixtures/todo-labels.json (200 labelled items), tool-expectations.json
- scripts/surface-budget.js (case page enforced)

## Acceptance tests and evidence required
- Case page at 375×667: ≤ 7 controls and ≤ 40 words above the fold; ≤ 24 controls rendered with sections collapsed (was 88).
- Section agreement ≥ 90% and kind agreement ≥ 90% on the 200-item fixture; report the numbers.
- Tool row: expected tool shown ≥ 80%, shown tool expected ≥ 90% on the golden plans (fixture).
- Every item renders a provenance tag; suggested items show Accept and Dismiss and are never pre-ticked.
- Depth: lap chole fixture shows fewer items at Focused and Minimal; nothing removed from the record.
- Existing behaviour kept: tick, undo history, add item, add plan text, notes, delete; all existing case tests green.
- VoiceOver labels on section headers include progress; Reduce Motion path has no height animation (test).
- Planner journey re-measured and written in the ledger row.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-44 (case-specific, cited items; do not reword clinical text: placement and presentation only)
- D-48, D-55
- D-51
- D-12 (nothing withheld: depth filters the view only)
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
