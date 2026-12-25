# Verification: audit of "or-crisis-tools" (OR tab, crisis, tools, v1 screens)

Written 24 Dec 2026 by a read-only adversarial verifier. No repository file was changed.

Where this file is: plan mode allowed writes to this one file only, so the table is here and not at
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/verify-or-crisis-tools.md` (that path was not written).

Audit checked: `/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-a28b493b17ff6320a.md`.
HEAD: `9226b725` on `claude/ultracode-s6`. Paths below are relative to `/Users/viren/Developer/Gas-TestFlight/`.

## One-screen summary

- The audit's facts about the code hold in most places. 15 ranked findings: 6 confirmed and new, 2 already have a
  ledger row, 4 partly right, 3 conflict with a recorded decision, a program statement or a pinned test.
- Four factual errors in the audit:
  1. "Active events is far down the page" is stale. S-463 (commit `6aaf7130`, 24 Dec) moved it right under the Crisis
     chip (`expo/app/(tabs)/or/index.tsx:239`, `:295-296`). The shot cited is from 22 Dec.
  2. "OR-dim already has a home in Preferences" is false. Only glove mode is there
     (`expo/app/(tabs)/today/about.tsx:433-453`); `orDim` is written only in `or/index.tsx`.
  3. "The tools exist" for LAST lipid arithmetic is false. No lipid calculator exists in `expo/content/tools.ts` or on
     the v1 crisis page. Only `mtp-tally` exists (`content/tools.ts:1970`).
  4. "Ten tiles in view on an SE" for the crisis grid is not supported. From the SE shot the grid would have about
     380 pt, which is 6 whole tiles of 88 pt (8 with a cut row), fewer with a contacts strip above.
- Three proposals the audit marked "no decision needed" do need one: storing tick times (program U4.5 says "nothing
  new stored", and a test pins it), the Apfel hero change (a pinned safety rule), the filled Crisis capsule (a pinned
  test, and Today's layout).
- Big idea 2 (one weight, every dose on a crisis page) conflicts with `ops/REGULATORY.md:55` ("No patient-specific
  dose in a crisis screen"), program U7.1 ("nothing on crisis pages"), D-108 and `tests/dose-for-weight.test.ts:177`.
- The audit under-ranked one live rule break: `expo/features/Labs.tsx:17-19` shows "ADULT REFERENCE DRAFT" and a
  review-status sentence to users today (AGENTS.md Part 2 §5, program §5 rule 10). No ledger row.

## What I looked at

Screenshots viewed first-hand (24): native `scratch/ultracode/s6/shots/native/s7/t-or.png`, `t-mh.png`;
`s6/shots/native/cr-mh-now.png`, `cr-or2.png`; `s10/shots/c-or.png`; `s4/native/apfel4.png`;
`s5/native/end/` `pro_dark_default_or`, `pro_light_default_or-crisis`, `se_light_default_or-crisis`,
`pro_light_default_or-tools`, `pro_light_default_tool-apfel`, `se_dark_largest_or-crisis-mh`,
`se_dark_largest_or-tools`, `se_light_largest_or`, `pro_dark_default_appstore-crisis-high-spinal`; web export
`or__se__light`, `or__promax__dark`, `or-crisis-malignant-hyperthermia__promax__dark`, `tool-local-max__se__dark`,
`appstore-crisis-malignant-hyperthermia__se__dark`, `appstore-calculators__se__light`, `today__se__light`; glove mode
(web) `scratch/ultracode/s4/shots/u4-2/after/fix8-nocase-glove-on/or__se__light.png` and
`scratch/ultracode/s5/bash/glove/01_or_crisis.png`.

Code read: `or/index.tsx`, `or/tools.tsx`, `or/crisis/index.tsx`, `or/crisis/[protocolId].tsx` (all whole),
`features/CrisisChip.tsx`, `DoseJump.tsx`, `Labs.tsx`, `utils/crisisSteps.ts`, `components/ui/Check.tsx`,
`components/shell/NativeShellTabs.ios.tsx`, `content/crisisList.ts`, parts of `ToolPanel.tsx`, `content/toolLive.ts`,
`Button.tsx`, `PressableScale.tsx`, `Segmented.tsx`, `services/data.ts`, `constants/theme.ts`, and the tests
`crisis-page-pins`, `or-crisis-steps`, `crisis-chip`, `or-room`, `tool-live`, `tool-groups`, `haptics`.
Decisions and rules: D-12, D-14, D-51, D-60, D-61, D-74, D-75, D-86, D-97, D-108, D-109, D-118; program §3, §5, U4.5,
U7.1, the optional track; `ops/REGULATORY.md` §2 and §3; `ops/design/MOTION-HAPTICS.md` §3.

Not done: no build, no simulator, no VoiceOver, no web request. Sizes below marked "estimated" are from screenshots.

## Ranked findings

Verdicts: confirmed-new, confirmed-has-row, partly, refuted, conflicts.

| Id | Proposal | (a) True at HEAD? | (b) Ledger row | (c) Decision, rule or pin touched | Verdict |
|---|---|---|---|---|---|
| 01 | C1 step row: the number is the tick | Yes. Tick label under every step (`[protocolId].tsx:427-434`), 24 pt mark (`Check.tsx:75`), five shields (`:138`), one step on an SE first screen (`s7/t-mh.png`) | None for the redesign. S-089 (in progress) is the unit that built the page | Pins: `crisis-page-pins.test.ts:28` (label literal stays in the file), `or-crisis-steps.test.ts:256` (title and subtitle form), `:375` (shield and numbered title). Auditor named the S-089 pin. The text contradicts itself: "the whole row is the checkbox" and "the tick itself is the circle; a tap on the title reopens". A whole-row checkbox would also wrap the dantrolene field and buttons of step 3. The 130 pt per step is an estimate, not measured; step 3's helper is left out of it | confirmed-new |
| 02 | C3 keep tick times in the session | Yes. `tickedAt` is page state (`[protocolId].tsx:196`); summary writes "ticked (time not kept)" (`crisisSteps.ts:165`). Narrower than stated: a tab switch keeps the page mounted; Back, a reload or the app being ended loses the times | None | Program U4.5 says "a copied summary of step titles and clock times, nothing new stored" (`ULTRACODE-PROGRAM.md:552`). Pins: `or-crisis-steps.test.ts:83` ("the session gains no field"), `:261-262`, `:73`; `crisis-earlier-event.test.ts:72`. The audit says "decision needed: none"; that is wrong | conflicts |
| 03 | C4 keep the screen awake during an event | Yes. No keep-awake import anywhere in `expo/` (searched) | None open. U4.2 in S-086 says "keep-awake only if approved at the pause" | D-97; pin `or-room.test.ts:186-187`. Program §2 line 134 and `ops/OWNER-REVIEW.md:409` list keep-awake as "already in the binary, default yes", asked at the pause and not recorded as answered. "Needs a TestFlight build" is not verified: `expo-keep-awake` is in `node_modules` as a dependency of `expo` | conflicts |
| 04 | B1 two-column crisis grid, notice under it | Partly. 13 same shields: yes (`features/Discovery.tsx:137-138`). 2 rows and a cut third on an SE: yes (`s5/.../se_light_default_or-crisis.png`). "10 tiles on an SE": no, about 6 whole (estimated) | S-192 (blocked, GAS2-S4-4) covers the largest text only | Pins: `or-crisis-steps.test.ts:316` (notice "directly above the grouped list"), `:167` (13 rows), `crisis-chip.test.ts:58-61` (`EntryRow` map), `v1-shell.test.ts:28`. GAS2-S4-4 choice (b) is "at those sizes only"; the audit applies it at every size, which is a new question. Dropping the summary line removes the recognition cues | partly |
| 05 | A1 Crisis as a filled capsule on OR and Today | Yes for the look (`s7/t-or.png`, `s5/.../pro_dark_default_or.png`: outline only in OR-dim; `CrisisChip.tsx:17-25`) | None. S-146 item 1 (todo) is the header Crisis only | Pin: `crisis-chip.test.ts:16-21` requires `<Button subtle danger title="Crisis"`; `colour-meaning.test.ts` counts rose uses by file. On Today the chip is a small chip in the tools row (`crisis-chip.test.ts:31-40`, `shots-web/today__se__light.png`); a full-width 56 pt red bar changes Today's layout and sits beside its one focal control. The audit says "decision needed: none"; the pin table and an owner look are needed. The filled danger look already exists (`Button.tsx:124-126`) | partly |
| 06 | C6 dantrolene helper with an in-page number pad | Yes. System decimal pad (`[protocolId].tsx:324`); 5 taps, 2 keystrokes and a keyboard dismiss after the page opens. v1 shows 175 mg at a default 70 kg on open (`shots-web/appstore-crisis-malignant-hyperthermia__se__dark.png`) | None. S-526, S-530, S-659 (done) built Done and Next for the system pad | Gates kept, so `crisis-page-pins.test.ts:33-39` holds. "Result as the hero in title1" conflicts with `or-crisis-steps.test.ts:266` (results are numeral rows, not cards) and with `ops/REGULATORY.md:55` and §3 rule 2 (a patient-specific dose on a crisis screen is the item under GAS2-10). A custom pad loses paste, hardware keys and the system's VoiceOver keys unless built for them | partly |
| 07 | C2 a footer from the first second | Yes. Footer only with a session (`:571`); the event card holds up to five full-width buttons (`:447-570`); "60:30" after an hour (`:626-627`, `s6/.../cr-mh-now.png`) | None | Pins: `or-crisis-steps.test.ts:114`, `:155`, `:237-250` ("the full caveat stays in the event card"), the S-411 double-tap test. A one-tap "Start clock" drops today's confirm, and only a stray tick is undone (`crisisSteps.ts:41-66`), not a stray start. An always-on footer costs about 115 px of an SE screen (estimated from `cr-mh-now.png`) before any event, against finding 01's own goal, unless the tab bar also goes | confirmed-new |
| 08 | E1 inputs first, scope notice under them | Yes. `ToolPanel.tsx:249` draws the scope first; 6 lines on Apfel (`s5/.../pro_light_default_tool-apfel.png`), 9 on local-max (`shots-web/tool-local-max__se__dark.png`) | S-423 (todo) covers the largest text: first sentence with "More" above the inputs, whole note under them | D-60 (amber states a page's limits); pin `colour-meaning.test.ts:678`. Auditor flagged the owner decision. At default size the move is new | confirmed-has-row |
| 09 | E2 yes/no as answer rows | Yes. Four stacked label-and-chip rows; the fourth is under the tray (`s4/native/apfel4.png`) | None | `components/ui/Segmented.tsx:10-14` records "Choosing a value in a form stays with Choice" and gives segments the tab role. Build it as a Choice variant with radio semantics, not by extending Segmented | confirmed-new |
| 10 | E4 the outcome as the hero, with a scale | Yes for the look: "4 of 4" is the hero, "about 80% (high)" the small row (`apfel4.png`) | S-422 (done) fixed the spoken order only | Conflicts with a pinned safety rule. `content/toolLive.ts:249-253`: a value with words first is never a hero. Pins: `tool-live.test.ts:314`, `:377`, `:384` (the source of `splitResult`), `:704-705` ("an answer-row tool has no hero"). "A change of that table" is wrong: an `ANSWER_ROW` entry gives a body-size lead, not a title1 hero. The risk scale is a new drawing of a clinical number and needs its source | conflicts |
| 11 | B3 contacts strip and MH hotline | Yes. No contact on `/or/crisis`; plain text on the protocol page (`:410-412`) and far down OR (`index.tsx:317-319`); v1 hotline is not tappable (`appstore/crisis/index.tsx:94-100`) | S-094 (todo): "an emergency-contact prompt on the crisis list" | The hotline on a 2.0 page is a new statement that needs a cited source (AGENTS.md Part 2 §6); D-118 has the owner writing to MHAUS. The number is for the US and Canada; the 2.0 anaphylaxis page cites a UK algorithm, so say where it applies. `emergencyContact` is free text, so `tel:` needs a parse rule and a test | confirmed-has-row |
| 12 | D2 pinned and recent on Tools | Yes. Opens are recorded (`tools.tsx:99`), the star is on the tool page (`app/tool/[id].tsx:43`), neither shows on Tools | None | The `/or/tools` first-screen bound is 11 controls (S-091, GAS2-S4-5); six rows with star toggles go over it. D-61 forbids raising a budget | confirmed-new |
| 13 | E5 a tray that fills and moves | Yes. No `Animated` or `LayoutAnimation` in `ToolPanel.tsx` (searched) | None | Tokens exist (`constants/theme.ts:110`). The partial strings are drawn at `ToolPanel.tsx:225-227`; new tray words count against the surface budget | confirmed-new |
| 14 | F1 room mode | Partly. Three settings in two places: yes. "Glove mode changes heights only": no, v1 sliders become steppers (`components/ui/AdaptiveSlider.tsx:6-8`, B-28 done) | None. Y-11a (todo) is the native bar's fixed height | D-97 for awake. One switch cannot take full effect at once: glove mode moves the app to the JavaScript tab bar at the next launch (`content/shell.ts:44-49`). Pins: `or-room.test.ts:59`, `:274-279`. Ending itself changes a setting the resident chose | partly |
| 15 | G1 v1 chrome on Flowline tokens | Yes. 8-button grid and bordered cards (`shots-web/appstore-calculators__se__light.png`) | None. S-009 (done) put v1 in the new shell | D-12, as the auditor says: layout of the v1 screens is the owner's call. Program §5 rule 4 covers the `.v1.ts` content only. `v1-shell.test.ts:95` and `v1-text-size.test.ts` would need the table | conflicts |

## Big ideas

| Id | Idea | Check | Verdict |
|---|---|---|---|
| big-1 | Crisis run mode (C1, C2, C3, C4, C9) | Sum of 01, 02, 03, 07. Hiding the tab bar (C9) removes the one way to look something up without leaving the page, which is what loses tick times today; do C3 first. `NativeShellTabs.ios.tsx:89` sets `minimizeBehavior="never"` on purpose (rule 5: chrome stays put), so the minimise API exists in the installed router | partly |
| big-2 | One weight, every dose on a crisis page | Conflicts with `ops/REGULATORY.md:55` ("No patient-specific dose in a crisis screen") and §3 rule 2; program U7.1 "nothing on crisis pages" (`ULTRACODE-PROGRAM.md:616`); D-108 "never on a crisis page"; D-109 (switch off until the attending's review); `tests/dose-for-weight.test.ts:177`. LAST and anaphylaxis doses are banded by weight, age and route (`content/crises.ts`), so one product per step is a clinical rewrite | conflicts |
| big-3 | The crisis grid with contacts | As 04 and 11. Tile count on an SE is overstated | partly |
| big-4 | A crisis Live Activity | Rows: K-03 (todo, moved to 3.0-1) and P-06 (in progress; `ops/design/WIDGETS.md` says no-go for 2.0) are for a case timer. D-97 (`expo-widgets`). WIDGETS.md rule 1: counts only while the app lock is on; a protocol name on the Lock Screen needs its own threat-model row. Apple caps an activity at 8 h; Gas's event limit is 6 h. The caveat "not a dosing alarm" must travel with the time | partly |
| big-5 | Room mode | As 14 | partly |

## Lower-ranked items

| Id | Check | Verdict |
|---|---|---|
| A2 room toggles | "Display" names nothing: true, and pinned as the one-word default (`or-room.test.ts:274`). OR-dim has no home in Preferences (false claim). Two toggles add a control to a tab already over its budget (D-61). Pins `or-room.test.ts:59`, `or-tab.test.ts:35` | partly |
| A3 one meta line, then Crisis | True (`s10/shots/c-or.png`). S-119 item 2 (todo) is the same two lines on the case page. Keep S-145's order at large text | confirmed-has-row |
| A4 Unlock inside the provider | True (`index.tsx:308-309`, `AppLock.tsx:146`). S-107 (todo): the inline lock card as a row; it names Today and Plan, the card is the same one | confirmed-has-row |
| A5 active event as a strip | "Far down the page" is stale (S-463 done). The strip with elapsed time is new. `colour-meaning.test.ts:308` pins the "Active events" panel; the sentence at `index.tsx:154` must stay | partly |
| A6 empty OR in two groups | True (`s7/t-or.png`). Pin `or-compact.test.ts:14` | confirmed-new |
| B2 order by urgency | Order is the catalog's: true. A product order that needs an attending's view; say so in the row | confirmed-new |
| B4 v1 cards out of the list | Pins `or-crisis-steps.test.ts:196`, `crisis-chip.test.ts:62`, `v1-shell.test.ts:28`; D-12 reachability | conflicts |
| C5 first dose strip | The jump is a plain outlined button: true. Safe for MH only. LAST and anaphylaxis doses are banded, so one number at the top drops its conditions. Pins `or-crisis-steps.test.ts:637`, `:653` | partly |
| C7 "Call for help" band | True (12 to 13 pt badge). Pin `crisis-page-pins.test.ts:28` needs `<Badge label=` in the file | confirmed-new |
| C8 tools from a step | No lipid tool exists; only `mtp-tally`. A calculator in a crisis flow is the GAS2-10 question (`REGULATORY.md:55`) | partly |
| C9 full screen for a protocol | True that the bar covers about 120 px on an SE. Moving the route breaks `or-room.test.ts:47`, `:190-192`. Rule 5. See big-1 | partly |
| C10 OR-dim layer contrast | True (`theme.ts:285-287`; `shots-web/or-crisis-malignant-hyperthermia__promax__dark.png`). Measure before and after | confirmed-new |
| D1 section headers, not bands | True (`pro_light_default_or-tools.png`). Pins `tool-groups.test.ts:157`, `:171` | confirmed-new |
| D3 tell airway rows apart | S-197 (todo) is exactly this; titles are in the content hash | confirmed-has-row |
| D4 system search | No `headerSearchBarOptions` in `expo/`: true. API with native tabs not verified. Pin `tool-groups.test.ts:228`; needs a web fallback (rule 7) | partly |
| D5 long press menu | No menu component: true. Needs a native menu API (not verified) or a module. Y-11 (in progress) lists press-and-hold | partly |
| E3 one chip style | True (`Button.tsx:112-126`, `:178`). S-146 item 3 (todo) is one such chip | confirmed-new |
| E6 steppers on number fields | 2.0 fields type only: true. The stepper already exists for v1 sliders in glove mode (`utils/stepper.ts`, `AdaptiveSlider.tsx`); reuse it | partly |
| E7 move Reset | True. Pins `tool-live.test.ts:1203`, `shared-values.test.ts:361`. Reset also clears shared values (D-108), so a header glyph beside the star raises the cost of a slip; the end of the page is the safer place | partly |
| E8 one "About this tool" group | True. Formula stays open (D-14; `tool-live.test.ts:276`) | confirmed-new |
| E9 Labs wording | True (`features/Labs.tsx:17-19`). Breaks AGENTS.md Part 2 §5 and program §5 rule 10 today. Not v1 content, so D-12 does not hold it; earlier fixes of the same kind are in the Corrections table (ledger lines 126-127, 187-188). Should rank high | confirmed-new |
| G2 one haptics rule | The exception is already recorded (`ops/design/MOTION-HAPTICS.md:25`, `:36`; `haptics.test.ts:66-78`). The rules do not disagree. Removing the calls is a D-12 decision | refuted |
| G3 OR tiles open 2.0 first | Tiles open v1 (`index.tsx:176-192`): true. S-091 made the v1 view open first on purpose. D-12; no "open Tools at a group" route exists | partly |

## Missed by the audit

1. Six of the 13 rows in the main crisis list have no 2.0 page: high spinal, pulmonary embolism, OR fire, severe
   bronchospasm, difficult extubation, venous air embolism (`content/crisisList.ts:22-33`, `or/crisis/index.tsx:55-57`).
   They open the v1 look (bordered rose cards, a second title, haptics; `s5/.../pro_dark_default_appstore-crisis-high-spinal.png`).
   G1 restyles them; no row proposes 2.0 pages for them, which needs sourced content.
2. End event destroys the only record. "Confirm end event" removes the session (`[protocolId].tsx:470-473`), after
   which no summary can be copied. The notice points to "local recovery data", reachable only as a raw export in
   Preferences (`about.tsx:728`). With a case in the room the summary cannot go to that case's notes, though a tool
   result can (`ToolPanel.tsx:236-243`). No ledger row.
3. The whole protocol page re-renders every second, with or without an event: `now` and its interval live in the page
   component (`[protocolId].tsx:177`, `:224-231`). Any step animation or in-page pad would re-render each second.
   Move the clock into its own component. Cost not measured.
4. `features/Labs.tsx:17-19` shows review-status wording to users today. The audit found it and ranked it last.
5. No lipid calculator exists anywhere, though LAST step 3 gives per-kg volumes under 70 kg (`content/crises.ts:60-62`).
   The audit assumed one exists. Building one is a clinical and regulatory decision (GAS2-10).
6. The dantrolene weight, formulation and result are page memory too (`[protocolId].tsx:184-187`): lost on Back like
   the tick times, and the result is not in the copied summary (`crisisSteps.ts:153-173`).
7. Glove mode swaps the whole shell to the JavaScript tab bar (`content/shell.ts:44-46`), which also drops the "In
   room" bar (`NativeShellTabs.ios.tsx:91-105`; the stub has none, `or-room.test.ts:185`). On that bar the selected OR
   label is teal beside a rose icon (`app/(tabs)/_layout.tsx:63`, `:92`; `shots-web/or__se__light.png`); the native bar
   draws it rose. Glove shots exist for the web only (`scratch/ultracode/s4/shots/u4-2/after/fix8-nocase-glove-on/`,
   `scratch/ultracode/s5/bash/glove/`); none on the simulator.
8. Crisis pages have no links to each other (`content/catalog.ts:844` sets `related: []`), though LAST's scope says
   resuscitation differs from standard ACLS and the arrest page is Back and a row away.

Also seen, not verified as a defect: the OR tab opens a case dated tomorrow on its room stage, with "Case done · log
it" pinned and "2 prep steps left" folded (`or/index.tsx:245-248`, `s10/shots/c-or.png`). Check against D-55 and S-418.
