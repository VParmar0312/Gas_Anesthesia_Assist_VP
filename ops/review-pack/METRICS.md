# Metrics

Measured 13 Dec 2026 (run 132) on `main` at 9b54c7a, Linux cloud container, Node 24.22.3, npm 11.19.1, Expo SDK 58
(`expo ~58.1.2`), React Native 0.88.2, Playwright 1.63.0 Chromium. Every number below was run in this session unless
the row says "from run 131". Commands are in `ops/HANDOFF.md` §3.

## Build health

| Check | Result | Expected (HANDOFF §3) |
|---|---|---|
| `npm ci` | exit 0 | exit 0 |
| `npm run check`: TypeScript | clean | clean |
| `npm run check`: ESLint | 0 warnings | 0 |
| `npm run check`: unit tests | **1067 / 1067 pass**, 178 test files, 18.5 s | 1067 |
| `npm run check`: content structure | "Content structure valid" | same |
| `npm run test:e2e` (Chromium on the mock ACGME pages) | **17 / 17 pass**, 5 files | 17 |
| `npx expo export --platform web` | exit 0 (cdp.expo.dev blocked by the network policy; not needed for the export) | exit 0 |
| `npm audit` | **9 moderate, 0 high, 0 critical** (css-what via react-native-svg, minimatch via @expo/fingerprint, uuid via @expo/ngrok, B-06a) | 9 moderate |
| `python3 scripts/ledger.py summary` | **620 / 874 rows done** | 620 / 874 |
| Source size | 75,611 lines in `app/ features/ components/ services/ utils/ content/`; 32 dependencies, 11 dev dependencies | — |

## Size and speed (web export as a proxy; the iOS binary was not measured here)

| Metric | Value | Note |
|---|---|---|
| Web export total | 12 MB (`expo/dist`) | |
| JavaScript | 5,567,022 bytes in 51 files; largest `__common` 3.76 MB (990 KB gzip), `entry` 1.14 MB (300 KB gzip) | Hermes bytecode on iOS differs |
| Bundled assets | 6.34 MB (`dist/assets`: fonts, atlas images, illustrations) | Atlas inventory: 80 local files (H-35a) |
| First content, Today (4× CPU throttle) | 1,025 ms, 307 DOM nodes, 20.7 MB heap | `scripts/perf-check.js` |
| First content, Log with 0 / 300 / 1,000 cases | 939 / 1,254 / 1,315 ms; one filter change 115 / 129 ms | |
| First content, Plan | 1,098 ms, 685 DOM nodes | |
| iPhone cold start | **not measured** | Needs the device or Simulator (X-13 needs the Mac) |

## Readability and density (W-14, Y-05)

| Metric | Value |
|---|---|
| Library pages / text blocks | 663 pages, 13,540 blocks |
| Blocks over 40 words (Tool view) | **0** (the test fails on any) |
| Flesch-Kincaid grade, by view | glance 7.7, quick 10.7, checklist 10.6, summary 12.9, all 10.5 |
| Words above the fold per screen (SE, light) | median 52 across 35 routes, range 19–143; highest `case-plan` 143, `paste-plan` 130, `my-checklists` 81, `case/:id` 80 (`INVENTORY.md`) |
| Controls rendered per screen | up to 105 (`/or`), 88 (`/case/:id`), 78 (`/case-plan`) |
| Lines over two per block (Y-05 baseline, from run 127) | 5,009 of 13,338 blocks over 2 lines on 643 pages; not re-run (slow) |

## Accessibility and visual system

| Check | Result |
|---|---|
| axe on 26 routes (`scripts/a11y-audit.js`) | **0 nodes with violations, 0 targets under 44 px, 0 page errors** |
| Contrast, standard theme, 26 routes × light and dark (`scripts/contrast-audit.js`) | **3,188 text elements, 0 under 4.5:1, minimum 5.42:1** |
| Style inventory, 21 routes × light and dark (`scripts/style-inventory.js`) | 9 font sizes (12–28 px), 5 weights, 3 families, 13 text colours light / 14 dark, 20 backgrounds, 6 radii, 19 paddings, 4 gaps |
| Tap budgets (`scripts/flow-audit.js`) | **24 of 24 within budget**, 0 page errors |
| Screenshots (`scripts/review-pack.js`) | 151 shots, 0 failures, 0 page errors |
| Device-only checks (VoiceOver order, Dynamic Type on iOS, Voice Control, haptics) | not measurable here; queued in `ops/TESTFLIGHT-REVIEW.md` |

## Model and parser accuracy (offline, no model calls)

| Eval | Result | Target |
|---|---|---|
| De-identification (`eval:deid`) | **252 / 252 recall, 0 false positives** (17 identifier kinds) | 100% recall |
| Board line parser (`eval:board`) | identifiers removed 42/42, procedure words kept 41/41 | — |
| Plan rules (`eval:plans`, 52 golden plans) | anesthesia 49/52 (94%), age band, ASA, emergency, category 52/52 | 95% ACGME fields |
| First detail rules (`eval:first-detail`, 21 normal lines) | 14/21 every field right; misses on ASA and category | — |
| E-24 field agreement (`eval:accuracy`) | four fields below target (plan anesthesia 49/52; first-detail anesthesia 22/24, ASA 20/24, emergency 22/24), two evidence gaps (deployed prompt E-23a, citation sample E-22) | 95% / 90% |
| Case builder (Claude), from run 131 | 52/52 every field on prompt 2026-12-09b; live prompt 2026-12-12d **not re-measured** | — |

## Feedback and backlog

| Metric | Value |
|---|---|
| Open GitHub `feedback` issues | **0** (none ever filed) |
| Testers | 0 (L-12 todo) |
| App Store v1.0.0 | 2 ratings, 5.0 |
| Content and device checks waiting for the owner or attendings | `ops/TESTFLIGHT-REVIEW.md` (322 lines) |
| Ledger rows not done | 254 of 874 (largest open phases: C accounts 29, K ideas 29, J textbook features 23, I program side 20, L hardening 20, B design 20, E paste-to-plan 19) |
