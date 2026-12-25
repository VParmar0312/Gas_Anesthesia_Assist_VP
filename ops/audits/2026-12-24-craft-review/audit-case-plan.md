# Audit: case-plan area (case page, Plan tab, Start a case, board, checklists, attending)

Read-only design audit for the remaining Gas 2.0 UltraCode sessions. 24 Dec 2026, branch `claude/ultracode-s6`, HEAD
`9226b725`. Paths are relative to the repository root unless they start with `/`.

**Where this file is.** The task asked for `/private/tmp/claude-501/s/886859442005/scratchpad/reports/audit-case-plan.md`.
Plan mode was on in this agent and allows writes to this plan file only, so the full report is here instead. Nothing in
the repository was changed. (One `mkdir -p` of the empty scratchpad `reports/` folder ran before the plan-mode notice
arrived; no file was written there.)

## One-screen summary

- The area is **competent and safe, not yet exceptional**. The data model, states, large-text handling and undo paths
  are unusually thorough. What is missing is the layer a resident feels: touch response, motion that explains, a
  designed header, and data shown as data.
- **The case page is a long text column.** Title, two loose meta lines, a segmented control, chips, a disclosure line, a
  heading, then cards. Three different counts describe progress on the first screen and none is a picture.
- **Ticking an item, the most repeated act in the app, has no physical answer**: the box swaps in one frame, the text
  does not recede, sections open and close with a hard cut (`expo/components/flow/ChecklistSection.tsx:14-15`).
- **Six disclosure rows trail the checklist** (setup, notes, depth, save as mine, add, history). The header `⋯` menu and
  the "Add item" row of the design spec (`ops/v3/fable/04-DESIGN-SYSTEM.md:462-492`) were never built.
- **Four routes are still pre-Flowline** and reachable in two taps from the redesigned sheet: Manage board, Detailed
  plan review, the plan form, My checklists (tone cards, stacked filled buttons, a raw ISO date).
- **Plan tab**: the hero takes a fifth of an SE screen above the content it exists to serve; "Get ready" is five
  icon-less text rows; case cards cannot be long-pressed and the swipe is a web-grade gesture.
- 22 findings below; the 15 with the highest impact are marked **Top 15**. Five big ideas at the end.

### Rubric scores (1 to 5)

| Line | Score | Why |
|---|---|---|
| Hierarchy | 3 | One footer primary is right; above it everything has the same weight, and progress is said three times |
| Typography | 3 | Roles exist and hold at AX5; the header is two unrelated lines 16 pt apart; counts are not numeral roles |
| Colour | 4 | D-60 is kept; teal is still decoration on item rails and the "Gas" tag (open row S-126) |
| Depth and craft | 3 | Flat fills on a flat ground; chips carry a border and a fill; two rails side by side |
| Motion | 2 | Chevron turn, rail fill and a fade exist; no height animation, no tick animation, no stage transition |
| Native feel | 3 | Native tabs, headers and sheet are in; inside the page: custom segmented, On/Off chips, button-driven reorder |
| States | 4 | Skeleton, empty, error, undo and refused-write paths are designed; empty My checklists is a form dump |
| Delight | 2 | The capture-to-case moment is a 160 ms opacity stagger; finishing a case has no moment at all |

---

## 1. What was looked at

**Screenshots viewed first-hand (28).**

- Native matrix, 22 Dec (`scratch/ultracode/s5/native/end/`): `pro_light_default_case-case-demo-lap-chole.png`,
  `pro_dark_default_case-…png`, `pro_light_largest_case-…png`, `se_light_default_case-…png`,
  `se_dark_largest_case-…png`, `pro_light_default_plan.png`, `se_dark_default_plan.png`, `se_light_largest_plan.png`.
- Web export of HEAD (`/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/`):
  `case-case-demo-lap-chole__promax__light.png`, `…__se__dark.png`, `plan__promax__light.png`,
  `case-new__promax__light.png`, `paste-plan__promax__light.png`, `board__promax__dark.png`,
  `my-checklists__se__light.png`, `attending__promax__light.png`, `attending__se__dark.png`.
- Other native: `scratch/ultracode/s2/recording/after-tick.png` (a ticked item), `scratch/ultracode/s4/native/logsheet.png`
  (Ready to log), `scratch/ultracode/s10/shots/c-capture.png` (Start a case, native sheet),
  `scratch/ultracode/s5/native/se-capture-ax5-end.png` (sheet at AX5), `scratch/ultracode/s10/shots/sheet1.png`,
  `sheet-b1.png`, `p1.png`, `scratch/ultracode/s6/shots/native/s7/sheet3.png`.

**Not seen in any screenshot (judged from code only; "not verified visually"):** the case page below its first
screen, the In room stage on `/case/[id]`, an edit-list state, a suggested item, Manage board (`/board?manage=1`),
Detailed plan review (`/paste-plan?fields=1`), the plan form (`/case-plan`), a My checklists detail page, an attending
detail page. `/paste-plan` and `/board` in the web matrix both redirect to the Start a case sheet
(`expo/app/paste-plan.tsx:98-108`, `expo/app/board.tsx:101-108`), so those shots show the sheet. **A builder session
should capture these nine states before redesigning them.**

**Code read:** `expo/features/case/CasePage.tsx`, `caseView.ts`, `FinishCase.tsx`, `CaseSetupList.tsx`,
`CaseSuggestions.tsx`, `Details.tsx`, `saveCase.ts`; `expo/features/CaseSections.tsx`, `CaseChecklist.tsx`,
`CaseTools.tsx`, `caseMotion.ts`; `expo/components/flow/{ChecklistSection,TodoItem,SwipeRow,CaseCard,ToolChip,Rail,SectionMotion}.tsx`;
`expo/components/ui/{Segmented,PressableScale,Check}.tsx`; `expo/app/(tabs)/plan/index.tsx`,
`expo/features/plan/planModel.ts`; `expo/features/capture/CaptureSheet.tsx` (render); `expo/app/board.tsx`,
`paste-plan.tsx`, `case-plan.tsx` (outline), `my-checklists/index.tsx`, `my-checklists/[id].tsx` (outline);
`expo/app/attending/*`, `expo/features/attending/*`; `expo/utils/hapticRules.ts`; `ops/design/MOTION-HAPTICS.md`;
`ops/prompts/ULTRACODE-PROGRAM.md` §3; `ops/v3/fable/04-DESIGN-SYSTEM.md` §2.7, §2.8, §6.3.

---

## 2. Flows walked

| Flow | Steps | Taps | Reading load and dead time |
|---|---|---|---|
| Plan tomorrow's case from nothing | Plan tab, Start a case, type "lap chole", Start the case | 3 + typing | Good. The sheet shows nothing of what Gas matched until the case page opens. Assembly: up to 6 x 60 ms stagger + 160 ms fade (`SectionMotion.tsx:67-91`) |
| Prepare (tick 19 items) | Open case, tick, tick, … | 1 + 19 | Each tick: no animation, no haptic, text stays full ink (`after-tick.png`). A finished section holds 600 ms then cuts shut (`CaseSections.tsx:214-223`) |
| Add the attending's preferences | Open case, tap "2 prep steps left", tap "Add Attending B's preferences (n)" | 3 | The adder is inside a disclosure whose label does not mention the attending (`CasePage.tsx:213-277, 341-399`) |
| Add one item of my own | Scroll past 19 items and 4 rows to "Add to this case", open, type, add | 3 + about 4 screens of scroll | Or: Edit list in a section, scroll to the section end, type, Add line (`CaseSections.tsx:592-606`) |
| Edit one line | Swipe right, or hold 500 ms, or Edit list then Edit; type; Save | 2 to 4 | The editor is a Field plus Save and Cancel buttons under the row, not the row itself (`CaseSections.tsx:536-553`) |
| Reorder | Edit list, Move up / Move down per step | 1 + n | Four outlined buttons under every row while editing (`CaseSections.tsx:554-586`); no drag |
| Log | Case done · log it, Log case | 2 | Good (`scratch/ultracode/s4/native/logsheet.png`) |
| Write a note mid-case | Scroll to the foot, "Plan and notes", type | 2 + long scroll | Notes are the furthest thing from the top of the page |
| Board for tonight | Plan, Tonight's board, paste, Start | 3 + paste | Then "Manage board" is the old screen |
| See what an attending prefers | Case page foot, "What Attending B prefers"; or Library search | 2 + long scroll | No entry on the Plan tab (`rg "/attending"`: case foot, Discovery, Preferences only) |

---

## 3. Per screen

### 3.1 Case page (`/case/[id]`, `expo/features/case/CasePage.tsx`)

**What works**

- One pinned footer primary at every stage; a logged case never logs twice (`caseView.ts:79-88`).
- The first unfinished section opens by itself and a finished one folds (`CaseSections.tsx:171-229`).
- Tools stay one tap away (D-75) and open in a sheet over the case (`CaseTools.tsx:34-83`).
- Deletion is an Undo window, never a confirm dialog; refused writes say so.
- Large text is engineered line by line (stacking at AX1, rail dropped, count under title).
- Dark mode is clean: `pro_dark_default_case-…png` has correct contrast and no stray borders.

**What does not**

1. **The header is not designed.** `Lap chole` / `Wed 23 Dec · Planned · Attending B` / `General · ASA 2 · 12 to <65 years`
   are a native title, a Screen subtitle and a page child, so the two meta lines sit a full page gap (16 pt) apart and
   read as unrelated blocks (`pro_light_default_case-…png` y 584 and 698; `expo/app/case/[id].tsx:44-54`,
   `CasePage.tsx:179-183`). Open row S-119 (2) names the gap; nothing names the missing structure. S-137 (Tomorrow vs
   date) is also still open.
2. **Progress is said three times and drawn nowhere.** "2 prep steps left", "Checklist (0/19)", "Before the case 0/5"
   (`pro_light_default_case-…png`), plus "0/19" on the Plan card. The only graphic is a 4-pt rail. Open row S-126 (1, 4).
3. **A tick does not answer.** `TodoItem.tsx:103-116` swaps border and fill in one frame. The text stays at full ink in
   Prep because `rich` ignores `checked` (`TodoItem.tsx:68-72`; `CaseSections.tsx:511`; seen in `after-tick.png`). In
   room, the row is filtered out on the next render (`caseView.ts:54-62`) with no exit.
4. **Sections cut open and shut.** "No height animation" is the documented choice (`ChecklistSection.tsx:14-15`), though
   04 §2.7 specifies `expand` 200 ms for "height + chevron".
5. **The stage control is a custom track with no moving thumb** (`Segmented.tsx:74-121`), and its third segment is not a
   view: "Log" opens a sheet or leaves for the Log tab (`CasePage.tsx:149-158`). The body swaps with no transition.
6. **"Edit list" is the first thing inside every open section**, centred, in teal, above the items
   (`CaseSections.tsx:460-473`; y 1787 in the Pro shot). It costs one control per section (S-118: 12 controls against 7)
   and makes a checklist read as a form.
7. **Two rails and a tag on every row.** A 4-pt section rail, then a 4-pt teal provenance rail 14 pt to its right, then
   under every Gas-sourced line a teal "Gas" tag (`TodoItem.tsx:79-84, 73`; x 95 and 147 in the Pro shot). On 19 rows the
   tag alone is about 19 x 24 pt of scroll. Open row S-126 (2).
8. **Glyph characters as state.** `✓ Done` / `○ To do` are typed glyphs (`CasePage.tsx:391-393`), and the basis line uses
   a typed `→` (seen in every case shot). Program §3 lists glyph controls as an anti-pattern.
9. **Tool chips show a name, not a number.** The spec's chip is "ƒ Apfel PONV 3" (04 §6.3); the shots show "Apfel ›".
   The chip has a border and a fill (`ToolChip.tsx:74-80`), against rule 2. The row is clipped by the page margin with
   no fade: "All tool" is cut mid-word in `after-tick.png` (x 1126).
10. **A six-row tail.** After the checklist: suggestions, "What X prefers", "Setup, tools and reading", "Plan and
    notes", "Checklist depth", "Save as mine", "Add to this case", "History and delete" (`CaseSetupList.tsx:66-125`,
    `CasePage.tsx:299-323`). Not seen in a screenshot.
11. **The primary is wrong for the moment.** A case planned for tomorrow at 0/19 shows "Case done · log it"
    (`pro_light_default_case-…png`). The spec's footer was stage-aware with the count beside it (04 §6.3).
12. **At the largest text the first screen holds no checklist at all.** Title, meta and a two-line footer button that
    is 19% of a Pro screen and 26% of an SE (`pro_light_largest_case-…png` y 1990-2480; `se_dark_largest_case-…png`).

### 3.2 Plan tab (`expo/app/(tabs)/plan/index.tsx`)

**What works:** day sections in one order; the welcome sample never shows; Remove is a plan-only act with Undo; a
skeleton instead of a false empty state (`index.tsx:179-198`); one text-button "Edit plans" at the foot.

**What does not**

1. **The hero outweighs the content.** A 140-pt navy slab with an illustration says three words
   (`pro_light_default_plan.png` y 550-960). On the SE it is 21% of the screen above the one case
   (`se_dark_default_plan.png`). It is drawn the same whether there are zero plans or ten.
2. **A dead band.** `GET_READY_GAP = 64` (`index.tsx:57`) leaves about 85 pt of nothing between the last card and "Get
   ready" (y 1590-1850). The comment says it exists to keep a row out from under the tab bar on one phone size.
3. **"Get ready" reads as Settings.** Five rows, no icons, no values (`plan__promax__light.png`). "Tonight's board" could
   say how many are planned; "My checklists" how many lists.
4. **The card's "Next:" line is three lines of a caution.** "Next: Acute cholecystitis: if septic…" is not a next step;
   it is the first unticked line, which is a thing to know (open row S-736 is the same root). With `wrap` on
   (`index.tsx:116`) it is never cut, so one card is 120 pt tall.
5. **No long-press, no preview, no zoom.** `Link.Preview`, `Link.Menu` and `Link.AppleZoom` are in the installed router
   (`expo/node_modules/expo-router/build/link/Link.d.ts:7-12`) and used nowhere (`rg` over `app features components`: 0).
6. **The swipe is not an iOS swipe.** `SwipeRow.tsx:38` animates on the JS thread (`useNativeDriver: false`); the panel
   is a tinted fill with the word "Remove" and no icon (`:60-90`); it fires on release past a threshold with no haptic
   and no exit animation, then the card is replaced by a toast.
7. **At AX5 on the SE the first screen is the title and the hero** (`se_light_largest_plan.png`); the day's case starts
   under the tab bar.

### 3.3 Start a case sheet (`/case/new`, `/paste-plan`, `/board` redirect here; `expo/features/capture/CaptureSheet.tsx`)

**What works:** one field for a note, a few words or a board; the system paste button; day chips; the keyboard is up at
once; drafts are held; the pinned footer holds the two actions (`se-capture-ax5-end.png`).

**What does not**

1. **Nothing shows what Gas understood** until the case page opens. For one case the sheet adds a "Read as" choice and
   a "Suggestions" button (`CaptureSheet.tsx:835-866`) but never names the setup it matched or the facts it read.
2. **The header Crisis is a solid crimson button here** (`c-capture.png`, `se-capture-ax5-end.png`) and a tinted chip
   everywhere else. On the web the header also carries "Expand".
3. **Day chips are three outlined boxes** (border and fill, rule 2); a selected chip adds a second border colour.
4. **Below "More options" the sheet is 60% empty** on a Pro Max (`case-new__promax__light.png`).

### 3.4 Manage board (`/board?manage=1`, `expo/app/board.tsx:110-457`), not verified visually

- Tone cards: `Card tone="green"` for a complete case and for "ready to log", `amber`/`blue` for the read summary
  (`board.tsx:167, 306, 357`). Colour as category, against D-60 and rule 4.
- Up to three filled teal buttons per case card: "Move to Plan", "Log this case" and **"Remove"**, all `AsyncButton`
  with no `subtle` (`board.tsx:169, 274-284`). A destructive act drawn as the primary.
- A raw ISO date in the facts line: `c.date` printed as stored (`board.tsx:186`). Anti-pattern "ISO dates".
- One bordered card per pasted line, each holding a Check and a caption (`board.tsx:371-396`). Box soup.
- A whole inline form per case (technique chips, ASA choice, Emergency check, age band, attending, site). The Log sheet
  already asks these one tap each.

### 3.5 Detailed plan review and plan form (`expo/app/paste-plan.tsx:111-499`, `expo/app/case-plan.tsx`), not verified visually

- The review ends in a stack of full-width buttons: "Add to tonight's board" (filled), "Start a case from this plan",
  "Just log it", "Open the setup: …", "Start over" (`paste-plan.tsx:425-497`).
- A status sentence carries a case ID and a three-step instruction (`paste-plan.tsx:446-448`).
- The plan form is `Card` + `Heading` + `Button` chips per section, a "My phrases" card with fields and buttons, and
  "Save the plan" filled mid-page (`case-plan.tsx:185-290, 434-470`).

### 3.6 My checklists (`expo/app/my-checklists/index.tsx`, `[id].tsx`)

- The empty page is three headings, a small-icon empty state, two paragraphs and an always-open import form
  (`my-checklists__se__light.png`).
- Lists are drawn as outlined **buttons** titled "Title · 3/12" with a loose caption under each
  (`index.tsx:147-170`), not as rows of a list.
- Three filled primaries can be on one page: "New checklist", "Create checklist", "Import" (`index.tsx:71, 96, 205`).
- The detail page edits with Move up / Move down buttons, as the case page does (`[id].tsx:147-183`).

### 3.7 Attending (`expo/app/attending/index.tsx`, `[id].tsx`, `expo/features/attending/*`)

**What works:** the idea is the area's most personal feature; names never enter a URL; "Anything B prefers?" after a
log is a quiet, skippable line (`AskAfterLog.tsx:38-41`); the message sheet re-checks for identifiers before sharing.

**What does not**

1. **The index is two rows and a blank page.** Name and chevron only; the bottom 60% is empty
   (`attending__promax__light.png`).
2. **On / Off is two outlined chips**, not a switch (`index.tsx:42-48`). The most web-like control in the area.
3. **The detail page is a form**: a heading, digest rows that do nothing, a multiline field, a filled "Save
   preference", then rows that open into a field and two buttons (`[id].tsx:74-121`). Preferences are an unsorted flat
   list, though the case page already sorts lines into Airway, Drugs, Lines (`content/caseSections.ts`).
4. **On the case page the attending is a word in a meta line** and a row at the foot. Adding their preferences is
   inside the prep disclosure (flow table above).

---

## 4. Findings and proposals

Impact is for the resident (1 to 5). Effort: S under half a session unit, M one unit, L more than one. "Decision"
names what an owner answer is needed for. Motion uses React Native `Animated` only; every item has a Reduce Motion
path that sets the end state at once; nothing loops; crisis pages are untouched.

### case-plan-01 · Case header as one designed block · visual · **Top 15**

- **Problem.** Three text lines in three components with a 16-pt gap; no glanceable structure; S-137 inconsistency.
- **Evidence.** `pro_light_default_case-…png` (y 450-700); `expo/app/case/[id].tsx:44-54`; `CasePage.tsx:179-183`.
- **Proposal.** One `CaseHeader` under the native title, 4-pt internal gap:
  - Line 1 (secondary role, muted): near-day word and date together, "Tomorrow · Fri 25 Dec", then a status word with a
    6-pt dot in the stage role ("Planned" slate, "In room" teal, "Logged" success).
  - Line 2: the facts as a single row of quiet inline tokens, "General · ASA 2 · 12 to <65 y", numerals in the numeral
    role, tabular. Tapping the row opens the existing answers sheet (`FinishCase.tsx:150-154`) so a wrong ASA is fixed
    where it is read.
  - Trailing: an attending token (person symbol + name) that opens the attending half-sheet (case-plan-13).
  - On scroll the native bar title takes over as now; no custom sticky header.
- **Impact 4 · Effort M · Decision:** none. Closes S-119 (2), S-137.

### case-plan-02 · One progress display, drawn · visual · **Top 15**

- **Problem.** Three counts, no picture.
- **Evidence.** `pro_light_default_case-…png`; `CasePage.tsx:280, 375-378`; `ChecklistSection.tsx:112-125`.
- **Proposal.** Replace the `Checklist (0/19)` heading and the prep line with one `CaseProgress` row:
  - A segmented bar, 6 pt tall, one segment per section in section order, widths by item count, 2-pt gaps, 3-pt radius.
    Unfilled `t.line`; fill in the text ink (slate), turning the success role when a section is whole. Not teal:
    progress is not an action (rule 4).
  - Right of it: "0 of 19" in the numeral role, tabular.
  - Tapping a segment scrolls to its section and opens it.
  - Motion: fill grows over `fillMs` 240, ease-out, from the old fraction. A segment that completes plays one 1 → 1.15
    → 1 scaleY over 200 ms.
  - Section headers keep their own `n/m`. The Plan card keeps `0/19`. Both now agree with one bar.
- **Impact 4 · Effort M · Decision:** none. Closes S-126 (1, 4).

### case-plan-03 · A tick that answers · motion · **Top 15**

- **Problem.** The most repeated act has no response; ticked lines do not recede; in-room rows vanish.
- **Evidence.** `TodoItem.tsx:68-72, 103-116`; `caseView.ts:54-62`; `scratch/ultracode/s2/recording/after-tick.png`.
- **Proposal.**
  - Box: fill opacity 0 → 1 and scale 0.86 → 1 over 140 ms ease-out; the check mark opacity 0 → 1 and scale 0.6 → 1
    over 120 ms, starting 40 ms later. Native driver.
  - Text: ink cross-fades to muted over `settleMs` 160. No strikethrough (a struck dose is harder to re-read).
    `Highlighted` takes a `dim` prop so doses dim with the line.
  - In room: the row fades 1 → 0 over 120 ms, then its measured height collapses over `expandMs` 200 ease-in-out, so the
    next line rises under the finger instead of jumping. The existing bounce guard (`CaseSections.tsx:250-255`) stays.
  - Untick: the reverse, 120 ms.
  - Haptic: none per item (MOTION-HAPTICS §3 stands). The section-complete light impact stays.
- **Impact 5 · Effort M · Decision:** none.

### case-plan-04 · Sections that open and fold · motion · **Top 15**

- **Problem.** Hard cuts on open, close and the 600 ms auto-fold.
- **Evidence.** `ChecklistSection.tsx:14-15, 139-158`; 04 §2.7 `expand`.
- **Proposal.** Measure the body once with `onLayout`; animate height 0 ↔ measured over `expandMs` 200 ease-in-out with
  the body's opacity over the same time (layout driver; the body is text, so cost is small). On completion: the rail
  turns the success role with the existing fill, the header icon is replaced by a filled check that scales 0.8 → 1 over
  160 ms, hold `foldDelayMs` 600, then the same collapse. The next section opens with the same expand, 80 ms later, so
  the eye is handed down the page.
- **Impact 4 · Effort M · Decision:** MOTION-HAPTICS "no animation longer than 200 ms" is met.

### case-plan-05 · Stage control with a thumb, and an honest third segment · interaction · **Top 15**

- **Problem.** No moving selection; "Log" is a button dressed as a tab; the body swaps with no transition.
- **Evidence.** `Segmented.tsx:74-121`; `CasePage.tsx:143-160`.
- **Proposal.**
  - `Segmented` gains a sliding thumb: one absolutely placed surface, `translateX` and width from each segment's
    `onLayout`, `Animated.spring` (no overshoot: damping high enough to settle in about 250 ms), native driver. The
    stacked AX layout keeps today's static fill.
  - `feel("answerChosen")` (selection tick) on change; a stage change is a choice, not a commitment, and the pattern
    already exists (`hapticRules.ts:33`).
  - Body cross-fade 160 ms on a stage change.
  - Either (a) two segments, Prep and In room, with the footer as the only way to log; or (b) keep three and make Log a
    real view: status row, the entry as the confirm card, what is owed. (b) matches 04 §6.3.
- **Impact 4 · Effort M · Decision:** (a) or (b) changes the U2.7 rule "one segmented control, Log opens the sheet"
  (a code-comment decision, not a D-number). Default if unanswered: keep three, add thumb, haptic and cross-fade only.

### case-plan-06 · The `⋯` menu and inline "Add item" · flow · **Top 15**

- **Problem.** Six disclosure rows after the checklist; notes and add-item are furthest from the top; "Edit list" leads
  every section.
- **Evidence.** `CaseSetupList.tsx:66-125`; `CasePage.tsx:295-323`; `CaseSections.tsx:460-473`; 04 §6.3 lines 465, 487.
- **Proposal.**
  - A native header menu (`ellipsis.circle`) beside Crisis on the case page: Add item, Add a pasted plan, Notes,
    Message the attending, Checklist depth (inline submenu with the three depths), Save as my checklist, Edit checklist,
    then Delete case in the destructive role. API: the router's native header menu or `ActionSheetIOS` from React Native
    core as the fallback; **which one SDK 58 supports for a header item was not verified**.
  - Each open section ends in a quiet quick-add row: `plus.circle` in teal and the placeholder "Add to Airway". Return
    adds the line and keeps the field focused for the next (the Reminders pattern). It replaces the per-section "Add
    line" field that only shows while editing (`CaseSections.tsx:592-606`).
  - "Edit list" leaves the section body; "Edit checklist" in the menu turns on edit mode for the whole page
    (case-plan-16).
  - The tail shrinks to: Suggested (when present), "Setup, tools and reading", "History". Notes become a sheet opened
    from the menu and from a persistent one-line "Notes" row directly under the checklist.
- **Impact 5 · Effort L · Decision:** none for D-74 (Crisis stays pinned in the bar on pushed screens); D-75 holds (tools
  row untouched). Lowers S-118's count by at least 1.

### case-plan-07 · Row anatomy: provenance by exception · visual · **Top 15**

- **Problem.** Two rails side by side, teal as decoration, a "Gas" tag under every line, a basis line that opens every
  section.
- **Evidence.** `TodoItem.tsx:73, 79-84`; `CaseSections.tsx:494-503, 672-717`; `pro_light_default_case-…png` x 95/147.
- **Proposal.**
  - Drop the item rail for Gas-sourced and own lines. Keep one rail only for a Suggested line, in purple (D-51, D-60).
  - Show a provenance tag only when it is not the section's default: "Your note", "Attending B", "Suggested". A
    Gas-sourced line shows nothing under it.
  - Move the basis line to the section's foot as one quiet row, "From Laparoscopic cholecystectomy setup · Sources",
    with the info symbol; citations still open in place.
  - Checkbox: 26 pt, 1.5-pt border in `t.line` strength rather than `t.muted` at 2 pt, radius 8; row padding 10 pt.
- **Impact 4 · Effort S to M · Decision:** none. D-86 concerns drug pages; the citations here are already one tap
  away today. Closes S-126 (2).

### case-plan-08 · Preparation adders as one-tap chips · flow · **Top 15**

- **Problem.** "Add room setup", "Add the airway plan", "Add Attending B's preferences (n)" are inside a disclosure
  named "2 prep steps left", drawn with typed glyphs.
- **Evidence.** `CasePage.tsx:213-277, 341-399`.
- **Proposal.** Fold the adders into the tool row's scroller, after the tools, behind a hairline divider: chips with a
  leading `plus` — "Room setup", "Airway plan A–D", "B's preferences · 4". One tap adds, the new section assembles
  (rise 8 pt + fade, 200 ms), the chip leaves, and a toast offers Undo (the existing `say` with a way back). When
  nothing is left the divider goes too; "Preparation complete" never needs a line. The "Before logging" questions keep
  their own row.
- **Impact 4 · Effort M · Decision: needs owner decision: D-61** if the surface budget counts chips inside a
  horizontal scroller as first-screen controls (S-118 already records 12 against 7). Net change with case-plan-06 and
  -07: minus the prep line, minus Edit list, minus the provenance row, plus up to 3 chips.

### case-plan-09 · Plan tab: cases lead, hero only when empty · visual · **Top 15**

- **Problem.** The hero is 21% of an SE above one case; a dead 85-pt band; a Settings-like list.
- **Evidence.** `se_dark_default_plan.png`; `pro_light_default_plan.png` y 550-960, 1590-1850; `index.tsx:44-57, 249-272`.
- **Proposal.**
  - With plans: the day sections lead. "Start a case" becomes the tab's one filled teal primary as a 56-pt row with a
    leading `plus` (rule 1), above the first day.
  - With no plans: one hero empty state. The illustration, "Nothing planned yet", one line, and the two ways in
    ("Start a case", "Paste tonight's board"). The separate `EmptyState` under a hero goes.
  - Day headers carry the date and a count: "Tomorrow · Fri 25 Dec · 3 cases", sticky while their day scrolls.
  - "Get ready" rows get slate SF Symbols and values: Tonight's board "3 planned", My checklists "4", Room preparation
    "Done today" or the count left.
  - `GET_READY_GAP` returns to `SECTION_GAP`; the tab-bar sliver it guards against is handled by content inset.
- **Impact 4 · Effort M · Decision: needs owner decision: D-61** only if the Plan budget is exceeded by the row values
  (words). The control count does not rise.

### case-plan-10 · The case card as a glance, and a zoom into the case · visual · **Top 15**

- **Problem.** A three-line "Next:" paragraph, a muted fraction, a 4-pt rail; no continuity into the case page.
- **Evidence.** `plan__promax__light.png`; `CaseCard.tsx:150-190`; `planModel.ts:74-96`.
- **Proposal.**
  - Replace the rail and fraction with a 22-pt progress ring at the trailing edge (stroke 3, `react-native-svg` is
    installed), the count beside it in the numeral role. The ring fills over 240 ms when the tab regains focus after a
    tick.
  - "Next:" shows only a line that has a checkbox, one line on Plan when a day has more than one card.
  - The owed line keeps its caution icon and amber (unchanged).
  - Wrap the card in `Link.AppleZoom` with the case page's header as `Link.AppleZoomTarget`, so the card grows into the
    page. Present in `expo/node_modules/expo-router/build/link/Link.d.ts:11-12`; **behaviour on this stack and with
    the custom `PressableScale` was not verified**, so gate it behind a simulator check and fall back to the push.
- **Impact 4 · Effort M · Decision:** none.

### case-plan-11 · Swipe and long-press on case cards · interaction · **Top 15**

- **Problem.** JS-thread swipe with a word-only panel; no context menu.
- **Evidence.** `SwipeRow.tsx:33-58, 60-90`; open row S-115 (the swipe test fails with Reduce Motion off).
- **Proposal.**
  - Swipe: `translateX` on the native driver; the panel shows a `trash` symbol over the word; at the threshold the
    symbol scales 1 → 1.2 → 1 (120 ms) with one light impact (a destructive commit, so within rule 6); on release past
    it the row slides out (200 ms ease-in) and its height collapses (200 ms) before the Undo toast appears; short of it,
    the row springs back. Fix S-115 in the same unit.
  - Long-press: `Link.Preview` + `Link.Menu` on Plan and Today case cards: Open in the room, Log it, Move to another
    day, Remove (destructive). Each has a tap path already (case page, Edit plans), so B-10 holds.
- **Impact 4 · Effort M · Decision:** none.

### case-plan-12 · Bring the four legacy routes into Flowline · visual · **Top 15**

- **Problem.** Manage board, Detailed plan review, the plan form and My checklists use tone cards, stacked filled
  buttons and a raw ISO date.
- **Evidence.** `board.tsx:167-284, 306, 357-396`; `paste-plan.tsx:425-497`; `case-plan.tsx:185-290, 434-470`;
  `my-checklists/index.tsx:71, 96, 147-170, 205`. Not verified visually.
- **Proposal.**
  - **Manage board:** a day-grouped list of compact `CaseCard`s. A card that still owes answers shows the caution line
    ("To set: ASA, attending"); tapping it opens the existing question sheet rather than an inline form. Swipe to remove
    with Undo. One footer primary, "Log all ready (3)". "Move to Plan" becomes the card's tap. Dates through
    `dayTitle`. No tone cards.
  - **Detailed plan review:** one grouped list of what was read (field, value, edit chevron), unanswered fields as
    question rows, one footer primary and one text secondary. Setup links become rows.
  - **Plan form:** sections as grouped lists with chip rows; "My phrases" moves to its own pushed screen; "Save the
    plan" is the pinned footer with the dirty state in the button, not a "Not saved yet" line.
  - **My checklists:** see case-plan-17.
- **Impact 4 · Effort L (three units) · Decision:** none.

### case-plan-13 · The attending as an object · feature · **Top 15**

- **Problem.** A name in a meta line; a blank index; a form for a detail page; chips for a switch.
- **Evidence.** `attending__promax__light.png`; `attending/index.tsx:23-48`; `attending/[id].tsx:74-121`.
- **Proposal.**
  - **Attending card** (index rows and the detail header): a 40-pt monogram in a slate circle, the name in the card
    title role, "6 cases together · last Tue 22 Dec" from the local log, and the count of preferences as a numeral.
  - **Detail:** preferences grouped under the case page's own section names and icons (Airway, Drugs, Lines,
    Emergence) by the same grouping the checklist uses; inline quick-add per group; swipe to remove with Undo; tap to
    edit in place. The top three stay pinned as "Most used".
  - **On the case page:** the header's attending token opens a half-sheet of that card with one primary, "Add 4 to this
    checklist". This is the two-tap path that today needs a disclosure.
  - **Index:** a native `Switch` row for "Ask after a case", inside the list.
- **Impact 4 · Effort M · Decision:** none. No identifier is added: names and the case log are already on the phone,
  and the route still carries no name.

### case-plan-14 · The assembly moment · motion · **Top 15**

- **Problem.** The product's signature act, a few words becoming a prepared case, looks like a page load.
- **Evidence.** `SectionMotion.tsx:67-91`; `CaseSections.tsx:230-234`; `caseMotion.ts:53-77`.
- **Proposal.** Once per build, within the existing `isJustCaptured` window:
  - Each section rises 12 pt and fades in, 200 ms ease-out, 50 ms stagger, at most 6 (later ones appear with the sixth).
  - The progress bar's segments draw left to right over the same 500 ms.
  - "0 of 19" counts up from 0 over 400 ms, tabular, so its width never moves.
  - The existing light impact fires as the last section lands, not on the tap.
  - Reduce Motion: everything is in place on the first frame.
- **Impact 4 · Effort M · Decision:** none (each piece is 200 ms or under; the whole runs about 500 ms and delays no
  tap, since the page is interactive from the first frame).

### case-plan-15 · Show what Gas read, in the sheet · feature · **Top 15**

- **Problem.** The sheet gives no sign of what it matched until after Start.
- **Evidence.** `CaptureSheet.tsx:748-866`; `c-capture.png`.
- **Proposal.** Under the field, once the text reads as one case, a live "reading" card:
  - Title line: the matched setup, "Laparoscopic cholecystectomy · 19 items".
  - Fact tokens: "General", "ASA 2", "12 to <65 y", "Attending B". A fact Gas could not read is a dashed token, "ASA?".
    Tapping a token corrects it in place.
  - "No identifiers found" or "2 removed" as the card's foot, replacing the loose caption.
  - It takes the place of the "Read as" choice for a single case (the choice stays reachable in More options).
  - The primary's label becomes specific: "Start · Lap chole · Tomorrow".
  - Motion: the card fades and rises 8 pt over 160 ms when the first match appears; tokens change with a 120 ms
    cross-fade.
  - Also: the sheet's Crisis control takes the tinted chip used on every other screen.
- **Impact 5 · Effort L · Decision: needs owner decision: D-61** (the sheet has a 9-control budget at 375 x 667,
  `CaptureSheet.tsx:849-851`; tokens are controls). This overlaps the capture area's audit; build once.

### case-plan-16 · Edit mode with handles, not buttons · interaction

- **Problem.** Four outlined buttons under every row while editing; no drag.
- **Evidence.** `CaseSections.tsx:554-586`; `my-checklists/[id].tsx:147-183`.
- **Proposal.** iOS list editing: a leading red `minus.circle.fill` (tap, then a trailing "Delete" confirms), a
  trailing `line.3.horizontal` handle, the text editable in place. Drag within a section with `PanResponder` and
  `Animated` (the lifted row scales to 1.02 with the one floating shadow; neighbours shift 200 ms). Move up and Move
  down stay as VoiceOver custom actions and as a long-press menu, so every drag has a tap path (B-10). Shared by the
  case page and My checklists.
- **Impact 3 · Effort L · Decision:** none.

### case-plan-17 · My checklists as a list · state

- **Problem.** A form dump when empty; buttons as rows; three primaries.
- **Evidence.** `my-checklists__se__light.png`; `my-checklists/index.tsx:71-222`.
- **Proposal.** One grouped list: title, "12 items · used on 3 cases", a small ring. A header `+` menu: New checklist,
  Paste a list, From a case setup. Import and New open as sheets. Favourite setups become a second group in the same
  list. Empty: one illustration, one line, one action.
- **Impact 3 · Effort M · Decision:** none.

### case-plan-18 · Tool chips that show their number · visual

- **Problem.** Name-only chips with a border and a fill; a clipped scroller.
- **Evidence.** `ToolChip.tsx:74-80`; `CaseTools.tsx:137-160`; `after-tick.png` x 1126.
- **Proposal.** A tinted fill and no border. When the case supplies every input, the chip shows the tool's own result
  in the numeral role after the name (the `chipResult` path named in `CaseTools.tsx:4-6`); otherwise "add weight" as
  now. The scroller bleeds to the screen edge with a 20-pt content inset, so a cut chip reads as "more" rather than as
  a fault.
- **Impact 3 · Effort S · Decision:** none (D-75 kept).

### case-plan-19 · The largest text sizes: give the first screen back · a11y

- **Problem.** At AX5 the first screen is title, meta and a button.
- **Evidence.** `pro_light_largest_case-…png`; `se_dark_largest_case-…png`; `se_light_largest_plan.png`.
- **Proposal.** From AX1: the footer label shortens to "Log case" on one line; the two meta lines merge into one
  wrapped line; the Plan hero drops to the 56-pt row of case-plan-09. Target: at AX5 on the SE the first section
  header of the case page is on the first screen.
- **Impact 3 · Effort S · Decision:** none.

### case-plan-20 · A footer that fits the stage · copy

- **Problem.** "Case done · log it" on a case planned for tomorrow at 0 of 19.
- **Evidence.** `pro_light_default_case-…png`; `caseView.ts:79-88`.
- **Proposal.** Keep one footer action. In Prep on a case dated after today: "In the room" (switches stage, marks the
  case current). In room and on the day: "Case done · log it". Logged: as now. The progress count sits at the footer's
  trailing edge, as 04 §6.3 draws it.
- **Impact 3 · Effort S · Decision:** changes the U2.7 footer rule (code comment, not a D-number). Default if
  unanswered: no change.

### case-plan-21 · Glyphs and small copy · copy

- `✓ Done` / `○ To do` become icon + word (`CasePage.tsx:391-393`).
- The typed `→` in the basis line becomes "From Lap chole: Laparoscopic cholecystectomy setup".
- "Edit this case's answers" becomes "Edit log answers".
- The Detailed plan status sentence (`paste-plan.tsx:446-448`) becomes "Added for Fri 25 Dec." with a "View board" way
  back.
- **Impact 2 · Effort S · Decision:** none.

### case-plan-22 · A finish moment · motion

- **Problem.** Logging a case ends in a toast.
- **Evidence.** `FinishCase.tsx:141-146`; the Ready to log sheet in `scratch/ultracode/s4/native/logsheet.png`.
- **Proposal.** On a successful log from the case page: the progress bar fills to whole in the success role (240 ms),
  the status dot in the header turns to "Logged" with a 160 ms cross-fade, and the existing success haptic fires
  (`caseSaved`). No confetti, nothing that loops.
- **Impact 3 · Effort S · Decision:** none.

---

## 5. Big ideas

1. **The Flowline progress bar.** One segmented bar that is the case: on the case page header, as a ring on every case
   card, and filling during assembly and at the finish. It gives the design language the visible "flow line" its name
   promises and replaces three counts (case-plan-02, -10, -14, -22).
2. **Capture that shows its reading.** A live card in the Start a case sheet naming the matched setup and the facts as
   correctable tokens, then a zoom into an assembling case page (case-plan-15, -14, -10). Needs owner decision: D-61.
3. **The attending card.** A person-shaped object with a monogram, cases together, preferences grouped by the
   checklist's own sections, and a half-sheet on the case page that adds them in one tap (case-plan-13).
4. **A native case menu and inline quick-add.** The `⋯` menu of the spec plus a Reminders-style add row per section
   removes the six-row tail and most of the edit chrome (case-plan-06, -16).
5. **A case clock for the room.** `roomAt` is already stamped when a case enters the room
   (`expo/content/caseWorkspace.ts:430`, `expo/features/case/saveCase.ts:16-17`). Show elapsed time as a tabular numeral
   in the In room header, with resident-set marks (no clinical intervals from Gas without a cited source). A Live
   Activity is the natural extension. **Needs owner decision:** the program's optional Live Activity track and the
   feature freeze after session 7 (`ops/prompts/ULTRACODE-PROGRAM.md` lines 613, 646).

---

## 6. Suggested build order

| Order | Unit | Findings | Why here |
|---|---|---|---|
| 1 | Touch and motion kit: tick, section expand, segmented thumb, native-driver swipe | 03, 04, 05 (thumb only), 11 (swipe) | Shared components; every later unit inherits it |
| 2 | Case header, progress bar, row anatomy | 01, 02, 07, 18, 19, 21 | One pass over the first screen; closes S-119, S-126, S-137 |
| 3 | Case menu, quick-add, prep chips | 06, 08 | Needs the D-61 answer first |
| 4 | Plan tab and case card | 09, 10, 11 (menu) | Uses the ring from unit 2 |
| 5 | Attending card | 13 | Uses the quick-add row from unit 3 |
| 6 | Assembly, finish, capture reading card | 14, 22, 15 | The signature moments, on finished parts |
| 7 | Legacy routes, My checklists, edit mode | 12, 17, 16 | Largest; lowest daily use |

Before unit 1, capture the nine missing states listed in §1 on the simulator, light and dark, default and AX5.

## 7. Decisions this plan touches

- **D-61 (budgets never raised):** case-plan-08, -09, -15. Each is written to lower or hold the control count; the
  owner should confirm how chips in a horizontal scroller and tokens in a card are counted.
- **U2.7 code-comment rules** (one segmented control with Log as a sheet; one footer label): case-plan-05 (a)/(b) and
  -20. Defaults keep today's behaviour.
- **Optional Live Activity track and the feature freeze:** big idea 5.
- **Kept as they are:** D-07, D-12, D-13, D-51, D-60, D-74, D-75, D-86; no haptic per checklist item; no haptics or
  motion changes on crisis pages; React Native `Animated` only.

## 8. Not verified

- Nine states were judged from code without a screenshot (§1).
- `Link.AppleZoom`, `Link.Preview` and `Link.Menu` exist in the installed router's type files; their behaviour on
  React Native 0.88.2 with native tabs, and inside `PressableScale`, was not run.
- Which API gives a native header menu in expo-router 58 was not checked.
- `chipResult` is named in a comment (`CaseTools.tsx:4-6`); the function itself was not read.
- No outside web page was fetched in this audit. The iOS patterns referred to (list edit mode, swipe actions, context
  menus, segmented controls, Live Activities) are from Apple's Human Interface Guidelines at
  `https://developer.apple.com/design/human-interface-guidelines/` (pages: lists-and-tables, context-menus,
  segmented-controls, playing-haptics, motion, live-activities); these URLs were written from memory and not opened.
- No measurement was taken; every pixel position quoted is read off a 3x screenshot by eye.
