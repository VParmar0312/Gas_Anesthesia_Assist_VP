# Packet 003 · One Capture sheet for every input

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class. Merges four flows and touches the de-identification review; judgment needed on what must not regress. |

## Goal
Paste, dictation (keyboard mic for now), a board, or a few typed words all start in one sheet and end on a case page; the privacy review is inline.

## Why
01 §7 #4 and #5; ledger Z-02a, Z-02c; E-06a, W-08.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/04-DESIGN-SYSTEM.md §6.2
- ops/v3/fable/05-CASE-FLOW-SPEC.md §2
- expo/app/paste-plan.tsx, expo/app/pre-chart.tsx, expo/app/board.tsx, expo/app/case/new.tsx
- expo/features/DeidReview.tsx, expo/utils/deidentify.ts (API only)
- expo/content/caseWorkspace.ts (`startFromText`, `startFromPlan`), expo/content/firstDetail.ts, expo/content/acgme/board.ts (`parseBoardLine`)
- expo/features/AiAsk.tsx, expo/content/aiConsent.ts
- expo/features/CaseEditorSheet.tsx (the shared sheet, Y-11b)

## Spec
New route `/capture` (sheet). `readCapture(text)` dispatcher: board (≥ 2 board-shaped lines) → note → few words. Field first; one privacy line; one suggestions line (first use opens the existing consent disclosure in a sheet: wording unchanged, D-57); 'When' chips; primary 'Build case'; text button 'Just log it' (wired in packet 005; hide behind a flag until then). Inline identifier strip only when something was removed, with 'keep as attending' for a staff name. Old routes redirect to `/capture?mode=…`. Fix Z-02a: Build never silently stays on the page; missing fields are not a reason to refuse (they become questions at logging). Add the test in 05 §2.3 item 5 (an age token always yields an age band).

## Files to create or change
- expo/app/capture.tsx (new)
- expo/features/capture/* (new: view-model `readCapture`, `CaptureSheet`, `IdentifierStrip`)
- expo/app/paste-plan.tsx, pre-chart.tsx, board.tsx, case/new.tsx (become redirects)
- expo/content/routes.ts
- expo/tests/capture.test.ts, existing paste/board/first-detail tests stay green
- scripts/review-journeys.js, scripts/flow-audit.js (add capture flows)

## Acceptance tests and evidence required
- Journeys: pasted note → case page in 3 taps (was 6); three words → case in 3 taps + typing; 3-line board → 3 cases in ≤ 4 taps.
- Words above the fold on the sheet ≤ 30; the text field is above the fold at 375×667.
- `eval:deid`, `eval:board`, `eval:plans`, `eval:first-detail` unchanged or better; MRN/DOB recall 100%.
- A clean note shows no review step; a note with a name shows the strip and needs exactly 1 extra tap.
- No vendor or model name on the sheet (string test); the disclosure sheet keeps its current text.
- Deep links and Siri inbox paths still resolve (routes test).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07 (nothing kept or sent before de-identification; original text never stored)
- D-51, D-57 (consent in flow)
- D-53 (one request per input)
- No live model calls in tests
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
