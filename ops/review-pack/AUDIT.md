# Audit: Phase Y findings and what was fixed

Phase Y (design audit and overhaul) is **35 of 50 rows done** (1 in progress) on 13 Dec 2026. Plan and method:
`ops/design/DESIGN-AUDIT.md`. Source audits: `ops/audits/2026-12-11-*.md` (heuristic review, flow audit, screenshot
review, style inventory, states audit, accessibility). Re-measured in run 132: flow, axe, contrast, style, screenshots
(`METRICS.md`). One reviewer did the heuristic pass (an agent); no resident or designer has reviewed the app yet.

## Findings and their state

| Part | Finding (severity 0–4, Nielsen) | Row | State, with before → after |
|---|---|---|---|
| Heuristic (Y-03) | No severity 3 or 4 found | — | — |
| | Stack screens stacked brand, Crisis and a full-width Back above the title (2) | Y-03b | fixed: title top 148 → 84 px |
| | Log tab root showed Back (2) | Y-03c | fixed, tested |
| | One control, three names (reading depth / view) (2) | Y-03d | fixed: "View: Quick / In-depth" everywhere |
| | Plan and Library shared a subtitle (1) | Y-03e | fixed |
| | Crisis button on a crisis protocol (1) | Y-03b | fixed |
| | Today tagline above the cases card on every visit (1) | Y-03f | fixed: "Log a case" top 219 → 157 px |
| | Developer words and vague subtitles (1) | Y-08 | fixed (`ops/design/MICROCOPY.md`) |
| | Today template buttons of unequal height on SE (1) | Y-09, Y-04c | fixed: 66/86 → 86/86 px, now 62/62 px |
| | OR tab on SE: first crisis card half under the tab bar | Y-03a | fixed |
| Flow (Y-04) | Template log from Today took 3 taps (budget 2) | Y-04a | fixed: 3 → 2 taps, human ≈ 7.7 → 5.1 s |
| | Crisis from a v1 screen via All tools took 3 taps | Y-04b | fixed: 3 → 2 |
| | Result now | Y-04 | **24 of 24 budgeted flows within budget** (re-run in 132) |
| Screens (B-22) | Library tiles broke long words mid-word | B-22 | fixed: 2 shots → 0 |
| Style (Y-02, Y-09) | 16 font sizes, 16 radii, 28 paddings, 9 gaps; navigation painted a light background in dark mode | Y-09, a184cc0 | fixed: now 9 sizes, 6 radii, 19 paddings, 4 gaps; 44 → 0 stray backgrounds |
| | v1 screens used 10–11 px text (113 elements) | Y-02b | fixed: 12 px minimum (calculator tabs 11 px) |
| Density (Y-05) | 0 of 13,380 blocks over 40 words, but 5,009 of 13,338 over 2 lines at 393 px | Y-05a | **open, owner choice** (reword about 5,000 clinical lines with sources, or change the target) |
| Accessibility (Y-06) | Contrast 0 under 4.5:1; increased contrast reaches 7:1 | Y-06a | done |
| | Role-less controls 120 → 0; 107 controls expose state | B-10 | done |
| | Largest Dynamic Type on a device | Y-02a | **open** (device) |
| States (B-20) | Damaged storage read as "empty" on 4 screens, "no longer saved" on 4 | B-20d | fixed: notice on all 11 screens that read data |
| Motion (Y-07, Y-12) | Spec written and built; reduced motion respected | Y-07, Y-12 | done; feel unverified on a device |
| Native feel (Y-11) | Native tab bar, large titles, swipe actions, Liquid Glass | Y-11, Y-11a, Y-11c–e | **open**; shared bottom-sheet editor in progress (Y-11b) |
| Usability (Y-14) | 3–5 residents on TestFlight | Y-14 | **open** (no testers) |
| Onboarding (Y-16–Y-22) | Welcome tour: memo and six scenes done; animations, screens, tips, guides, measurement open | Y-17–Y-22 | **open**; tour kept outside the app pending owner approval |

## Seen in the run 132 screenshots and measurements (facts for Pass 1, not judged here)

1. **AX5 text (emulated):** on Today, Plan and Library at iPhone SE the title and subtitle fill the first screen; no
   action is above the fold (`today__se__light__ax5.png`). The Log title breaks mid-word ("Reside / nt case / log").
   The case page shows only the title, date and "Before the case (4 to" (`case-id__se__light__ax5.png`).
2. **Most words above the fold:** `case-plan` 143 (consent and what is sent), `paste-plan` 130 (what is read, what is
   sent, what is kept), `my-checklists` 81, `case/:id` 80. Median across 35 routes: 52.
3. **Most controls on one screen:** `/or` 105 rendered, `/case/:id` 88, `/case-plan` 78, `/appstore/references` 72.
4. **Text styles above the fold:** up to 13 distinct on `/catalogue` (by design), 11 on the v1 MH protocol, 10 on
   `/plan`, v1 pediatric and airway; Gas 2.0 tab roots 7–10.
5. **First launch** (`first-launch__se__light.png`): "How will you use Gas?" card with three choices and a fourth
   ("All of it") cut by the tab bar, then "About your training".
6. **Two crisis lists exist:** the 2.0 OR crisis chips and the v1 "Crisis protocols (v1)" list (D-12 keeps v1); both
   reach MH in 2 taps.
7. **Account screen** says sign-in is not available in this version (19 words, 2 controls): C phase is off.
8. **`/catalogue`** (component catalogue) has no link in the app; it is a deep-link developer screen.
9. **Planner journey:** a typed attending or site on the case page needs its own Save tap; "Case done · log it"
   otherwise logs the case with that field owed (`FLOWS.md`).
