# Content visuals: where Gas's clinical content could be shown far better

Read-only planning report, 24 Dec 2026, branch `claude/ultracode-s6` at `9226b725`. No repository file was changed.
Scope: richer visual and interactive reference components that need **no new clinical claim** (same sourced values,
shown better). Paths are relative to `/Users/viren/Developer/Gas-TestFlight/` unless absolute.

**Where this file is.** The task asked for `/private/tmp/claude-501/s/886859442005/scratchpad/reports/cross-content-visuals.md`.
Plan mode allowed one writable file only (this one), so the full report is here instead. One empty folder
(`.../scratchpad/reports/`) was created before the plan-mode notice arrived; nothing was written into it.

## One-screen summary

- The content is far more structured than the pages show. 67 v1 monographs each carry separate `onset` and `duration`
  strings, 7 local anesthetics carry numeric mg/kg limits, 11 score tools carry source-defined bands, 18 blocks carry
  a list of covered regions, and 7 tables (airway sizes, vitals, anticoagulants, volatile agents) are typed records.
  Almost all of it is drawn as paragraphs in a card.
- The design specification already asked for two of the biggest upgrades and they were not built: a dose **table**
  and an onset chip on the drug page, and an **image-first** block page with overlay toggles
  (`ops/v3/fable/04-DESIGN-SYSTEM.md:517-563`).
- `react-native-svg` 15.16.0 is already a dependency at HEAD (`expo/package.json:63`) and already draws charts
  (`expo/features/today/TodayCharts.tsx:3`). Every proposal below can be built with it and React Native Animated:
  **no new native module is needed for content visuals.**
- 18 proposals follow. Seven are small (under a day each). Three need original artwork and a clinician's look.
- Eleven tempting ideas need a value Gas does not hold; each is flagged "needs a cited source" in section 6.
- The one rule that makes all of this safe: **a picture never replaces the words.** The verbatim string and its
  source line stay on the page, in the same place, and the graphic is drawn from that string by a tested table.

## 1. What I looked at

**Code and content (read first-hand):** `expo/content/catalog.ts`, `drugs.ts`, `drugDetails.ts`, `appstore/drugs.v1.ts`,
`appstore/types.ts`, `appstore/library.ts`, `appstore/crisisProtocols.v1.ts`, `appstore/pediatricVitals.v1.ts`,
`crises.ts`, `cheatSheets.ts`, `regional.ts`, `blockDetails.ts`, `blockCoverage.ts`, `blockImages.ts`, `labs.ts`,
`caseSetupIndex.ts`, `caseSetupBodies.ts`, `setupGlance.ts`, `caseChecklists.ts` (model), `cabgSteps.ts`,
`anticoagulants.ts`, `pediatricAirway.ts`, `adultAirway.ts`, `tools.ts` (model and two tools), `toolLive.ts`;
`expo/utils/riskScores.ts`, `airwayRisk.ts`, `qtc.ts`, `freshGas.ts`; `expo/app/library/[id].tsx`,
`expo/app/(tabs)/or/crisis/[protocolId].tsx`; `expo/features/DrugDetail.tsx`, `drugPage.ts`, `doseRows.ts`,
`doseFor.ts`, `DoseForWeight.tsx`, `Labs.tsx`, `BlockImages.tsx` (header and outline), `ToolPanel.tsx` (result part);
`expo/components/ui/Result.tsx`.

**Rules:** `ops/design/IMAGE-POLICY.md`, `ops/standards/CLINICAL-CONTENT.md`, `ops/prompts/ULTRACODE-PROGRAM.md` §3 and
§5, `ops/v3/fable/04-DESIGN-SYSTEM.md` §6.5-§8, `ops/DECISIONS.md` (D-10, D-12, D-40, D-51, D-60, D-61, D-75, D-78, D-86,
D-90, D-91), `ops/REGULATORY.md:33-55`, `ops/knowledge/anesthesia/FEATURE-MINING.md` (catalog K01-K67),
`HOW-TO-READ.md`. No textbook was downloaded and Drive was not listed.

**Screenshots viewed (22):**

| Page | Files |
|---|---|
| Drug, refurbished | `scratch/ultracode/s5/native/end/pro_light_default_library-drug-1.png`, `se_dark_largest_library-drug-1.png`; `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/library-drug-1__promax__dark.png`; `scratch/ultracode/s6/shots/native/s7/drug-17-after.png` |
| Drug, v1 monograph | `scratch/ultracode/s10/shots/b-library-rx-esmolol.png` |
| Block | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/library-block-interscalene__promax__light.png` |
| Setup | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/library-setup-lap-chole__se__dark.png` |
| Calculators | `scratch/ultracode/s5/native/end/pro_light_default_tool-apfel.png`, `pro_dark_default_tool-local-max.png`, `pro_light_default_appstore-calculators.png`; `shots-web/or-tools__promax__light.png` |
| Crisis | `scratch/ultracode/s5/native/end/pro_light_default_or-crisis-mh.png`, `se_dark_default_or-crisis-mh.png`; `scratch/ultracode/s6/shots/native/s7/mh.png`; `shots-web/appstore-crisis-malignant-hyperthermia__promax__dark.png` |
| Other | `shots-web/appstore-references__promax__light.png`, `case-case-demo-lap-chole__promax__light.png`, `library__se__light.png`; `scratch/ultracode/s10/shots/desmo.png` |

There is no native screenshot of a block page, a setup page or a calculator **with a result showing** in the folders
named; those were judged from the web export and from code. Say so before building on them.

## 2. The content, counted

Counted with `rg` on the source files, not by running the app.

| Type | Count | Where | Shape today |
|---|---|---|---|
| Case setups | 457 | `expo/content/caseSetupIndex.ts` (ids `setup-…`), bodies in `caseSetupBodies.ts` | 8 fixed sections of prose each (`caseSetupIndex.ts:19-28`); 34 have a curated checklist (`curated: true`, `caseChecklists.ts`) |
| Drug pages | 69 = 28 + 41 | `drugs.ts` (28 `drug-N`), v1 monographs shown as `rx-…` (`features/drugPage.ts:2-3`) | 67 v1 monographs with `dose`, `onset`, `duration`, `mechanism`, `contraindications`, `interactions`, `pediatricDose`, `notes`, optional `maxDose` (`appstore/types.ts:60-73`) |
| Tool entries | 58 | 49 rows in `catalog.ts:53-386`, plus `percent`, `units`, 2 assessment tools, 5 v1 tools | 51 `ToolDefinition`s (`tools.ts:178`); a result is `{label, value, over?, short?}` strings (`tools.ts:134`) |
| Nerve blocks | 28 | `regional.ts:31` | 22 have an image set (`blockImages.ts`, 80 files in `expo/assets/images/regional/`); 18 have a coverage record (`blockCoverage.ts:145`) |
| Crisis, 2.0 | 7 | `crises.ts:14`, `catalog.ts:785-833` | 5 titled actions and 2 cautions each |
| Crisis, v1.0.0 | 13 protocols, 105 steps | `appstore/crisisProtocols.v1.ts` | each step has `order`, `action`, `detail`, `isCritical` |
| Cheat sheets | 7 | `cheatSheets.ts:54` | rows built from other data, never retyped (`cheatSheets.ts:1-6`) |
| Labs | 8 | `labs.ts:95` | 6 groups; only 3 carry numbers (`labs.ts:23,62,75`) |
| Topics | about 21 | `catalog.ts:387-763` and single-file topics | sections of prose |

My tally is about 655. The tests say 664 pages (`expo/tests/content-hash.test.ts:92`) and the Library screen at HEAD
says "665 references" (`shots-web/library__se__light.png`). I did not run the catalog, so the per-type split is
approximate by about 10, and the 664 / 665 difference is not explained here.

## 3. What the screenshots show

1. **Drug page, first screen is a card of paragraphs.** On the Pro in light the "Dosing context" band takes about 300 px
   before the first number, the two populations are bold headings over prose, and the second dose line wraps inside a
   unit: "25-75 mcg/kg/" then "min (sedation)" (`pro_light_default_library-drug-1.png`, 22 Dec). The web export at HEAD
   draws that line as three rows (`library-drug-1__promax__dark.png`), so the wrap may be fixed; **not verified on
   native at HEAD**.
2. **At the largest text size the dose is off the first screen.** Title, subtitle and the "Dosing context" header fill
   an iPhone SE (`se_dark_largest_library-drug-1.png`). Any new header must shrink or go at accessibility sizes, not add.
3. **Onset and duration are buried.** On Esmolol the first screen is Dose, Contraindications, Add to case, then
   "Pediatric dose" (`b-library-rx-esmolol.png`). "Onset and duration" is one sentence in a later section
   (`appstore/library.ts:40`).
4. **Block page: the image is third.** Summary, then a full-width "Add to case", then an "Images" band, then the photo
   (`library-block-interscalene__promax__light.png`). The second photo's caption and credit are clipped at the card
   edge ("The same distributio", "Image: The POCUS Atlas"), and Side is a row of two buttons under the strip. The
   specification drew this page image-first with toggles on the image (`04-DESIGN-SYSTEM.md:543-563`).
5. **Setup page: title, one chip, then a tools card.** The lap chole title takes three lines on SE; the only glance is
   "Position Supine" (`library-setup-lap-chole__se__dark.png`). The eight sections are not visible as a shape.
6. **Calculators: no sense of progress, and the answer is a number alone.** Apfel shows four Yes / No pairs and an empty
   tray "Answer each one; the result shows here." (`pro_light_default_tool-apfel.png`). Local-anesthetic maximum opens on
   a nine-line caution and a tall stack of product chips (`pro_dark_default_tool-local-max.png`). The v1 calculators
   show "BMI 24.2 kg/m² (Normal)" as a row (`pro_light_default_appstore-calculators.png`).
7. **Crisis page: five identical cards.** Each step is a card with a shield, a title, prose and a tick
   (`pro_light_default_or-crisis-mh.png`, `se_dark_default_or-crisis-mh.png`). The step with the dose looks like the
   others. The v1.0.0 screen numbers its steps and puts the dantrolene numerals on top
   (`appstore-crisis-malignant-hyperthermia__promax__dark.png`).

## 4. Rules every visual must keep ("the contract")

Give this block to every builder of a unit below.

1. **Words first.** The verbatim string stays on the page where it is today. A graphic is a second drawing of it.
   Hide the graphic from screen readers and let the text be read, as `TodayCharts.tsx:7-21` does.
2. **Parsed by a table, not a guess.** Numbers come from a hand-built map checked by a test, in the manner of
   `ROW_STARTS` (`expo/features/doseRows.ts:14`), or from a rule scored at 95% precision on a blind held-out set, in
   the manner of the setup glance (`expo/content/setupGlance.ts:238-244`). A string that does not parse draws no
   graphic; the page is then exactly today's page.
3. **No zone, band or colour the source does not define.** Red is crisis or destructive only and purple is
   "Suggested" only (D-60). Amber is used only where `over` already marks a value past its maximum (`tools.ts:133`).
4. **D-86 and rule 14.** Every dose keeps its one source line directly under it, inside any table. No dose, maximum
   or caution goes behind a tap, a fold, a horizontal scroll or the View choice (`ULTRACODE-PROGRAM.md:443-445`;
   `expo/tests/drug-page.test.ts`).
5. **D-12.** Never edit `expo/content/appstore/*.v1.ts`. The `/appstore/*` screens do not change. A new view of v1
   values is a 2.0 page; `tests/content-hash.test.ts` and `tests/appstore-parity.test.ts` stay untouched.
6. **Crisis pages.** Pinned safety strings stay, no haptics, nothing loops, the lock never gates them. Crisis cards
   are general reference, never a patient-specific directive (`ops/REGULATORY.md:55`).
7. **Motion and sizes.** Reduce Motion is instant. At the largest text size a graphic that does not fit is not drawn
   (text only). It holds in dark, OR-dim, increased contrast and glove mode; colours come from theme tokens only.
8. **Images.** Original (Gas) drawings need a record in `expo/content/imageCredits.ts` and, where they show anatomy,
   a note in `ops/TESTFLIGHT-REVIEW.md` for a clinician (`ops/design/IMAGE-POLICY.md:38`, `:42-45`). No tracing of textbook,
   NYSORA or AHA figures (`IMAGE-POLICY.md:22-24`, `:42`).
9. **Web twin.** Each component renders in the web export, because the automated gate runs there.

## 5. Proposals

Effort: **S** under a day, one unit. **M** one to two units. **L** a session, or needs artwork or an owner answer.
Suggested component names are in code font; none exists yet unless stated.

### A. Drug pages

**1. Dose table (`DoseTable`). Effort S-M.**
- *What.* Draw the dose block as aligned rows: use or population on the left, amount in the numeral role, unit and
  route lighter, one hairline between rows, the source line as the table's foot. It replaces bold-heading-over-prose.
- *Fields.* `propofolDoses` (`expo/content/drugDetails.ts:65`, drug-1's label rows); `doseRows()` and `splitUse()`
  (`expo/features/doseRows.ts:51-69`), which already cut a v1 dose line into rows at its own semicolons.
- *Applies to.* 38 pages listed in `ROW_STARTS` today; the other 31 drug pages keep their sentence until someone adds
  a row to the table by reading the line.
- *Must keep.* Rows joined with "; " are the v1 string again (D-12, `doseRows.ts:2-3`). Source line under the table
  (D-86). All rows open in both views.
- *Why.* The specification asked for "a table, not three paragraphs" (`04-DESIGN-SYSTEM.md:529-531`).

**2. Onset and duration time bar (`TimeBar`). Effort M.**
- *What.* One horizontal bar per route on a shared logarithmic time axis (seconds to days): a thin lead-in for onset,
  a filled span for duration, the range ends drawn as a soft edge. The words "Onset 15-30 sec · Duration 5-10 min"
  sit right above it.
- *Fields.* `Drug.onset` and `Drug.duration` (`expo/content/appstore/drugs.v1.ts`, all 67 monographs have both);
  shown today as two text rows on `drug-N` pages (`expo/features/drugPage.ts:200-201`) and one sentence on `rx-`
  pages (`appstore/library.ts:40`).
- *Applies to.* About 50 of 67 parse as numeric ranges. Qualitative values draw no bar: "Immediate",
  "Infusion-dependent", "Fast (low pungency)", "Complete reversal", "Minutes".
- *Must keep.* The verbatim strings. Parsed values live in a checked table (contract 2). Route-specific strings
  ("30-60 sec IV; 3-8 min IM") give one bar per route or none.
- *Flag.* A **peak-effect marker needs a cited source**: no monograph holds a peak time.

**3. Quick-facts strip under the title (`FactStrip`). Effort S.**
- *What.* One row of quiet chips: class icon, route(s), onset, duration. It uses the existing `NumberChip`
  (`expo/components/flow/NumberChip.tsx`) as the setup page's glance row does (`expo/app/library/[id].tsx:183-192`).
- *Fields.* `category`, `onset`, `duration` from the monograph; routes read from the dose chip (`doseChip`,
  `expo/features/drugPage.ts:208`, `:253`).
- *Applies to.* 67 pages.
- *Must keep.* **No dose in the strip** unless the owner says a second sighting of a dose without its own source line
  is acceptable (open question 1). Not drawn at accessibility sizes (finding 2).

**4. Class comparison table (`RefTable` in a "Compare" page). Effort M.**
- *What.* One page per class: drugs down the side, Dose / Onset / Duration / Maximum across, first column pinned,
  tabular numerals, each row a link to its drug page. Below the largest two text sizes it is a table; above, stacked
  cards.
- *Fields.* The category arrays of `drugs.v1.ts:3-708` (induction, opioids, NMBs, vasopressors, antihypertensives,
  antiarrhythmics, reversal, volatile, antiemetics, hemostatics, analgesics, pulmonary), read through `checkedDrugs`
  (`expo/content/drugChecks.ts:2052`) so corrections show.
- *Applies to.* 12 classes, 67 drugs. `cheatSheets.ts:29-52` already builds two such sheets as label / paragraph rows.
- *Must keep.* Each row carries its source line (`doseCiteLine`, `expo/content/citeLabel.ts`). A dose is never in a
  column that needs a sideways scroll to reach: Dose is the second column, always on screen (contract 4).
  `/appstore/references` stays as it is.
- *Note.* This is a new page type. It needs to be on the owner's named list of features (open question 4).

**5. Source line as one tappable tag (`SourceTag`). Effort S.**
- *What.* The quiet "Source: M&M 7e ch 9 · Barash 9e ch 19" line stays one line, and a tap opens the full reference in
  a sheet instead of sending the reader to the Sources fold at the page's end.
- *Fields.* `page.labelCite`, `page.v1Cite`, `section.cite` (`expo/features/drugPage.ts:105`, `:124`, `:127`); `CitationPanel`
  and `EvidenceBadge` exist (`expo/components/ui/CitationPanel.tsx`, `expo/components/flow/EvidenceBadge.tsx`).
- *Applies to.* Every dose on 69 drug pages, then tool notes and block pages.
- *Must keep.* The line itself is always visible; the tap adds, hides nothing (D-86).

### B. Calculators

**6. Score scale under the answer (`ScoreScale`). Effort M.**
- *What.* A stepped scale with one cell per possible score or band, the cell reached marked and labelled with the
  source's own words ("3 of 4 · about 60% · High"). While answering, the tray shows "2 of 4 answered" as dots.
- *Fields.* `apfelRisks` and the Low / Medium / High rule (`expo/utils/riskScores.ts:30-48`), `rcriRates` (`:4-7`),
  `ARISCAT_POINTS` (`:122`), `PERISCOPE_POINTS` (`:155`), DASI's 34 and 58.2 (`:50-55`), `DISCHARGE_SCORE` = 9 of 10
  (`expo/utils/pacuScores.ts:114`), `INTUBATION_INCIDENCE` (`expo/utils/airwayRisk.ts:33-40`), the QTc limit 450 / 470
  (`expo/utils/qtc.ts:30`).
- *Applies to.* 11 of 51 tools: apfel, rcri, ariscat, periscope, dasi, stop-bang, aldrete, pads, airway-assessment,
  qtc, fire-risk.
- *Must keep.* A partial score is never shown: every factor must be answered (`riskScores.ts:9-11`). Cells are slate;
  no green-to-red ramp, because no source calls a band safe or dangerous and red is crisis only (D-60).

**7. Limit bar for local anesthetic (`LimitBar`). Effort M.**
- *What.* Two bars, "By weight" and "Absolute cap", with the lower one marked as the maximum. In the block volume
  planner, one meter per agent as a share of its maximum and a total meter with a line at 100%.
- *Fields.* `localMaximum()` result `byWeightMg`, `capMg`, `lowerMg`, `limitedBy` (`expo/content/tools.ts:1117-1131`);
  `blockPlan()` `mg`, `maxMg`, `fraction` (`tools.ts:2206`); `over` on a row past its maximum (`tools.ts:133`).
- *Applies to.* 2 tools (`local-max`, `block-plan`) and the `lidocaine` ceiling tool.
- *Must keep.* A dose ceiling is never the hero (`expo/content/toolLive.ts:211-217`): the bar is a labelled row, body
  size. The only zone is the 100% line; amber only past it.

**8. With and without epinephrine, side by side (`RangeBars`). Effort S.**
- *What.* Seven agents, two bars each on one mg/kg axis, the numbers at the bar ends.
- *Fields.* `localAnesthetics[].maxDoseWithout`, `maxDoseWith` (`drugs.v1.ts:724-732`), drawn today as a sentence per
  agent (`appstore/library.ts:85-88`); `localProducts` (`expo/utils/localAnesthetic.ts:8`) for the reconciled sheet.
- *Applies to.* 2 pages: `local-products` and `cheat-local-max`.
- *Must keep.* v1 numbers verbatim on the v1-sourced page (D-12); the reconciled page keeps its two book citations.
  Both are maximums: the source line sits under the chart (D-86).

**9. Fresh gas: agents compared at the chosen flow. Effort S.**
- *What.* Four bars of driving-equivalent miles per hour at the flow entered, the chosen agent marked.
- *Fields.* `AGENT_TABLE[agent].miles` at 0.5, 1, 2, 5 L/min, `gwp100`, `lifetime` (`expo/utils/freshGas.ts:22-56`).
- *Applies to.* 1 tool (`fresh-gas`). Not a clinical dose; lowest safety load of the list.
- *Must keep.* Table values only; a flow between the table's columns uses whatever `milesPerHour` already does
  (`freshGas.ts:61`), with no new interpolation.

### C. Blocks and images

**10. Image-first block page. Effort M.**
- *What.* The ultrasound or area image directly under the title, edge to edge, with Labels / Mirror / Probe / Area as
  a segmented overlay on the image; a paged carousel with dots in place of the clipped side-scroll strip; space
  reserved by aspect ratio so nothing jumps; "Add to case" moves below the image.
- *Fields.* `BlockImageSet.area`, `.probe`, `.scans` with `plain` / `labeled` pairs (`expo/content/blockImages.ts:9-33`);
  the slider, zoom view and Side choice already exist (`expo/features/BlockImages.tsx:1-12`).
- *Applies to.* 22 block pages.
- *Must keep.* The credit line "Image: The POCUS Atlas, CC BY-NC 4.0" under every image, whole, never clipped (D-10,
  D-40; `BlockImages.tsx:41`). Plain and labelled frames keep identical pixels (`IMAGE-POLICY.md:44`). D-78: first
  content directly under the title.

**11. Block facts strip. Effort S.**
- *What.* Chips for position, probe and needle, a volume chip with its source, and a tool chip to the local
  anesthetic maximum.
- *Fields.* `BlockDetail.position`, `.probe`, `.needle` (`expo/content/blockDetails.ts:6-13`), `Block.volume`
  (`expo/content/regional.ts:21`), `BLOCK_SAFETY_LINKS` (`regional.ts:29`).
- *Applies to.* Blocks with a detail record (count not taken; a block without one shows no strip).
- *Must keep.* Volume is a dose-like number: the full Volume sentence and its source stay open below, and the chip
  shows only what the sentence opens with. If a short form cannot be cut verbatim, no chip.

**12. Coverage map, drawn by Gas (`RegionMap`). Effort L.**
- *What.* A plain front and back body outline in SVG with the regions a block covers filled, and the nerves it often
  spares listed beside it. In the compare tool, two blocks on one outline show the overlap and the gap.
- *Fields.* `Coverage.covers` (21 named `Region`s, `expo/content/blockCoverage.ts:7-52`), `.spares` with `GAPS`
  labels (`:54-134`), `compareBlocks()` (`:292`).
- *Applies to.* 18 block pages and the `block-compare` tool.
- *Must keep.* Regions exactly as the books name them, with the file's own caveat that real spread varies
  (`blockCoverage.ts:1-5`). Original (Gas) artwork with a credits record; a clinician looks at it before release
  (`IMAGE-POLICY.md:38`, `:42-45`).
- *Flag.* Anything finer than those 21 regions (dermatomes, single-nerve territories) **needs a cited source**.

**13. "Find on the screen" as a numbered legend. Effort S for the list; L for marks on the image.**
- *What.* The structure list as a numbered legend under the scan, in the order a reader scans the image.
- *Fields.* `BlockDetail.findOnScreen[]` (`blockDetails.ts:9`), `BlockScan.structures[]` (`blockImages.ts:22`).
- *Applies to.* Up to 22 pages.
- *Flag.* Numbered marks **on** the image need coordinates that do not exist. Adding them is an edit to an Atlas
  image: each one must be recorded as a change and checked for registration (`IMAGE-POLICY.md:44-45`). List first.

### D. Crisis and step lists

**14. Step rail on crisis pages (`StepRail`). Effort M.**
- *What.* One continuous numbered rail down the left edge instead of five separate cards: the number in a circle, a
  tick and its clock time on the rail when done, and the dose step set apart with its numeral row. It reads as one
  sequence.
- *Fields.* `CrisisGuide.actions[]` and `.cautions[]` (`expo/content/crises.ts:1-11`); tick times already kept per
  step (`expo/app/(tabs)/or/crisis/[protocolId].tsx:196`); `FIRST_DOSE` names the dose step (`:238`); a `Rail`
  component exists (`expo/components/flow/Rail.tsx`).
- *Applies to.* 7 crisis pages.
- *Must keep.* Every pinned string, the "CRISIS REFERENCE · CALL FOR HELP" badge, the scope notice, no haptics, no
  looping motion, instant under Reduce Motion (contract 6). The 13 v1 screens stay as they are (D-12).
- *Evidence.* According to PubMed, a simulation study that redesigned a local anaesthetic toxicity aid ended with a
  single-stream flowchart, a large font with colour contrast, simplified instructions and no need for calculations
  (McIntosh, Donnelly, Marr, BMJ Simul Technol Enhanc Learn 2018;4:4-12,
  [doi:10.1136/bmjstel-2017-000221](https://doi.org/10.1136/bmjstel-2017-000221)).
- *Flag.* A **branching** flowchart needs branches the text does not hold as data, and AHA algorithm figures may not
  be reproduced (`IMAGE-POLICY.md:22-24`). Linear only.

**15. Phase timeline for long pathways. Effort S-M.**
- *What.* A vertical timeline with a marker per phase and the book tag as a small badge on each step.
- *Fields.* `cabgPhases` (16 phases, each step `[text, "M&M" | "Barash" | "both"]`, `expo/content/cabgSteps.ts:11-13`);
  the machine checkout items (`expo/content/machineCheckout.ts:23`).
- *Applies to.* 2 pages now (CABG steps, room preparation); the airway plan could follow.
- *Must keep.* Each step's book tag (it is the citation). Wording unchanged.

### E. Setups, tables and labs

**16. Case arc on setup pages. Effort M.**
- *What.* A five-stop strip under the title (Before · Room · Induction · Maintenance · After) that jumps to a section
  and shows where the reader is, plus a small original pictogram beside the Position chip.
- *Fields.* `SETUP_SECTIONS` (`expo/content/caseSetupIndex.ts:19-28`); `glancePosition()` and its core words supine,
  prone, lateral, lithotomy, sitting, jackknife, kneeling, beach-chair (`expo/content/setupGlance.ts:22-25`).
- *Applies to.* 457 setup pages for the strip; the pictogram only where a position chip shows today.
- *Must keep.* D-90: one position for the whole operation or none. Section text unchanged. Pictograms are decorative
  Original (Gas) art with a credits record.
- *Flag.* Duration and blood-loss chips or bars stay off: both rules missed the 95% gate (`setupGlance.ts:238-244`).

**17. Real tables for table-shaped content (`RefTable`). Effort M.**
- *What.* The same table component as proposal 4 for content that is a table in the source and a stack of paragraphs
  in the app.
- *Fields and pages.* `pediatricAirwayBands` (7 bands by 10 fields, `expo/content/pediatricAirway.ts:8-21`);
  `adultAirwayItems` and `laryngealMaskSizes` (`expo/content/adultAirway.ts:14-25`); `prophylaxisAgents`
  (`expo/content/antibioticProphylaxis.ts:166`); `anticoagulantTable` (hold, restart, lab, notes,
  `expo/content/anticoagulants.ts:13-29`); `VITAL_SIGNS` (6 age bands by HR, RR, SBP, DBP,
  `expo/content/appstore/pediatricVitals.v1.ts:6-13`). About 6 topic pages and 5 of the 7 cheat sheets.
- *Must keep.* Antibiotic and airway rows are doses or sizes: source line per table (D-86). At accessibility sizes a
  table becomes stacked cards; nothing scrolls sideways there. The v1 pediatric screen does not change.
- *Extra, effort S.* The six vital-sign rows as floating range bars (low to high per age band), so the fall in heart
  rate and rise in pressure with age is visible. Same numbers, no zones.

**18. Lab intervals as a compact list. Effort S.**
- *What.* Analyte, interval and unit in three aligned columns with "Mayo RFAMA example" as the foot.
- *Fields.* `LabGroup.range` (`expo/content/labs.ts:22-23`, `:61-62`, `:74-75`).
- *Applies to.* 3 of 6 lab groups; the other 3 say "use the reporting laboratory's interval" and stay text.
- *Must keep.* "Ranges are laboratory-specific examples, not treatment thresholds" (`expo/features/Labs.tsx:19-23`).
- *Flag.* A marker for a typed value against the interval, or coloured low / high zones, **needs a cited source and
  an owner decision**: the file's own rule is "No universal treatment or critical thresholds" (`labs.ts:13`).

## 6. Ideas that need a value Gas does not hold

Each is marked **needs a cited source**; none belongs in a build unit until a chapter or label is read and cited.

| Idea | What is missing |
|---|---|
| Peak-effect marker on the time bar | No monograph has a peak time (`appstore/types.ts:60-73`) |
| Context-sensitive half-time curves (K04, `FEATURE-MINING.md`) | A model and its parameters per drug |
| Computed dose for a typed weight on every drug page | A stated weight basis per drug. Only 2 pages have one, and the flag is off (`expo/features/doseFor.ts:1-17,39-46`; `expo/content/flags.ts:19`). App Store Guideline 1.4.2 also applies (`ops/REGULATORY.md:52`) |
| Dose shown as a mark on a scale up to a "toxic" line | A maximum for the many drugs with no `maxDose` |
| Anticoagulant timing drawn to scale | Rows are conditional sentences ("5 days, and INR normal …", `anticoagulants.ts:31-33`); each needs a re-read against ASRA 5th ed. before a number is pulled out |
| Lab low / high / critical zones | Thresholds; the content refuses them on purpose (`labs.ts:13`) |
| Dermatome or nerve-territory maps | A sourced map and original art |
| Branching crisis flowcharts | Branch conditions as data; AHA figures are barred |
| Duration and blood-loss chips on setups | The rules are below the 95% gate |
| Green / amber / red risk bands on scores | No source names a band safe or dangerous |
| TEG trace or capnography waveform diagrams (K17) | Cited definitions for each labelled part |

## 7. Order of work and checks

| Unit | Holds | Why this order |
|---|---|---|
| V1 primitives | `SourceTag` (5), `DoseTable` (1), `FactStrip` (3), `RefTable` (17) | Small, touch the most pages, and the later units reuse them |
| V2 drug time and compare | `TimeBar` (2) with its checked table of 67 rows, Compare page (4) | Needs the table from V1; the parse table is the slow part |
| V3 calculators | `ScoreScale` (6), `LimitBar` (7), `RangeBars` (8), fresh gas (9) | One result-visual slot in `ToolPanel`'s tray, then four fillings |
| V4 blocks | Image-first page (10), facts strip (11), legend (13) | Layout only, no new art |
| V5 crisis and pathways | `StepRail` (14), phase timeline (15), case arc (16) | Crisis last, when the rail pattern is proven elsewhere |
| V6 original art | `RegionMap` (12), position pictograms (16), lab list (18) | Waits on artwork and a clinician's look |

Checks for every unit:
- `expo/tests/drug-page.test.ts`, `content-hash.test.ts`, `appstore-parity.test.ts` and `image-licences.test.ts` pass
  unchanged.
- A new test per parsed table: every number a graphic draws equals the number in the string it came from, and a
  string outside the table draws nothing.
- Screenshots of each changed page on SE and a large phone, light, dark, OR-dim and increased contrast, at the
  default and largest text size. A graphic that pushes a dose off the first screen at the default size is a failure.
- Surface budgets are not raised (D-61): a strip or chart counts as chrome words only for its visible labels.

## 8. Outside references

- Apple, Human Interface Guidelines, "Charting data":
  https://developer.apple.com/design/human-interface-guidelines/charting-data . From a search summary: charts need
  accessibility labels for values and parts, and a headline does not stand in for them. The page text itself could
  not be fetched: **not verified in full**.
- Apple, "Audio graphs": https://developer.apple.com/documentation/accessibility/audio-graphs . Native audio graphs
  use `AXChartDescriptor`. React Native has no bridge to it that I verified, so Gas's graphics rely on rule 1 (the
  text is what is read).
- React Native accessibility: https://reactnative.dev/docs/accessibility . Whether `react-native-svg`'s `Svg` passes
  `accessible` and `accessibilityLabel` to the native view is **not verified**; wrap graphics in a `View` as
  `TodayCharts.tsx` does.
- McIntosh CA, Donnelly D, Marr R. BMJ Simul Technol Enhanc Learn 2018;4:4-12.
  https://doi.org/10.1136/bmjstel-2017-000221 (PubMed abstract read).
- LITFL, "Cognitive aids in healthcare": https://litfl.com/cognitive-aids-in-healthcare/ (search summary: keep only
  what the task needs; numbered linear sequences for emergencies). Not read in full.
- ISMP, guidelines for electronic communication of medication information:
  https://online.ecri.org/hubfs/ISMP/Resources/ISMP_Electronic_Guidelines.pdf , and the Australian national
  guidelines for on-screen display of medicines information:
  https://www.safetyandquality.gov.au/sites/default/files/migrated/National-guidelines-for-onscreen-display-of-clinical-medicines-information.pdf .
  From a search summary: no trailing zero, a leading zero below one, a space between number and unit. Gas's own
  rule already says this (`04-DESIGN-SYSTEM.md:576`). The PDFs were **not read in full**.
- Stanford Emergency Manual, implementation: https://emergencymanual.stanford.edu/implementation . Its distribution
  terms restrict adaptation (`ops/standards/CLINICAL-CONTENT.md:55-56`): link and summarise, do not copy its layouts.

## 9. Open questions

1. **A dose in the facts strip.** May the header repeat a page's first dose without a second source line, or does
   D-86 mean every sighting of a dose has its line? Default if unanswered: no dose in the strip.
2. **Who checks the 67 parsed onset and duration rows?** A test proves the numbers match the strings; it does not
   prove a bar is a fair picture of "15-80 min". Default: build, list it in `ops/TESTFLIGHT-REVIEW.md`.
3. **Who draws and who approves the body-region outline and the position pictograms?** The image policy needs a
   named person's review for anatomy. Default: V6 waits.
4. **Is "Compare drugs in a class" on the named list of new features?** Default: build `RefTable` for existing pages
   only (proposal 17) and hold the Compare page.
5. **Graphics at the largest text sizes.** Hide them (my default) or draw them larger?
6. **The dose-for-weight flag.** Stays off for 2.0? Nothing here turns it on.
7. **664 or 665 references.** The tests and the Library screen differ by one; which is right at HEAD?
8. **The "mcg/kg/" then "min" wrap** on the native Propofol page of 22 Dec: is it gone at HEAD on a phone?
9. **No native screenshot exists** of a block page, a setup page or a calculator showing a result. Take them before
   V3 and V4 are judged.
