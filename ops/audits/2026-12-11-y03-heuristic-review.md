# Y-03 heuristic review (11 Dec 2026, 117th run)

**What was reviewed:** the 21 main routes of the web export at iPhone 15 size (393×852), light mode
(`scripts/screenshots.js expo/dist --sizes 15 --schemes light`), plus the Y-04 flow walk
(`ops/audits/2026-12-11-y04-flow-audit.md`). **Against:** Nielsen's ten usability heuristics (Nielsen, 1994), Apple's
Human Interface Guidelines (navigation bars, tab bars: a tab's root has no back button, back sits at the top leading
edge), and the clinical context of IA §1 (gloved hands, interruptions, crisis). **Severity** (Nielsen): 0 not a problem,
1 cosmetic, 2 minor, 3 major, 4 catastrophe. One reviewer (the agent); a device pass is still needed (Y-02a, TestFlight
rows 211, 219).

No finding rated 3 or 4: crisis is 2 taps from every screen (Y-04), save has Undo, required fields are named before
Save, nothing is hidden behind a paywall or account.

| # | Finding | Heuristic | Sev | Row | State |
|---|---|---|---|---|---|
| 1 | Stack screens stacked the brand label, a Crisis button and a full-width "‹ Back" button above the title: the title started at 148 px on every pushed screen, and a full-width Back looks like a primary action | HIG navigation; #8 aesthetic and minimalist design; #4 consistency (v1 screens use a native header) | 2 | Y-03b | fixed: Back top left, Crisis top right, one row; title 148 → 84 px |
| 2 | The Log tab, a tab root, showed "‹ Back" (and Crisis) | HIG tab bars; #4 consistency | 2 | Y-03c | fixed: no Back on any tab root (test) |
| 3 | One control, two names: drug pages and other library pages said "Reading depth: quick / learn", setup pages "View: Quick / In-depth", Preferences "Default reading depth: quick / learn" | #4 consistency; #2 match with the user's words (CASE-WORKSPACE §2 says Quick and In-depth) | 2 | Y-03d | fixed: "View: Quick / In-depth" everywhere, "Default view" in Preferences |
| 4 | Plan and Library showed the same subtitle ("Clinical context, a little easier to find."): Discovery kept a "Prepare" branch after the tab was renamed Plan | #4 consistency; #6 recognition | 1 | Y-03e | fixed: Plan has its own subtitle again (the existing "Equipment, context and a shared plan.") |
| 5 | A Gas 2.0 crisis protocol showed the Crisis button, which only leads away from the protocol | #8 minimalist; error prevention in a crisis (#5) | 1 | Y-03b | fixed: no Crisis button on a protocol (`crisis={false}`) |
| 6 | Today opens with a tagline ("Your day, prepared." and a sentence) above the cases card on every visit; on SE the card starts at 170 px | #8 aesthetic and minimalist design | 1 | Y-03f | fixed (the sentence shows only on a clean phone; "Log a case" top 219 → 157 px) |
| 7 | Account says "Sign-in is not set up in this build." ("build" is developer language) | #2 match with the real world | 1 | Y-08 | fixed (118th run, `ops/design/MICROCOPY.md`) |
| 8 | Pediatric preparation subtitle "An explicit context. A carefully prepared workspace." says nothing about the page | #2; #8 | 1 | Y-08 | fixed (118th run, `ops/design/MICROCOPY.md`) |
| 9 | "Browse by type" chips are lower case ("all", "procedure", "drug") where every other chip is sentence case | #4 consistency | 1 | Y-08 | fixed (118th run, `ops/design/MICROCOPY.md`) |
| 10 | OR tab: "Source-reconciled summaries are not a substitute for complete algorithms…" uses an internal term | #2 | 1 | Y-08 | fixed with the same meaning (118th run, `ops/design/MICROCOPY.md`) |
| 11 | Today’s two template buttons (Y-04a) differ in height when one label wraps to three lines on SE | #8 | 1 | Y-09 | fixed (Y-09: Button `fill`; 66 and 86 px → 86 and 86 px at 375 px) |
| 12 | v1 screens opened by deep link on the web have no back control (no stack history); on the phone they are always pushed | — (web only) | 0 | — | not a problem on the phone |

## Measurements

- Title top on stack screens (393×852, first heading): 148 px → 84 px on /case/new, /library/drug-1, /or/crisis/mh,
  /board, /account; tab roots unchanged at 52 px.
- After the fixes: check 908/908, e2e 15/15, flow audit 24/24 budgeted flows within budget, a11y 20 routes axe 0 and
  0 small targets, screenshots SE light and dark 8 shots 0 faults.
