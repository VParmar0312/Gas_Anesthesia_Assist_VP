# Packet 010 · Welcome demo, onboarding questions, feedback button, saved sites

| | |
|---|---|
| **Phase** | 2.0 · Stage 1 |
| **Size** | S (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Sonnet-class. Small, specified. |

## Goal
First run shows the product working on a synthetic note, then asks training year and site; a feedback button exists.

## Why
01 §5 onboarding; Z-02e; Y-18; J-FEEDBACK; W-12 (rescoped).

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/03-VISION-AND-IA.md §6
- ops/design/WELCOME-TOUR.md (scenes from Y-16)
- expo/app/(tabs)/today/index.tsx (first-launch cards)
- expo/app/today/about.tsx (Preferences)
- .github/ISSUE_TEMPLATE/feedback.yml

## Spec
Screen one: Capture pre-filled with a synthetic note and 'Build' → the case page assembles. Then one sheet: training year (sets depth) and site (saved sites; free text now). Feedback: a row in Preferences and a header item on TestFlight builds that opens a prefilled note (screen name, build commit; no case data) the resident can send through the share sheet or the GitHub form. Hide `/account` while sign-in is unavailable.

## Files to create or change
- expo/features/welcome/*
- expo/app/(tabs)/today/index.tsx
- expo/tests/welcome.test.ts

## Acceptance tests and evidence required
- First launch at 375×667: nothing cut by the tab bar; first action above the fold.
- Demo uses synthetic text only and makes no network call (test).
- Depth follows the chosen year; changing it later works.
- Feedback note contains no case text (test).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-07
- D-25 (never fill in a real name)
- D-46 (feedback via the issue form)
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
