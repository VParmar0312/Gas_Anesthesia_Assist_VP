# Audit: OR tab, crisis, in-room mode, tools and calculators, v1 App Store screens

Area id: `or-crisis-tools`. Written 24 Dec 2026 by a read-only design audit agent. No repository file was changed.

Where this file is: plan mode allowed writes to this one file only, so the report is here and not at
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/audit-or-crisis-tools.md` (that path was not written).

Paths: `expo/...` is relative to `/Users/viren/Developer/Gas-TestFlight/`. Screenshot folders are abbreviated:

- `WEB/` = `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/` (web export of HEAD, 24 Dec; viewport shots only)
- `S5/` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s5/native/end/` (iOS simulator, 22 Dec)
- `S6/` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s6/shots/native/`, `S7/` = its `s7/` folder
- `S10/` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s10/shots/`
- `S4/` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s4/`

## One-screen summary

- The area is safe and thorough and not yet fast or beautiful. State handling on the crisis page (stray tick, earlier
  event, refused save, not-copied) is better than most shipping medical apps. The visual and interaction layer does
  not yet match it.
- Crisis is slower than the v1.0.0 screen it replaced in two measurable ways: the dantrolene amount takes about 8 taps
  and 2 keystrokes after the page opens (v1: 0, the 70 kg default shows at once), and an iPhone SE shows 1 step on the
  first screen (v1: 3).
- Two functional defects: tick times are lost when the resident leaves the protocol page (page memory only), and the
  phone can sleep during an event (no keep-awake, by D-97).
- The Crisis control itself is the weakest-looking button on its screen (pale rose, thin line), and the 13 protocols
  are 13 identical shield rows with a notice above them, so 2.5 rows show on an SE first screen.
- Tools: the result tray is strong. The page above it is not: an amber notice of 6 lines leads every tool, yes/no
  answers are stacked chips (4 factors = about 560 pt), and nothing on a result animates.
- Motion and delight are the lowest lines. That is right on crisis pages and a missed chance on tools.
- The v1 screens are a second visual language (bordered cards, an 8-button tab grid) and they are what the OR tab's
  three "Tools in the room" tiles open.

Scores (1 to 5): hierarchy 3, typography 3, colour 4, native feel 3, motion 2, states 4, craft 3, delight 2.

## What I looked at

Screenshots viewed first-hand (36): native `S5/` pro and SE, light and dark, default and largest for `or`,
`or-crisis`, `or-crisis-mh`, `or-tools`, `tool-apfel`, `tool-local-max`, `appstore-calculators`,
`appstore-crisis-high-spinal` (14 files); `S7/t-or.png`, `S7/t-mh.png`, `S7/mh.png`, `S7/t-anaphylaxis.png`;
`S6/cr-mh-now.png`, `S6/cr-mh-ax5.png`, `S6/cr-or2.png`; `S10/c-or.png`; `S4/native/apfel4.png`;
`S4/contrast-u4-2/ordim-light-_or.png`; `WEB/` for `or`, `or-crisis`, `or-crisis-malignant-hyperthermia`, `or-tools`,
`tool-local-max`, `appstore-crisis`, `appstore-crisis-malignant-hyperthermia`, `appstore-calculators`,
`appstore-pediatric`, `appstore-airway` (12 files).

Code read in full: `expo/app/(tabs)/or/index.tsx`, `or/_layout.tsx`, `or/tools.tsx`, `or/crisis/index.tsx`,
`or/crisis/[protocolId].tsx`, `expo/app/tool/[id].tsx`, `expo/features/ToolPanel.tsx`, `DoseJump.tsx`,
`CrisisChip.tsx`, `EarlierEvent.tsx`, `V1Frame.tsx`, `V1Scroll.tsx`, `V1CrisisEvent.tsx`, `TargetControl.tsx`,
`DoseForWeight.tsx`, `expo/utils/crisisSteps.ts`, `expo/content/crises.ts`, `crisisList.ts`,
`expo/components/ui/Check.tsx`, `Choice.tsx`, `PressableScale.tsx`, `MotionStack.tsx`, `expo/app/appstore/_layout.tsx`.
Read in part: `appstore/crisis/index.tsx`, `appstore/crisis/[protocolId].tsx`, `Button.tsx`, `clinical.tsx`,
`Discovery.tsx` (EntryRow), `Anticoagulation.tsx`, `AcidBase.tsx`, `Labs.tsx`, `NumberFields.tsx`,
`constants/theme.ts`, `services/haptics.ts`, `utils/hapticRules.ts`, `ops/design/MOTION-HAPTICS.md`,
`ops/prompts/ULTRACODE-PROGRAM.md` §3, the D-14, D-51, D-60, D-61, D-74, D-75, D-86, D-97, D-108 rows of
`ops/DECISIONS.md`, and ledger rows S-089, S-090, S-094, S-146, S-192, S-199, S-352.

Not done: no simulator, no build, no VoiceOver. Glove mode was read in code only (no screenshot of it exists in the
folders given). OR-dim was seen in dark shots and one older web shot. Anything marked "not verified" below was not
checked.

## Flows, counted

| Flow | Steps today | Count | Note |
|---|---|---|---|
| Any tab to a protocol's steps | OR tab, Crisis chip, protocol row | 3 taps (2 from Today or OR) | Meets D-74. Fine. |
| MH page to a dantrolene amount | "Step 3: dantrolene", weight field, 2 digits, formulation chip, confirm tick, Calculate (keyboard dismiss not counted) | about 6 taps and 2 keystrokes on the page, 8 and 2 from the OR tab | v1 MH screen: 0 after it opens, the slider's 70 kg default already shows bolus, total and vials (`WEB/appstore-crisis-malignant-hyperthermia__se__dark.png`) |
| MH steps in view on the first screen | title, badge, jump button, 3-line notice, "Actions", step 1 | SE: 1 step title and 3 lines of detail (`S7/t-mh.png`); Pro Max: 1.5 steps (`WEB/or-crisis-malignant-hyperthermia__promax__light.png`) | v1: 3 steps on SE (`S5/se_light_default_appstore-crisis-high-spinal.png`) |
| Crisis list rows on the first screen | title, subtitle, 4-line notice, list | SE: 2.5 rows (`WEB/or-crisis__se__dark.png`); Pro: 4 (`S5/pro_light_default_or-crisis.png`) | 13 protocols exist |
| Crisis list at the largest text, SE | title and subtitle fill the screen | 0 rows; first row at 2,170 px against a 604 px fold (ledger S-192) | Blocked on GAS2-S4-4 |
| Apfel from a case on OR | Apfel chip, 4 answers | 5 taps, result live in the tray | Good (`S4/native/apfel4.png`) |
| Local anesthetic maximum, no case | All tools tile, scroll about 5 groups or search, row, product, weight field, digits | 4 taps, a scroll, 2 to 3 keystrokes | No recents or favourites on Tools |
| Glove mode on | Display, Glove mode On | 2 taps | The native tab bar stays small until Gas reopens (`expo/content/shell.ts:49`) |
| Leave MH for a calculator and come back | Back, Back, tool, Back, Crisis, MH | 6 taps | Tick times are gone on return (finding 02) |

## Screen by screen

### 1. OR tab root (`expo/app/(tabs)/or/index.tsx`)

What works

- Crisis is the first control under the title in both views, and it moves above the subtitle at accessibility sizes
  (`index.tsx:206-208`, `S5/se_light_largest_or.png`).
- With a case, the tab is the case: title, facts, tool chips, checklist, and "Case done · log it" pinned
  (`S10/c-or.png`). The model is right.
- OR-dim covers the whole stack and its bar from one provider (`or/_layout.tsx:19-31`). It reads as designed, not as
  a second dark theme by accident (`S5/pro_dark_default_or.png`).
- No filled teal on the case view, held by a provider (`index.tsx:244`).

What does not

- The Crisis chip is low-emphasis: rose fill at about 8% with a 1 pt line and a 16 pt label, centred in a 48 pt box
  (`S7/t-or.png`, `CrisisChip.tsx:17-25`, `Button.tsx:116-126`). In OR-dim it is an outline only
  (`S5/pro_dark_default_or.png`). "Unlock" below it is filled teal and wins the eye (`S7/t-or.png`).
- That filled teal "Unlock" breaks rule 1 for OR: `UnlockCard` sits outside the `FilledButtons` provider
  (`index.tsx:308-313`, `features/AppLock.tsx` Unlock button).
- "Display" names nothing. It is muted text with a chevron that opens two chip rows and two lines of help in place
  (`index.tsx:394-451`). A first-time resident cannot guess that glove mode lives there.
- With a case, the Crisis row splits the case's two fact lines (`S10/c-or.png`: "Tomorrow · Planned · Attending B",
  Crisis, "General · ASA 2 · 12 to <65 years").
- With no case the page is a stack of unrelated full-width boxes: Crisis, Start a case, a lock card, Tools tiles, a
  fold (`S7/t-or.png`, `S6/cr-or2.png`). There is no focal element (rule 1) other than the teal Unlock.
- Two bars stack at the bottom on the case view: the pinned "Case done · log it" and the floating tab bar take 235 of
  1,334 px on an SE at default text (`S10/c-or.png`) and about 500 of 1,334 px at the largest text, where no
  checklist row is in view (`S5/se_light_largest_or.png`).
- "Tools in the room" tiles open the v1 screens (`index.tsx:176-192`), so the main calculators a resident reaches
  from OR are in the old look.
- Active events is a rose panel far down the page on SE (`S6/cr-or2.png`, half under the tab bar).

Proposals

- **A1. Crisis as a filled capsule.** Component: `CrisisChip` gains a `prominent` look used on OR and Today only.
  Layout: full row width, 56 pt tall (64 in glove mode), radius 16, ground `t.danger`, label `t.bg`, SF Symbol
  `cross.case.fill` 20 pt leading, label "Crisis" in the `cardTitle` role at weight 700, trailing `chevron.right`
  14 pt at 70% opacity. Pressed: opacity 0.75 and scale 0.97 through `PressableScale scale` (90 ms, already the
  token). No haptic (rule 6). OR-dim: ground `orDim.danger` (#E58A97), label `orDim.bg`. D-60 is kept (red is
  crisis). D-74 is kept (one chip). Evidence: `S7/t-or.png`, `S5/pro_dark_default_or.png`. Impact 5, effort S.
- **A2. Room controls as two labelled toggles.** Replace "Display" with a trailing pair in the same row, each 48 pt
  (64 in glove mode): a hand glyph (`hand.raised`) and a moon glyph (`moon`), each with its state as the
  accessibility value and a filled slate ground when on. OR-dim's third state (Auto) moves to Preferences, where the
  setting already has a home; the toggle here writes On or Off. Or keep three states in a native menu from the
  header's right slot (not verified that expo-router 58 exposes a header menu). Motion: ground cross-fades 160 ms.
  Haptic: `answerChosen` selection tick is defensible here (not a crisis page); lead's call against
  `MOTION-HAPTICS.md` §3. Impact 3, effort S.
- **A3. One meta line, then Crisis.** In the case view, join the two fact lines above the Crisis row
  (`index.tsx:213-238`). Words unchanged. Impact 2, effort S.
- **A4. Unlock inside the provider.** Wrap `UnlockCard` in `FilledButtons.Provider value={false}` and give its
  button `focal`, as "Case done · log it" has (`Button.tsx:75-79`). Impact 2, effort S. Relates to ledger S-107.
- **A5. Active event as a pinned strip, not a panel.** When an event is active, a 44 pt rose strip directly under
  the Crisis capsule: protocol title, elapsed time in `numeralLarge` tabular, chevron. One tap resumes. It replaces
  the `Panel` at `index.tsx:152-163`. Timer text updates once a second, no pulse (nothing loops). Impact 4, effort S.
- **A6. Empty OR as a toolkit, in two groups.** Under the Crisis capsule: one grouped list "Your day" (Start a case,
  Log today) and one "Tools in the room" as 4 rows with trailing chevrons, not 4 tall tiles. Saves about 250 pt on an
  SE and removes five box styles. Impact 3, effort M.

### 2. Crisis list (`expo/app/(tabs)/or/crisis/index.tsx`)

What works

- One grouped surface, hairlines, 64 pt rows, native Back (`S5/pro_light_default_or-crisis.png`). All 13 protocols
  are in one list (`crisis/index.tsx:50-59`).
- No header Crisis here (it would lead to itself), per D-74.

What does not

- 13 rows carry the same shield in the same rose tile (`EntryRow` in `features/Discovery.tsx:136-138` picks one icon
  per kind). The icon tells nothing, and rule 4 asks icons to tell categories apart. v1 had a different icon per
  protocol (`WEB/appstore-crisis__promax__light.png`: flame, syringe, shield, wind, drops, triangle, bolt).
- The amber notice sits above the list: the first protocol starts at 44% of a Pro screen and 51% of an SE screen
  (`S5/pro_light_default_or-crisis.png`, `WEB/or-crisis__se__dark.png`).
- Row summaries are in three voices: recognition cues ("Rising CO₂ · rigidity · temperature change"), actions
  ("Call for help · stop suspected trigger · resuscitate"), and source names for the six v1 rows ("MHAUS Protocol"
  style, from `content/crisisList.ts:22-32`).
- "Version 1.0 crisis cards" is a 14th row in an emergency list (`crisis/index.tsx:60-64`).
- No way to reach the local emergency contact or the MH hotline from the list. v1 shows "MH Hotline
  1-800-644-9737" as a card that is not tappable (`appstore/crisis/index.tsx:94-100`). The emergency-contact prompt
  is ledger S-094, todo.
- At the largest text on an SE no row is in view (S-192, blocked on GAS2-S4-4; `S5/se_dark_largest_or-crisis.png`).

Proposals

- **B1. A two-column grid of crisis tiles.** Component: `CrisisGrid` on `/or/crisis` only. Each tile: 2 columns,
  88 pt tall (104 in glove mode), radius 20, ground `t.surface`, a 28 pt SF Symbol in `t.danger` at top left, the
  protocol's short name in `cardTitle` at weight 700 on up to 2 lines. No summary line, no chevron, no tile-in-tile.
  Icons, one per protocol (SF Symbols names to confirm in `expo-symbols`; Lucide equivalents already imported by
  the v1 list): MH flame, LAST syringe, anaphylaxis allergens or shield, airway lungs, hemorrhage drop, hypoxia
  wind, arrest bolt.heart, high spinal bolt, and so on. On an SE at default text 2 x 5 = 10 protocols show on the
  first screen against 2.5 now; all 13 on a Pro Max. From AX1 it falls back to one column of rows (the list as it
  is). Press: scale 0.97 and opacity 0.75 in 90 ms. No haptic. The amber notice goes under the grid, word for
  word. Needs owner decision: GAS2-S4-4 (this is its choice (b), "put the notice after the list", applied at every
  size). Evidence above. Impact 5, effort M.
- **B2. Order by how often and how fast.** Keep the seven 2.0 pages first. Within them the order today is the
  catalog's. Proposal: arrest, airway, anaphylaxis, hypoxia, hemorrhage, LAST, MH (time-critical and common first).
  This is a product ordering, not clinical content; say so in the ledger row. Needs the owner's or an attending's
  view. Impact 3, effort S.
- **B3. Contacts strip.** Above the grid, one 48 pt row when `emergencyContact` is set: phone glyph, "Local
  contact", the stored text. If the text holds a phone number, the row opens `tel:` (iOS asks before it calls). On
  the MH page only, a second row "MH Hotline" with the number v1 already ships
  (`content/appstore/crisisProtocols.v1.ts:13`). Verify the number against mhaus.org before shipping; not verified
  in this audit. D-118 (GAS2-S4-9) already has the owner writing to MHAUS. Impact 4, effort S.
- **B4. v1 cards out of the emergency list.** Move "Version 1.0 crisis cards" to the bottom of Tools' "Room and
  crisis" group only (it is already there, `tools.tsx:91-92`). D-12 is kept: nothing is withheld, the row remains
  one tap from Tools. Needs owner decision: D-12 (reachability, not content). Impact 2, effort S.
- **B5. Type-to-find.** Not needed for 13. Skip.

### 3. Crisis protocol page (`expo/app/(tabs)/or/crisis/[protocolId].tsx`)

What works

- Reading needs no Start: a tick starts the event (`crisisSteps.ts:16-34`). A stray tick taken back in 10 s leaves
  nothing (`:41-66`). An event older than 6 h waits for Resume (`:72-77`, `S6/cr-mh-ax5.png`).
- One surface per step, no card in a card (`[protocolId].tsx:125-155`). Doses in the numeral weight.
- "Step 3: dantrolene" removes itself when the dose is already in view (`DoseJump.tsx:30-35`).
- Timer footer: label, tabular time, caveat, one VoiceOver element (`[protocolId].tsx:602-636`, `S6/cr-mh-now.png`).
- Failure text sits under the control that failed, so nothing moves under the finger (`:436`, `:577-591`).
- No haptics, nothing loops. Correct.

What does not

- **Speed.** On an SE the first screen holds the title, a 13 pt badge, the jump button, a 3-line notice, "Actions"
  and one step (`S7/t-mh.png`). Each step costs about 230 pt: title row, hairline, 3 lines of detail, and a 2-line
  tick label. Five steps are more than two Pro Max screens.
- **The tick label is read five times.** "Action acknowledged (clinical reassessment still required)" is 7 words,
  two lines, under every step (`[protocolId].tsx:427-434`). It is a pinned string
  (`tests/crisis-page-pins.test.ts:26-31`).
- **The tick is small and silent.** A 24 pt square icon (`Check.tsx:75`), an instant opacity press state
  (`Check.tsx:69`), and a ticked step looks the same as an unticked one except for a 13 pt "Ticked 8:16 AM" line
  (`[protocolId].tsx:144-148`, `:310-314`). The eye gets no help finding the next step.
- **The step's shield is decoration.** Five identical shields (`:138`). The number, which is the thing a team calls
  out, is plain text inside the title ("1. Call for help…", `:419`).
- **"Call for help" is the smallest text on the page.** The badge is 12 to 13 pt caps (`:395`,
  `S7/mh.png`).
- **The dantrolene helper is slow** (flow table). Three gates are pinned by test
  (`crisis-page-pins.test.ts:33-39`), so they stay; the cost is in the system keyboard, the chip row and the scroll
  between them.
- **Tick times are lost on Back.** `tickedAt` is component state (`[protocolId].tsx:193-196`). Leaving the page
  for a calculator unmounts it, and on return the summary says "ticked (time not kept)" (`crisisSteps.ts:165`).
  The copied summary is the page's one documentation function.
- **The phone can sleep.** No keep-awake (`tests/or-room.test.ts:186-187`, D-97).
- **Before the first tick there is no footer and no clock**, so nothing tells the resident a tick starts one. The
  only words about it are at the very end of the page (`:500-503`).
- **The event card at the end is button soup:** "End this event", "Reset / start a different event", then inline
  amber confirms with "Confirm end event" and "Continue event" (`:447-570`). Five same-looking full-width buttons
  across its states.
- **The elapsed time reads "60:30" after an hour** (`S6/cr-mh-now.png`, `:626-627`).
- **The floating tab bar blurs the tick under it** (`S7/t-mh.png` bottom, `S5/pro_dark_default_or-crisis-mh.png`
  bottom). On a crisis page the tabs are not needed and the bar costs about 120 px of an SE.
- **No links from a step to the tool it needs** (LAST lipid arithmetic, hemorrhage tally), though the tools exist.
- **Largest text:** the title splits inside a word (S-199, blocked on GAS2-S4-4; `S5/se_light_largest_or-crisis-mh.png`).
- In OR-dim the scope notice and the step cards are nearly the same ground (#16191C on #050607 against #0E1012;
  `S5/pro_dark_default_or-crisis-mh.png`), so the page is one grey column.

Proposals

- **C1. The step row: the number is the control.** Component: `CrisisStep` replacing `Step` + `Check`.
  Layout: a 44 pt circle at the leading edge (56 in glove mode) holding the step number in `numeralLarge` at weight
  700, `t.danger` ink on `t.tones.rose.fill`; the title in `cardTitle` 700 beside it; detail under the title in
  body 17 with doses bold as now. The whole row is the checkbox (role, state and the pinned label as its spoken
  name, as `spoken` does today at `:431`). Ticked: the circle fills `t.text` at 100% with a checkmark in `t.bg`,
  the title drops to `t.muted`, the detail folds to one line "Ticked 8:16 AM", and the next unticked step gains a
  3 pt `t.danger` leading rail. Nothing is hidden for good: a ticked row opens again on tap of its title (the tick
  itself is the circle). Motion: checkmark opacity 0 to 1 in 120 ms ease-out; detail height and opacity in 200 ms
  ease-out (`metrics.motion.expandMs`); rail cross-fade 160 ms. Reduce Motion: instant. No haptic. Glove: the
  circle and row minimum grow to 64. Result: about 130 pt per unticked step and 64 pt per ticked one, so all five
  MH steps fit about 1.3 Pro Max screens.
  The visible tick sentence appears once, as a caption under "Actions": "Tap a number when done. Action
  acknowledged (clinical reassessment still required)." Needs owner decision: the S-089 pin (the string stays in the
  file and in every row's spoken name; it is drawn once, not five times). Folding a ticked step's detail touches
  the spirit of "no dose behind a fold" (D-86 is written for drug pages); if the owner prefers, keep ticked detail
  open and only dim it. Impact 5, effort M.
- **C2. A footer from the first second.** The footer is always there. Before an event: left "Not started" in
  secondary, right a subtle "Start clock" (the existing confirm text becomes its hint; one tap, since a tick starts
  the same thing without a confirm). During: left the elapsed time in `numeralLarge`, formatted `m:ss` under an hour
  and `h:mm:ss` after; right "Copy summary", which becomes "Copied" with a checkmark for 2 s (as now). A third,
  trailing ellipsis button opens the system action sheet: End event (destructive, the system's own confirm), New
  event, Share summary. That removes the card at `:447-570`. The pinned caveat "Elapsed wall-clock time, not a
  dosing alarm." stays in the file and under the time. Impact 4, effort M.
- **C3. Keep tick times.** Add `tickedAt?: Record<string, number>` to `CrisisSession` (`services/data.ts`), written
  in the same `crisisStore.update` as the tick. The summary then has times after Back, a reload or a lock. No PHI:
  step ids and clock times. Migration: absent reads as today. Tests: `or-crisis-steps.test.ts`,
  `crisis-earlier-event.test.ts`. Impact 5, effort S to M.
- **C4. Awake while an event runs.** `expo-keep-awake` on the protocol page while `session` exists, released on
  End, on the 6 h limit, and when the page is left. Needs owner decision: D-97. Needs a TestFlight build (native
  module). Impact 5, effort S.
- **C5. First dose at the top.** For the three protocols in `FIRST_DOSE` (`crisisSteps.ts:187-191`), replace the
  jump button with a dose strip: the drug in `cardTitle`, the per-kg dose from the step's own sentence in
  `numeralLarge` ("2.5 mg/kg IV"), one muted source line (D-86), and a chevron; a tap does what the button does
  now. Words come from the step, so no clinical string is new; the content hash is untouched. Impact 4, effort S.
- **C6. The dantrolene helper without the system keyboard.** Keep all three gates and the Calculate button (pinned).
  Change the mechanics: (1) an in-page number pad, 3 x 4 keys at 56 pt (64 in glove mode), opens under the weight
  field in place of the system keyboard, so nothing slides and the formulation chips stay in view; (2) the
  formulation is a two-segment control on one row; (3) after the second gate the page scrolls the tick and
  Calculate into view; (4) the result is the hero: bolus in `title1` tabular with "mg" lighter, vials as a second
  numeral row, the reconstitution sentence under it, unchanged. Count: jump, 2 to 3 pad keys, segment, tick,
  Calculate = 6 to 7 touches with no keyboard travel, against 8 taps and 2 keystrokes with a keyboard up and down.
  The 0-touch v1 behaviour (a default weight) is not proposed: a default weight in a 2.0 crisis helper would be a
  safety change. Impact 4, effort M.
- **C7. "Call for help" at reading size.** Draw the pinned badge string as a full-width rose band under the title,
  15 pt at weight 700, phone glyph leading. Same string, same place in the file. Impact 3, effort S.
- **C8. Tools from a step, in a sheet.** Under LAST step 3 and hemorrhage step 3, one tool chip each (the case
  page's `ToolChip`), opening `ToolPanel` in the half sheet it already supports (`ToolPanel.tsx:1-10`), so the
  protocol and its clock stay behind it. Which tool goes with which step is a content decision for a ledger row with
  a source. D-108 holds: no shared values offered on a crisis page. Impact 3, effort M.
- **C9. Full screen for a protocol.** Hide the tab bar on `/or/crisis/[protocolId]`. Two ways: move the route to
  the root stack, as `/tool/[id]` is (its shots have no tab bar, `S5/pro_light_default_tool-apfel.png`) with
  `OrOriginPalette`; or the native tabs' own minimise-on-scroll (not verified for expo-router 58). Back must still
  land on the crisis list. Impact 3, effort M.
- **C10. OR-dim contrast of layers.** In OR-dim give the caution notice the amber tone fill (`orDim.tones.amber`)
  rather than `raised`, so it is not a step card. Measure contrast before and after. Impact 2, effort S.

### 4. Tools list (`expo/app/(tabs)/or/tools.tsx`)

What works

- Grouped by the question asked, nine groups (`content/toolGroups.ts`), with search over tools and drug pages
  (`tools.tsx:112-124`) and a designed empty state with one action (`:140-145`).
- Rows are flat, two-line summaries, 64 pt (`:60-82`).

What does not

- Each group has a tinted header band about 77 pt tall for one word (`S5/pro_light_default_or-tools.png`: "Airway"
  band). This is the "tinted header band over a white body" removed from crisis steps
  (`[protocolId].tsx:121-123`). Nine bands cost about 700 pt of scroll.
- The first three rows are "Airway assessment before induction", "Airway & OSA assessment", "Airway assessment"
  (`S5/pro_light_default_or-tools.png`). A resident cannot tell which is the one they want.
- No favourites and no recents at the top, though tools can be starred (`tool/[id].tsx:43`) and opens are recorded
  (`tools.tsx:99`).
- The search field is a custom box in the page (`clinical.tsx` SearchField), not the system search bar. No file
  under `expo/` uses `headerSearchBarOptions` (searched).
- No long-press menu on a row (no context menu component in `expo/app`, `features` or `components`; searched).
- Row press is an instant opacity change (`:66`), no scale.
- At the largest text the group's word shows twice in a row ("Airway" band, then "Airway…" row) and fills the
  screen (`S5/se_dark_largest_or-tools.png`).

Proposals

- **D1. Section headers, not bands.** Replace `Panel` here with a section header in the `label` role (13 pt, 600,
  muted, with the group icon 16 pt inline) above a plain grouped surface. Saves about 50 pt per group. Impact 3,
  effort S.
- **D2. "Pinned and recent" first.** A first group of up to 6 rows: starred tools, then the last opened, each with
  a trailing star toggle. Empty state: one line, "Star a tool to keep it here." Impact 4, effort S.
- **D3. Tell near-duplicates apart.** Give each row a trailing kind word in the `label` role ("Score",
  "Checklist", "Reference", "Calculator") and reword the three airway titles in a ledger row with the owner. v1
  titles are content (D-12), so only the 2.0 rows' titles and the kind word change. Impact 3, effort S.
- **D4. System search.** Use the stack's search bar on this screen (expo-router `headerSearchBarOptions`; not
  verified against native tabs on SDK 58). It gives the iOS cancel, dictation and the keyboard's Search key for
  free. Impact 2, effort M.
- **D5. Long press.** A context menu on a tool row: Star, Add to case, Copy link. Needs a native menu API (not
  verified which one expo-router 58 offers). Impact 2, effort M.

### 5. Tool page (`expo/app/tool/[id].tsx`, `expo/features/ToolPanel.tsx`)

What works

- The result is live and pinned (`ToolPanel.tsx:179-182`, `:836-864`): hero number in title1 tabular with a lighter
  unit (`:625-645`), one other row, one source line (D-86) (`S4/native/apfel4.png`).
- Never a number without its label and unit, at any text size (`:462-475`). Over-limit values take the caution
  colour and glyph (`:747-757`).
- Values from the case arrive with a "check against the chart" notice (`:249-266`). Results can go to the case's
  notes (`:236-243`). The formula is always open (D-14, `:391-399`).
- Long option lists fold to the chosen row (`:90-113`).

What does not

- **The page opens with a caution, not an input.** The amber scope notice is 6 lines and about 20% of a Pro screen
  on Apfel (`S5/pro_light_default_tool-apfel.png`) and 8 lines on local-max (`WEB/tool-local-max__promax__light.png`).
  At the largest text, the title and the notice fill two screens before the first input
  (`S5/pro_light_largest_tool-local-max.png`). Every tool has one, so amber no longer signals anything.
- **Yes/No as stacked chips.** Four factors take four label-plus-chip rows of about 140 pt each
  (`S5/pro_light_default_tool-apfel.png`). The fourth answer is under the tray once a result shows
  (`S4/native/apfel4.png`).
- **Chips have a fill and a border** (white with a grey line; selected teal fill with a 2 pt teal line,
  `Button.tsx:116-126`, `:178`). Rule 2 says one or the other.
- **The hero is the wrong number on Apfel.** "Factors present 4 of 4" is the hero; "about 80% (high)" is the small
  row (`S4/native/apfel4.png`). The answer a resident acts on is the risk.
- **No picture of the result.** A 0-to-4 score with a risk per step has no scale.
- **Nothing moves.** The tray appears and grows with no transition, the number swaps, the page jumps
  (`ToolPanel.tsx:836-872`; no Animated in the file).
- **The empty tray is a dead strip:** "Answer each one; the result shows here." over a blank safe area
  (`S5/pro_light_default_tool-apfel.png`, bottom 180 px).
- **Typing only.** 2.0 tools take numbers from the decimal pad alone (`:316`). v1 has sliders with a live number
  (`WEB/appstore-calculators__se__light.png`).
- "Reset inputs" is centred teal text between the inputs and the tray, where a thumb rests
  (`S5/pro_light_default_tool-apfel.png`).
- "Formula & assumptions", "Add to case" and "Sources" trail as three unrelated blocks (`:392-412`).
- `Labs.tsx` shows the badge "ADULT REFERENCE DRAFT" and the sentence "Source reconciliation is not independent
  clinical approval." to users (`features/Labs.tsx:16-21`). AGENTS.md §5 forbids review-status wording in the
  product. Check against D-12 and the Corrections table before changing.

Proposals

- **E1. Inputs first, limits kept.** Order: title, inputs, result tray, then "Limits" (the scope text, verbatim),
  then formula, sources. The scope loses its amber fill and keeps the caution glyph and a 3 pt amber rail, in the
  secondary role. Nothing is folded, so the D-86 principle holds; the words do not change. Needs owner decision
  (D-60 says amber states a page's limits; this keeps amber but moves it under the inputs). If the owner says no,
  do the quiet restyle only and keep the place. Impact 4, effort S.
- **E2. Answer rows.** For a choice with exactly two options: one grouped surface, one row per factor, label left
  in body, a two-segment control right (88 pt wide, 36 pt tall, 48 pt row; 64 pt in glove mode), no segment
  selected until answered. Apfel becomes 4 x 48 = 192 pt and fits one SE screen with its result. Selection: the
  thumb slides 160 ms ease-out (Animated translateX); Reduce Motion instant. Haptic: selection tick
  (`answerChosen`), lead's call. The kit has `Segmented.tsx`; it needs a "none selected" state. From AX1 the
  control goes under its label. Impact 4, effort M.
- **E3. One chip style.** Unselected: fill only (`t.raised`), no line. Selected: `t.tones.teal.fill` with teal ink
  and a checkmark glyph, no line. Increased contrast: add the line back. Impact 2, effort S.
- **E4. The right hero, with a scale.** For score tools the hero is the outcome ("about 80%" in title1, "high" as a
  word after it) and the count is the second row. Under it a 5-segment bar, 6 pt tall, segments filled in `t.text`
  up to the score (not teal: teal is the action; not red: red is crisis; amber only for the top band if the owner
  wants a caution tone). Which row is the answer is already data (`ANSWER_ROW` in `content/toolLive.ts`); this is a
  change of that table for score tools, with the tool tests. Impact 4, effort M.
- **E5. A tray that fills.** Before a result the tray shows progress, "2 of 4 answered", with a 4 pt rail that
  fills 240 ms ease-out per answer (`metrics.motion.fillMs`, the checklist rail's token). When the result arrives:
  the hero fades and rises 6 pt in 160 ms; later changes cross-fade the digits in 120 ms; the tray's height
  animates 200 ms ease-out. All with React Native Animated. Reduce Motion: instant. Impact 3, effort M.
- **E6. Scrub a number.** A numeric field gains minus and plus steppers (48 pt, 64 in glove mode) at its trailing
  edge with a hold-to-repeat, step from the field's definition (1 kg, 1 cm). Faster than a keyboard for a small
  correction and works with gloves. Impact 3, effort M.
- **E7. Reset out of the thumb's path.** Move "Reset inputs" to the header's right group as a glyph
  (`arrow.counterclockwise`) with the label for VoiceOver, or to the end of the page. Impact 2, effort S.
- **E8. One "About this tool" group** at the end: Formula (open), Sources (disclosure row), Link to case, as three
  rows of one grouped surface. Impact 2, effort S.
- **E9. Labs wording.** A ledger row to remove "DRAFT" and the review sentence, with a Corrections entry. Impact 2,
  effort S. Needs the owner if D-12 covers these strings.

Other tool features in the area

- `Anticoagulation.tsx`: numbered panels ("1 / Medication & dose context") with a `Card` inside a `Panel`
  (`:49-78`), a card in a card. The answer card first is already ledger S-094.
- `AcidBase.tsx`: 12 fields in three groups with no progress and no step view; a good candidate for E5's filling
  tray.
- `TargetControl.tsx` belongs to Progress, not this area; three stacked full-width buttons when editing (`:61-89`).

### 6. In-room mode, glove mode and OR-dim

What works: OR-dim follows dark by default and covers pages opened from OR (`constants/theme.ts:315-331`,
`components/shell/OrOriginPalette.tsx`). Glove mode grows targets to 64 pt in 26 components (search of
`useGlove()`).

What does not

- Glove mode changes target heights only. Marks stay 24 pt (`Check.tsx:75`), text stays the same, gaps stay 8 pt
  (`styles.ts:29`).
- The native tab bar does not change until Gas reopens (`content/shell.ts:49`). A setting that asks for a restart
  is a dead end in a room.
- There is no single "I am in the room" state. Glove, dim and awake are three things in three places.
- No screenshot of glove mode exists in the folders given, so its look is not verified here.

Proposal

- **F1. Room mode.** One switch (the hand toggle of A2, or a row in the header menu) that sets glove targets, OR-dim
  on, and keep-awake together, and shows a quiet "Room mode" strip under the bar with an Off button. In room mode:
  gaps between adjacent targets 12 pt, check and tick marks 32 pt, row minimum 64 pt. It ends itself after the
  case is logged or at the local day's end. Needs owner decision: D-97 for keep-awake; the rest needs none. Impact
  4, effort M.

### 7. v1 App Store screens (`expo/app/appstore/*`)

What works: they are fast. Sliders show a result with no keyboard (`WEB/appstore-pediatric__promax__light.png`),
numbers are large and tabular, and each protocol has its own icon. The MH card gives a dantrolene amount at once.

What does not

- A second look: every block has a border and a fill (`WEB/appstore-calculators__se__light.png`), the calculators
  open with an 8-button, 2-row tab grid, and each slider has a "Type a value" link costing about 60 pt.
- v1 crisis pages buzz: a heavy impact on a card and a medium impact on each step
  (`appstore/crisis/index.tsx:56`, `appstore/crisis/[protocolId].tsx:62-66`). The program's rule is no haptics on
  crisis pages; `MOTION-HAPTICS.md` §3 lets v1 keep its calls under D-12. The two rules disagree.
- At the largest text the v1 step number box is clipped and "RECOGNIZE" splits inside the word
  (`S5/pro_light_largest_appstore-crisis-high-spinal.png`).
- The same protocol exists twice with different steps (MH: 5 steps on 2.0, 9 on v1), reachable from one list.

Proposals

- **G1. v1 chrome on Flowline tokens.** Through `legacyPalette` and the screens' style sheets only: cards become
  fill-only at radius 22, the 8 tabs become one horizontally scrolling row of capsules with the chosen one in view,
  "Type a value" becomes a tap on the number itself. No string, number or order of content changes. Needs owner
  decision: D-12 (layout, not content). Impact 3, effort M.
- **G2. One haptics rule for crisis.** Remove the two v1 crisis haptic calls, or record the exception. Needs owner
  decision: D-12. Impact 2, effort S.
- **G3. The OR tiles open 2.0 first.** Where a 2.0 tool answers the same question, the OR tab's tile opens Tools at
  that group; the v1 view stays a row in the group (it is today, `tools.tsx:93`). Needs owner decision: D-12
  (nothing withheld; the entry point changes). Impact 3, effort S.

## Against the ten rules

| Rule | Verdict for this area | Evidence |
|---|---|---|
| 1 One focal element, no filled teal on OR | Miss: filled teal Unlock on OR; no focal element with no case | `S7/t-or.png` |
| 2 Grouped lists, a border or a fill | Mostly met on 2.0; chips and v1 cards have both; Tools has header bands | `Button.tsx:116-178`, `S5/pro_light_default_or-tools.png` |
| 3 Numbers are heroes | Met in the tool tray and the timer; missed for step numbers and the Apfel hero | `S4/native/apfel4.png`, `[protocolId].tsx:419` |
| 4 Colour means one thing | Met; but 13 identical icons tell nothing apart | `S5/pro_light_default_or-crisis.png` |
| 5 Chrome native and stays put | Met | all native shots |
| 6 Every touch answers | Partly: opacity only, instant, no scale on rows or ticks | `Check.tsx:69`, `tools.tsx:66` |
| 7 Motion explains | Not present in this area beyond navigation and a fade | `ToolPanel.tsx` (no Animated) |
| 8 Words budgeted | Miss on crisis (the tick label x5) and tools (scope notice first) | `[protocolId].tsx:428` |
| 9 Every state designed | Strong | `crisisSteps.ts`, `EarlierEvent.tsx` |
| 10 Largest text, dark, dim, contrast, gloves | Engineering strong; S-192 and S-199 open; glove is targets only | ledger S-192, S-199 |

## Outside references used

- According to PubMed: Clebone A and others, "Development and Usability Testing of the Society for Pediatric
  Anesthesia Pedi Crisis Mobile Application", Anesth Analg 2019;129(6):1635-1644,
  [doi:10.1213/ANE.0000000000003935](https://doi.org/10.1213/ANE.0000000000003935). Its abstract lists weight-based
  dosing, institution-specific phone numbers, optimised navigation and larger font sizes as the features the
  electronic form allowed. This supports B3, C5, C6 and big idea 2.
- According to PubMed: Marshall S, "The use of cognitive aids during emergencies in anesthesia: a review of the
  literature", Anesth Analg 2013;117(5):1162-71,
  [doi:10.1213/ANE.0b013e31829c397b](https://doi.org/10.1213/ANE.0b013e31829c397b). Its abstract says the design of
  cognitive aids was rarely considered, that some aids slowed diagnosis in simulation, and that aids need
  simulation-based usability testing before use. This supports testing C1 and B1 with residents before release.
- Stanford Emergency Manual, about and implementation pages: https://emergencymanual.stanford.edu/about and
  https://emergencymanual.stanford.edu/implementation (read through a search summary, not opened: information is
  prioritised by importance, refined in simulation).
- Apple Human Interface Guidelines, Playing haptics:
  https://developer.apple.com/design/human-interface-guidelines/playing-haptics (search summary: short haptics for
  discrete events, a clear cause for each, avoid overuse). Supports keeping crisis pages silent and limiting E2's
  tick.
- Apple Human Interface Guidelines, Live Activities:
  https://developer.apple.com/design/human-interface-guidelines/live-activities (search summary: for tasks with a
  defined start and end; avoid sensitive information). Supports big idea 4.

Not verified: any expo-router 58 API named above (header search bar with native tabs, header menus, tab bar
minimise, hiding the tab bar per route), SF Symbol names, and the MH hotline number against its owner's site.

## Big ideas for the area

1. **Crisis run mode.** One redesigned protocol page: numbered circles that are the ticks, ticked steps that fold
   and dim, a rail on the next step, a footer that is there from the first second with the clock and Copy, tick
   times kept in the session, the screen kept awake, and the tab bar away (C1, C2, C3, C4, C9). It is the area's
   signature screen and the one a resident will judge the app by. Decisions: the S-089 pin, D-97.
2. **One weight, every dose.** A confirmed-weight field at the top of a protocol page, with an in-page number pad;
   each per-kg dose in the steps then shows its amount beside its source sentence (dantrolene, lipid under 70 kg,
   pediatric epinephrine and fluid). Typed on that page, never shared, cleared with the event. The Pedi Crisis 2.0
   paper names weight-based dosing as a core feature of the electronic form (doi above). Decisions: D-108's
   "never on a crisis page" (this is not a shared value, but the owner should say so), the S-089 gates, a unit test
   per number, a Corrections row per protocol. Effort L.
3. **The crisis grid.** Thirteen large tiles with one icon each, ten in view on an SE, the notice under them, the
   local contact and hotline above them (B1, B3). Decision: GAS2-S4-4.
4. **A crisis Live Activity.** While an event runs: the protocol's name and the elapsed time on the Lock Screen and
   in the Dynamic Island, one tap back to the page. No patient facts. It is the optional track of the program
   (`ULTRACODE-PROGRAM.md` §7) pointed at the crisis clock instead of the case. Decisions: D-97 (`expo-widgets`),
   a TestFlight build. Effort L.
5. **Room mode.** One switch for gloves, dim and awake, with its own strip and its own end (F1, A2). Decision:
   D-97 for awake.

## Findings, ranked

| Id | Screen | Kind | Impact | Effort | Decision needed |
|---|---|---|---|---|---|
| or-crisis-tools-01 | Protocol page | interaction | 5 | M | S-089 pin (tick sentence drawn once) |
| or-crisis-tools-02 | Protocol page | feature | 5 | S-M | none |
| or-crisis-tools-03 | Protocol page | feature | 5 | S | D-97 |
| or-crisis-tools-04 | Crisis list | visual | 5 | M | GAS2-S4-4 |
| or-crisis-tools-05 | OR root, Today | visual | 5 | S | none |
| or-crisis-tools-06 | Protocol page | flow | 4 | M | none (gates kept) |
| or-crisis-tools-07 | Protocol page | state | 4 | M | none |
| or-crisis-tools-08 | Tool page | flow | 4 | S | owner on moving the scope notice |
| or-crisis-tools-09 | Tool page | interaction | 4 | M | none |
| or-crisis-tools-10 | Tool page | visual | 4 | M | none |
| or-crisis-tools-11 | Crisis list, MH page | feature | 4 | S | verify number; S-094 |
| or-crisis-tools-12 | Tools list | flow | 4 | S | none |
| or-crisis-tools-13 | Tool page | motion | 3 | M | none |
| or-crisis-tools-14 | OR root | interaction | 4 | M | D-97 for awake |
| or-crisis-tools-15 | v1 screens | visual | 3 | M | D-12 |

Lower-ranked items (A3, A4, A6, B2, B4, C7, C8, C10, D1, D3, D4, D5, E3, E6, E7, E8, E9, G2, G3) are in the
sections above with their evidence.

## Build advice

- Dev build or web preview is enough for: A1 to A6, B1 to B4, C1, C2, C3, C5, C6, C7, C10, D1 to D3, E1 to E9, G1.
- A new TestFlight build is needed for: C4 and F1 (keep-awake), big idea 4 (widgets), and anything that turns out to
  need a native menu or search module.
- Screens to look at after a build: `/or` with and without a case, `/or/crisis`, `/or/crisis/mh` from first tick to
  Copy summary and after Back, `/or/tools`, `/tool/apfel`, `/tool/local-max`, each at default and the largest text,
  light, dark and OR-dim, and with glove mode on.
