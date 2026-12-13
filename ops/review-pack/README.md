# Review pack for the final review (Z-03)

Prepared 13 Dec 2026 in run 132 (row Z-02, `ops/prompts/FINAL-REVIEW.md` §2) from `main` at 9b54c7a. Synthetic data
only (D-07); no product code was changed. Regenerate the screens with `node scripts/review-pack.js` and the timed
journeys with `node scripts/review-journeys.js --json` (both against `npx expo export --platform web`).

| File | What it holds |
|---|---|
| `INVENTORY.md` | Every route: purpose, ledger rows, words and controls above the fold, text styles and colours, taps from launch, AX5 comparison |
| `screens/` | 151 PNGs: 35 routes × iPhone SE and 15 Pro Max × light and dark, AX5 for Today, Plan, case page, Log, Library, first launch |
| `CONTACT-SHEET.png`, `CONTACT-SHEET-ALL.png` | SE light + AX5 tiled with labels; every screenshot tiled |
| `FLOWS.md`, `journeys.json` | Timed journeys (Logger, Planner, Power, Learner), budgets, findings, what was not measured |
| `CASE-FLOW-TODAY.md` | Each input (paste, dictate, board, one detail, manual): screens, taps, seconds, model role, files, eval scores |
| `METRICS.md`, `screens-metrics.json` | Checks, tests, accessibility, contrast, performance, bundle, readability, eval numbers |
| `AUDIT.md` | Phase Y design-audit findings and their state; new observations |
| `DECISIONS-DIGEST.md` | D-01 to D-58, one line each, with what still binds |
| `FEEDBACK.md` | Owner feedback items and their rows; App Store and tester state |
| `COMPETITORS.md` | Capnolog in full, ACGME app, ~20 App Store anesthesia apps, gaps nobody fills, sources |
| `TEXTBOOK-DIGEST.md` | 64 textbook-mined features with book, chapter and Gas status |

Also read: `ops/v3/STATE-OF-2.0.md` (generated this run), `ops/design/DESIGN-AUDIT.md`, `ops/design/IA.md`.
