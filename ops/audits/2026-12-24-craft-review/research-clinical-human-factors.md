# Clinical human factors for Gas: evidence turned into design rules

Written 24 Dec 2026 by a read-only research agent. No repository file was changed. Design guidance only: no dose,
maximum or clinical value is proposed here.

Journal evidence below was retrieved from PubMed; each paper carries its PMID and a DOI link. App claims carry a
`file:line` or a PNG path. Where a source could not be opened in this session it says "not verified".

## One-screen summary

1. Cognitive aids work: across simulation trials, missed critical steps fall from roughly 23-43% to 6-11%
   (Arriaga 2013; Greig 2023 review). The benefit depends on design, familiarity and a reader, and their effect on
   speed is inconsistent.
2. Two findings pull in different directions and Gas should honour both. A linear aid gives better team function than
   a branched one (Marshall 2016). A clustered, labelled, fixed-position layout lets a clinician find one fact in
   about half the time of a plain step list (Clebone 2019, 2020, 2024). Rule: keep the action sequence linear and add
   a fixed set of labelled sections around it.
3. Clinicians open the aid late (mean 258 s after the trigger, after acting in 95% of trials, Clebone 2020), so the
   crisis page must work when entered midway: first actions on the first screen, doses findable in one move.
4. Gas's crisis page today is a linear list of step cards with one jump button for three of seven protocols; step 1
   starts about half way down an iPhone SE screen in the 16 Dec review screenshot (stale, see §2).
5. Dose text: ISMP's 2024 and 2025 documents give exact display rules. Gas 2.0 content has no naked decimals, but
   rough searches find about 57 trailing zeros before a unit, 187 "U" for units, 146 ratio strengths, 457 four-digit
   numbers without commas and 612 "<" or ">" signs. The v1.0.0 content has run-together doses ("20mg"), which D-12
   keeps verbatim.
6. Number entry and computed doses have the strongest app-specific trial evidence: an app that shows the prepared
   dose cut medication errors by about two thirds in simulated paediatric resuscitation (Siebert 2019, 2021).
7. Dark screens read worse than light ones for small text and for glances in a dark room (Piepenbrock 2013, 2014;
   Dobres 2017). OR-dim should therefore be larger and heavier, not only dimmer.
8. Weak evidence: gloves on capacitive phones (nothing usable found), warm-tinted text, tall-man lettering
   (mixed), exact text sizes for phones under stress (converted from aviation print guidance), alarm colours (the IEC
   standard was not read).

## 1. What was read, and what was not

| Source | Read how | Status |
|---|---|---|
| PubMed abstracts for about 70 papers; full text of Marshall 2016, Schild 2019 and the 2024 Pedi Crisis app study | PubMed tools | verified |
| ISMP Guidelines for Safe Electronic Communication of Medication Information (2025, 5 pages) | PDF read in full | verified |
| ISMP List of Error-Prone Abbreviations, Symbols, and Dose Designations (2024, 8 pages) | PDF read in full | verified |
| WCAG 2.2 SC 2.5.8, 1.4.1, 1.4.3, 1.4.6, 2.3.3 | W3C pages | verified; SC 2.5.5 text not read |
| Stanford Emergency Manual downloads page (V4.4, 2021) | page text | verified; the manual's own "Emergency Manual Use" design overview not read |
| Anaesthetic Crisis Handbook site (v3.3, Feb 2023) | home page | verified; its "Design Choices" pages not read |
| Flight Safety Foundation "Making a List" (summarises Degani, Wiener, Burian, Norgren) | page | verified as a secondary source |
| Degani 1992, NASA CR-177605, typography of flight-deck documentation | NTRS record only; the PDF is a scan with no text layer | recommendations known only through secondary summaries |
| NASA (Burian) emergency and abnormal checklist design paper | two attempts timed out | not verified |
| UK CAA CAP 676 | CAA page says "Withdrawn Nov 2026", no file | not verified |
| Ariadne Labs OR Crisis Checklists page | HTTP 404 | not verified; the trials behind it (Ziewacz 2011, Arriaga 2013) were read |
| IEC 60601-1-8 alarm colours | paywalled; only the table title was found | not verified |
| FDA "Applying Human Factors and Usability Engineering to Medical Devices" | landing page only | title, docket and status verified; body not read |
| FDA Clinical Decision Support Software guidance (a January 2026 version is reported to supersede 2022) and FAQ | search summaries only | not verified in full text |
| Apple Human Interface Guidelines, accessibility page | page did not render | not verified this session |
| Gloves and capacitive touchscreens | PubMed search, 42 hits, none relevant in the first 25; one web search | nothing usable found |

## 2. Gas surfaces as they stand (read 24 Dec 2026, branch claude/ultracode-s6 at 9226b725)

- **Crisis protocol page**, `expo/app/(tabs)/or/crisis/[protocolId].tsx`. Order on the page: rose badge "CRISIS
  REFERENCE · CALL FOR HELP" (line 395); a jump button to the first dose step (396-406), which exists for three
  protocols only (`expo/utils/crisisSteps.ts:187-191`); the scope sentence as an amber notice (407-409); the local
  contact line if set (410-412); heading "Actions" (414); one card per step with a rose crisis shield, a 17 pt
  semibold title, a 17 pt detail sentence and a tick "Action acknowledged (clinical reassessment still required)"
  (125-155, 415-441; `expo/constants/theme.ts:37`); the cautions after the last step (442-446); a card with
  start, end and reset controls (447-570); Sources (658). The elapsed clock is pinned in a footer only once an event
  exists (571-645), with "Wall clock, not a dosing alarm" (633) and Copy summary (637).
- **Crisis content**, `expo/content/crises.ts`: seven protocols with 3 to 5 steps each (mh 5, last 5, anaphylaxis 4,
  hemorrhage 4, arrest 4, failed-airway 3, hypoxia 3). Each step is a title plus a detail of about 7 to 40 words,
  often several actions joined by semicolons (for example lines 20-23).
- **First screen on an iPhone SE**: in `ops/review-pack/screens/or-crisis-malignant-hyperthermia__se__light.png`
  (dated 16 Dec, older than the current step styling, so stale) step 1's title sits about 380 px down a 667 px
  screen and step 2 is cut by the tab bar. Not re-measured on the current build.
- **Crisis list**, `expo/app/(tabs)/or/crisis/index.tsx`: a caution notice above the rows (47-50), then 13 rows in
  one group and the v1.0.0 set in a second group (51-64).
- **Dose lines**, `expo/features/DoseLine.tsx`: the first dose range is 22 pt bold tabular, later ranges 17 pt
  semibold, ranges never break and stay with their unit (lines 16-24); units are drawn in the muted colour at
  regular weight (76-80). A weight field with per-kg products exists behind a flag that is off by default
  (`expo/features/DoseForWeight.tsx:10-19`).
- **Calculators**: `numberInput` refuses commas, accepts ".05" and "70.", and enforces a minimum and maximum
  (`expo/utils/calculations.ts:4-26`); results are 28 pt bold tabular (`expo/components/ui/Result.tsx:20-33`);
  display rounding is an open owner question (`expo/content/toolLive.ts:205-206`).
- **Checklists and the case page**: a section shows "Next: <item>" in 13 pt muted text when closed
  (`expo/components/flow/ChecklistSection.tsx:128-135`); the lap chole fixture has 24 items
  (`ops/review-pack/screens/case-id__se__light.png`). Tick rows are 56 pt tall, 64 pt in glove mode
  (`expo/components/ui/styles.ts:30-36`, `expo/components/ui/Check.tsx:60`, `expo/constants/theme.ts:103-104`).
- **Timers**: the crisis elapsed clock is the only one found.
- **OR-dim**, `expo/constants/theme.ts:277-309`: warm text #CDBFA8 on #0E1012. Computed here: text 10.5:1 on
  surface, muted 6.0:1 on surface and 5.55:1 on raised, accent 8.1:1, rose 7.6:1. The file itself says the warm text
  is untested in a real OR (line 281).
- **Content patterns ISMP flags** (rough regular expressions over `expo/content`, v1.0.0 folder excluded unless
  said; some hits are false positives and some quote a textbook): naked decimal 0; trailing zero before a unit about
  57 hits in 8 files (39 in `caseSetupBodies.ts`; for example `drugChecks.ts:532`, `regional.ts:687`); "U" after a
  number 187 hits in 5 files (for example `caseSetupIndex.ts:1607`); "IU" 14; "µg" 5; "cc" 11; ratio strengths
  146 hits in 7 files (for example `drugChecks.ts:715`); four or more digits before a unit with no comma 457 hits
  in 11 files (for example `anticoagulants.ts:161`), with commas 13; "<" or ">" before a digit 612 hits in 90 files;
  "TXA" 11 hits in 7 files (for example `crises.ts:150`). Number and unit run together only in the v1.0.0 content
  (`expo/content/appstore/crisisProtocols.v1.ts:14, 16, 52`). No tall-man handling exists anywhere.

## 3. The rules

Confidence: **high** = several trials or a formal safety standard built on error reports; **medium** = one or two
simulation studies, or strong laboratory work applied by inference; **low** = convention, expert opinion or
conversion from another field.

### A. Crisis protocol page and list

**R1. Build the page for sampling as well as for reading in order.** Keep the steps, and add a fixed row of labelled
sections in the same place on every protocol (for example Do now, Doses, Also consider, After), each a jump to an
always-open block.
- Why: clustered, colour-keyed, consistently placed content was found faster than a step list: median 6.3 s and
  4.7 s against 12.7 s (Clebone 2019, PMID 30805904, [doi](https://doi.org/10.1007/s12630-019-01325-8)); usability
  89 and 81 against 25 of 100 (Clebone 2020, PMID 31709509, [doi](https://doi.org/10.1111/aas.13503)); in an app,
  6 s against 10.5 s for a list (2024, PMID 39508414, [doi](https://doi.org/10.1111/pan.15037), 8 participants).
- Gas: `[protocolId].tsx:396-441`; today only `DoseJump` supports lookup, for 3 of 7 protocols.
- Keeps: nothing folds, so every dose stays in view (D-86 concerns drug pages, and this respects its spirit).
- Confidence: medium. One research group, low-fidelity simulations, small samples.

**R2. Keep the action sequence linear. No tappable decision trees.** Write a decision as a conditional step.
- Why: 24 teams, three anaphylaxis scenarios; a linear aid scored higher for team function than a branched aid
  (p = 0.03) or none, and is easier for a reader to call out (Marshall 2016, PMID 26792648,
  [doi](https://doi.org/10.1111/anae.13332)). A linear handbook halved errors in emergency department simulations
  (Hall 2020, PMID 31915029, [doi](https://doi.org/10.1186/s12960-019-0441-x)).
- Gas: `expo/content/crises.ts` is already linear. Hold this for failed airway and arrest in V2.
- Confidence: medium.

**R3. The first screen shows the first actions, at every text size.** Budget: step 1's title begins in the top 45% of
an iPhone SE screen at the default size, and nothing asks a question before content.
- Why: the aid was opened a mean of 258 s after the trigger and after at least one key action in 95% of trials
  (Clebone 2020, PMID 32271972, [doi](https://doi.org/10.1111/pan.13868)). In real crises it was used in 54% of
  cases and non-use went with omissions and delays (Goldhaber-Fiebert 2020, PMID 33197160,
  [doi](https://doi.org/10.1213/ANE.0000000000005012)).
- Gas: badge, jump button, notice, contact and heading stand above step 1 (`[protocolId].tsx:395-414`). Keep every
  pinned string; change position and size only (badge into the title row, scope as a compact line).
- Confidence: medium for the evidence, high that the budget is measurable in the web gate.

**R4. One action per line, verb first, in fragments.** Draw each sentence or semicolon clause of a step's detail on
its own line with a hanging indent.
- Why: checklist guidance from aviation asks for short, unambiguous items, common words and stated values (Degani
  and Wiener 1993, [doi](https://doi.org/10.1177/001872089303500209); summary at
  https://flightsafety.org/asw-article/making-a-list/). Marshall's review found design was rarely considered and
  that some aids slowed diagnosis (PMID 24029855, [doi](https://doi.org/10.1213/ANE.0b013e31829c397b)).
- Gas: `Highlighted text={a.detail}` at `[protocolId].tsx:424`; split for display only, words unchanged.
- Confidence: medium.

**R5. Put each caution beside the step it qualifies, in affirmative words where the source allows.**
- Why: ISMP asks that warnings be prominent and affirmative, since a reader who misses "Not" reads the opposite
  (guidelines 25 and 28, https://online.ecri.org/hubfs/ISMP/Resources/ISMP_Electronic_Guidelines.pdf). Aviation
  guidance places critical items early.
- Gas: cautions are drawn after the last step (`[protocolId].tsx:442-446`). Needs a step id on each caution in
  `crises.ts`. Rewording a caution is a content change with a source; moving it is not.
- Confidence: medium.

**R6. Add a Reader view.** One step at a time, title at least 28 pt and detail at least 22 pt, Back and Next in the
bottom third, "step 2 of 5", the elapsed clock, screen kept awake. No haptics, no movement.
- Why: with a designated reader every critical action was completed in a pilot (Burden 2012, PMID 22113440,
  [doi](https://doi.org/10.1097/SIH.0b013e31822c0f20)); reviews name the reader role as the condition under which
  aids help most (Abir 2020, PMID 31425259, [doi](https://doi.org/10.1213/ANE.0000000000004354);
  Goldhaber-Fiebert 2013, PMID 24108251, [doi](https://doi.org/10.1213/ANE.0b013e318298867a)).
- Gas: a second presentation of the same `guide.actions`; a new feature, so it needs a place on the owner's short
  list, and keep-awake needs a native module.
- Confidence: medium.

**R7. A tick is a place marker, never a gate.** Ticks work in any order, never block, and the first unticked step is
marked "Next". A ticked step keeps full-contrast text and shows its time.
- Why: in a digital aid, task status must be accurate for the aid to help (Mastrianni 2023, PMID 37694216,
  [doi](https://doi.org/10.1145/3582431)); electronic checklists can show progress where paper cannot (Flight
  Safety Foundation, above). An aid can also pull attention toward lower-priority items late in an event
  (Grundgeiger 2023, PMID 34957862, [doi](https://doi.org/10.1177/00187208211060586)).
- Gas: `[protocolId].tsx:255-288, 310-314, 427-434`. Add the Next marker; keep the pinned tick wording.
- Confidence: medium.

**R8. Show elapsed time large and always, with the start time beside it.**
- Why: in 36 simulated resuscitations, 108 clinicians judged intervals shorter than they were, whatever their role
  or stress (Trevisanuto 2016, PMID 27499215, [doi](https://doi.org/10.1016/j.jpeds.2016.07.003)). A user-centred
  anaesthesia aid placed elapsed time at the top left of every checklist (Schild 2019, PMID 31033445,
  [doi](https://doi.org/10.2196/13226)).
- Gas: footer at `[protocolId].tsx:571-645`; the digits are 22 pt and the start time sits in a card at the bottom of
  the page (451). Raise the digits to 28 pt, add "Started 8:15" to the bar, write the offset of each tick into the
  copied summary.
- Confidence: medium.

**R9. Timers count up and describe themselves. No repeating prompts without a decision.**
- Why: FDA's FAQ is reported to say that software meant to support time-critical decision making does not meet the
  non-device definition (https://www.fda.gov/medical-devices/software-medical-device-samd/clinical-decision-support-software-frequently-asked-questions-faqs,
  not verified in full text). A cue that fires at the wrong moment is itself an interruption.
- Gas: keep "Wall clock, not a dosing alarm" (`[protocolId].tsx:633`) and the rule of no haptics on crisis pages
  (`ops/design/MOTION-HAPTICS.md` §3). Any interval reminder goes to `ops/OWNER-REVIEW.md` first.
- Confidence: low (regulatory reading, not an experiment).

**R10. A fixed list order, the clinician's own trigger words, and synonyms in search.** Never reorder by recency.
- Why: stated user requirements for an anaesthesia crisis aid were short navigation paths, offline use, error
  tolerance, a quick route to resuscitation and a home button (Schild 2019, above). The Stanford manual found its
  tabbed print form "far more usable for finding events quickly" (https://emergencymanual.stanford.edu/downloads
  and its order page).
- Gas: `or/crisis/index.tsx:47-64`; move the caution notice below the rows or shrink it to one line so more rows fit
  the first screen (the string stays).
- Confidence: low to medium.

**R11. Red for the page's identity and the gravest cautions, not for every step. Number the steps in neutral ink.**
- Why: WCAG 1.4.1 forbids colour as the only signal (https://www.w3.org/TR/WCAG22/). Medical alarm convention
  reserves red for the highest priority (IEC 60601-1-8, table 2; not verified against the standard).
- Gas: every step carries a rose shield (`[protocolId].tsx:137-139`). A large step numeral gives the reader a spoken
  handle ("step three"). D-60 is unchanged.
- Confidence: low.

**R12. Familiarity before need: a Practice mode with the identical layout.**
- Why: giving access alone did not improve performance where staff were unfamiliar (Dryver 2021, PMID 34515607,
  [doi](https://doi.org/10.1080/02813432.2021.1973250)); about a third of trainees did not use an available aid
  (Watkins 2016, PMID 26067401, [doi](https://doi.org/10.1007/s10877-015-9714-7)); the aid should be in the format
  used in training (St Pierre 2017, PMID 28558697, [doi](https://doi.org/10.1186/s12871-017-0365-8)); the four
  elements are create, familiarize, use, integrate (Goldhaber-Fiebert 2013, above).
- Gas: the same page under a "Practice" banner whose ticks start no event; offered from Library and the weekly
  review. A new feature for the short list.
- Confidence: high for the principle, medium for the feature.

**R13. Local facts on the page.** The local contact becomes a large tap-to-call row, with optional local notes per
protocol (where the cart is).
- Why: the Pedi Crisis app puts institution phone numbers in the aid (Clebone 2019, PMID 31743185,
  [doi](https://doi.org/10.1213/ANE.0000000000003935)); Stanford encourages local customisation.
- Gas: `[protocolId].tsx:410-412` is plain bold text today. Notes are free text, so the no-identifier rule (D-07)
  must be stated at the field.
- Confidence: medium.

### B. Dose lines on drug pages

**R14. An ISMP format check on all Gas 2.0 content, run with `npm run check`.** Leading zero; no trailing zero on a
whole-number dose; a space between number and unit; commas from 1,000 (US); "mcg", "units", "mL"; no "cc", "IU" or
bare "U"; strength as amount per volume instead of a ratio for a single drug; words for "<" and ">" in dose text.
- Why: each item is a row in ISMP's 2024 list, built from reported errors, for example "1.0 mg" read as 10 mg and
  "4U" read as 40 (https://online.ecri.org/hubfs/ISMP/Resources/ISMP_ErrorProneAbbreviation_List.pdf).
- Gas: counts in §2. Fix through Corrections rows (format only, ISMP as the source). Lab reference ranges may need an
  exception for precision; that exception is from memory and not verified. Reformatting v1.0.0 strings
  (`crisisProtocols.v1.ts:14, 16, 52`) **needs owner decision: D-12**.
- Confidence: high.

**R15. A dose never breaks from its unit, and a drug name is never split from its dose by a wrap.**
- Why: ISMP guidelines 4, 19 and 20.
- Gas: already built (`DoseLine.tsx:22-24`). Add one assertion to the largest-text gate: no line that starts with a
  unit. The 16 Dec screenshot `ops/review-pack/screens/library-drug-1__se__light.png` shows the route "IV" alone on
  a second line, which is acceptable; a unit alone would not be.
- Confidence: high.

**R16. Draw the unit as clearly as the number.** Units in the full text colour, never smaller than 16 pt.
- Why: the gravest unit confusions are 1,000-fold (µg read as mg, ISMP list). No study of muted units was found;
  this is inference.
- Gas: units use `t.muted` at weight 400 (`DoseLine.tsx:76-80`) beside a 22 pt bold number.
- Confidence: low to medium.

**R17. A weight-based dose shows the per-kg dose, the weight used and the total on one line.**
- Why: ISMP guideline 21. An app that showed the prepared dose cut medication errors by 68% and time to delivery by
  40% against a paper table (Siebert 2019, PMID 30797722, [doi](https://doi.org/10.1016/S2352-4642(19)30003-3)) and
  by 66.5 percentage points before hospital (Siebert 2021, PMID 34459905,
  [doi](https://doi.org/10.1001/jamanetworkopen.2021.23007)); perceived stress was lower too (Lacour 2021,
  PMID 34617916, [doi](https://doi.org/10.2196/31748)).
- Gas: the product-line pattern exists (`DoseLine.tsx:10-13`, `DoseForWeight.tsx`) behind a flag that is off. The
  dantrolene helper shows the total and vials (`[protocolId].tsx:379-388`) without echoing the weight or the
  multiplication. Turning the flag on is a feature decision for the owner.
- Confidence: high for the evidence; those trials tested a full preparation app, so the transfer is partial.

**R18. Spell drug names in full in every label and chip.**
- Why: ISMP lists TXA mistaken for TPA, "Neo" for neostigmine, "Levo" for norepinephrine, and guideline 8 bans
  shortened names.
- Gas: "TXA" appears in 7 content files. First mention reads "tranexamic acid (TXA)".
- Confidence: high.

**R19. Tall-man letters in Library rows, search results and drug titles, only for names on the FDA and ISMP list.**
- Why: ISMP guideline 5. Evidence is mixed: fewer confusions in the laboratory (Filik 2010, PMID 20635826,
  [doi](https://doi.org/10.2165/11532360-000000000-00000)); no change in 42 children's hospitals (Zhong 2016,
  PMID 26534995, [doi](https://doi.org/10.1136/bmjqs-2015-004562)); "marginally effective" (Bryan 2021,
  PMID 33197079, [doi](https://doi.org/10.1111/bcp.14644)); size may matter as much as case (Darker 2011,
  PMID 21181586, [doi](https://doi.org/10.1080/00140139.2010.535022)).
- Gas: none today. A display map keyed by drug id; the letters come from the list itself, not from memory.
- Confidence: low to medium. Cheap, conventional, small expected effect.

### C. Calculators and their results

**R20. Number entry that catches the out-by-ten slip.** Unit fixed in the field, kilograms only, hard limits, plus an
inline question when a value is legal but unlikely.
- Why: better number-entry design can halve out-by-ten errors (Thimbleby and Cairns 2010, PMID 20375037,
  [doi](https://doi.org/10.1098/rsif.2010.0112); Thimbleby 2015, PMID 26354830,
  [doi](https://doi.org/10.1098/rsif.2015.0685)). ISMP guidelines 35 and 36: metric only, and a check when weight is
  unlikely.
- Gas: `calculations.ts:4-26` has format and range checks. Add the echo ("Weight used: 70 kg") and the soft band. The
  band's thresholds are clinical numbers and need a cited source.
- Confidence: medium to high.

**R21. A result is a sentence: what it is, the number, the unit, the inputs used and the rounding.** Never a bare
number, never more digits than the tool's source supports.
- Why: ISMP guideline 21 expects the system to round and standardise. No trial on precision display was found.
- Gas: `Result.tsx:7-36`; rounding is undecided (`toolLive.ts:205-206`), so long values lose the hero size. Decide
  rounding per tool with its source, show the rounded hero and the full value on a detail row. Owner question.
- Confidence: medium.

**R22. A result belongs to its inputs.** Change an input and the result clears; return after a long gap and it is
marked as earlier.
- Why: design principle; resumption research shows people resume fast and wrong when the screen invites it (Brumby
  2013, PMID 23795978, [doi](https://doi.org/10.1037/a0032696)).
- Gas: the dantrolene helper already clears (`[protocolId].tsx:326-349`) and old crisis events are held back
  (208-222). Make both a rule for every tool in `features/ToolPanel.tsx`.
- Confidence: low to medium.

### D. In-room case view and checklists

**R23. Match the checklist type to the moment.** Routine work is do-then-confirm at a few pause points with the
must-not-miss items first; rare events are read-and-do.
- Why: the WHO checklist was built for simplicity and brevity and improves what it was designed for (Sotto 2021,
  PMID 34592406, [doi](https://doi.org/10.1016/j.jamcollsurg.2021.08.692)); each setting needs its own design
  (Burian 2018, PMID 28763359, [doi](https://doi.org/10.1213/ANE.0000000000002286)); clinicians with 2 to 10 years
  of experience were least interested in routine checklists (29%) and feared distraction (Krombach 2015,
  PMID 26568921, [doi](https://doi.org/10.5812/aamp.26300v2)).
- Gas: 24 items on the fixture case. In In room, lead each section with a short "must not miss" group and let the
  resident mark items as habit. An item count per pause point is often quoted but was not verified here.
- Confidence: medium.

**R24. Interruption recovery is a visible cue.** On return, the same stage and scroll position, a "Resume at" line
at 16 pt or more, and the time on the last ticked item. Never a modal.
- Why: administrations with at least one clinical error rose from 25.3% with no interruption to 38.9% with three
  (Westbrook 2010, PMID 20421552, [doi](https://doi.org/10.1001/archinternmed.2010.65)); longer interruptions and a
  change of place lengthen resumption (Grundgeiger 2010, PMID 21198250, [doi](https://doi.org/10.1037/a0021912);
  Monk 2008, PMID 19102614, [doi](https://doi.org/10.1037/a0014402)); cues in the interface may explain why a
  prescribing system tolerated interruptions (Magrabi 2010, PMID 20819867,
  [doi](https://doi.org/10.1136/jamia.2009.001719)); interruptions at a natural boundary cost little (Powers 2023,
  PMID 33861143, [doi](https://doi.org/10.1177/00187208211009010)).
- Gas: "Next:" is 13 pt muted and only on a closed section (`ChecklistSection.tsx:128-135`). Promote it to a pinned
  line on In room.
- Confidence: medium to high for the evidence, medium for the design.

**R25. Primary actions in the bottom third, at 60 pt or more on crisis and in-room screens whatever the glove
setting.**
- Why: one-thumb targets of 9.2 mm (single) and 9.6 mm (serial) were needed for accurate use (Parhi 2006,
  [doi](https://doi.org/10.1145/1152215.1152260)); at 163 points per inch that is about 59 to 62 pt, against the
  44 pt default (about 6.9 mm). Thumb reach is limited by hand and grip (Bergstrom-Lehtovirta 2014,
  [doi](https://doi.org/10.1145/2556288.2557354)). WCAG 2.5.8 sets only a 24 px floor
  (https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- Gas: 64 pt exists only in glove mode (`theme.ts:103-104`, `Button.tsx:166-167`). Taller rows mean more scrolling:
  measure against the surface budget and, if it goes over, **needs owner decision: D-61**.
- Confidence: medium. The target study is from 2006 hardware.

**R26. Assume gloves cost precision. No precise gesture is the only way to do anything.** No swipe-only, long-press
only or drag-only control on crisis or in-room screens; spacing of 12 pt or more between targets.
- Why: no primary study of medical gloves on capacitive phones was found. Glove work in the dexterity literature
  shows worse performance gloved than bare, from a search summary only.
- Gas: glove mode already swaps sliders for steppers. Extend the rule to any new gesture work in V2.
- Confidence: low.

### E. Dark and dim modes, text size

**R27. In dark and OR-dim, go larger and heavier, not fainter.** No text under 15 pt on crisis or in-room screens,
semibold numerals, at least 7:1 for anything clinical.
- Why: dark-on-light reads better at every age (Piepenbrock 2013, PMID 23654206,
  [doi](https://doi.org/10.1080/00140139.2013.790485)); the gap widens as characters shrink (Piepenbrock 2014,
  PMID 25141597, [doi](https://doi.org/10.1177/0018720813515509)); for glance reading, light-on-dark in a dark room
  was the worst condition (Dobres 2017, PMID 28166901, [doi](https://doi.org/10.1016/j.apergo.2016.11.001)).
- Gas: OR-dim muted text is 5.55:1 on raised surfaces and "Next:" lines are 13 pt muted. Whether a bright page
  harms a darkened room more than it helps reading is not answered by these studies.
- Confidence: medium for legibility, low for the OR.

**R28. Size crisis text for arm's length.** Step titles 22 pt or more, details 17 pt or more, Reader view larger.
Sans-serif, sentence case, capitals only for short labels.
- Why: aviation guidance gives 0.14 to 0.20 inch type for checklists and no less than 0.10 inch for critical
  documents, sans-serif, lower case for running text (Degani 1992, NASA CR-177605,
  https://ntrs.nasa.gov/citations/19930010781, through the Flight Safety Foundation summary; a 2024 conference
  paper is reported to call parts of it obsolete). 0.14 inch is about 23 pt on an iPhone. Stress narrows attention
  and working memory (LeBlanc 2009, PMID 19907380, [doi](https://doi.org/10.1097/ACM.0b013e3181b37b8f)).
- Gas: step title 17 pt semibold (`theme.ts:37`), detail 17 pt (`[protocolId].tsx:424`).
- Confidence: low to medium. A conversion from print in a cockpit.

### F. Process

**R29. Test finding time before release, and gate it.** Five to eight residents, four tasks per protocol as in the
Clebone studies (a dose, the next treatment, causes, a differential), median time and a System Usability Scale
score. Benchmarks: 4.7 to 6.3 s for designed aids, 10.5 to 12.7 s for lists; SUS 77 for a prototype (Schild 2019).
- Why: reviews ask for simulation-based usability testing before use (Marshall 2013; Greig 2023, PMID 36517981,
  [doi](https://doi.org/10.1111/anae.15939)). FDA's human factors guidance exists for devices
  (https://www.fda.gov/regulatory-information/search-fda-guidance-documents/applying-human-factors-and-usability-engineering-medical-devices,
  body not read).
- Gas: an automated proxy in the web gate: taps and scroll distance to each first dose at SE default and at the
  largest text size, before and after.
- Confidence: high.

**R30. Record the evidence beside the rule.** Each rule adopted becomes a line in `ops/design/` with its source, so
a later session does not undo it for looks.
- Confidence: process only.

## 4. Where the evidence is weak

- Almost all outcome data are from simulation. Real-use data are surveys and interviews (Goldhaber-Fiebert 2020,
  2023, PMID 37003046, [doi](https://doi.org/10.1016/j.jclinane.2023.111111)).
- Aids do not reliably make teams faster (Greig 2023), and three early simulations found slower or wrong diagnosis
  with an aid (Marshall 2013).
- Phone against paper: trainees preferred paper, 58% to 35% (Watkins 2016). A hand-held digital aid did raise
  adherence, 82% against 59% (Lelaidier 2017, PMID 29028930, [doi](https://doi.org/10.1093/bja/aex256)).
- The layout studies behind R1 measure finding one fact at a desk, not managing a crisis.
- Gloves, warm text, exact point sizes, alarm colours and tall-man lettering: see the summary.
- Nothing here measures harm from haptics or animation in a crisis; Gas's existing rules there are prudent, not
  proven.

## 5. Proposed gates (numbers to record before and after)

| Gate | Measure | Target |
|---|---|---|
| Crisis fold | y of step 1's title over viewport height, iPhone SE, default text | 0.45 or less |
| Find a dose | taps plus scroll distance to each first dose | fewer than today, per protocol |
| ISMP format | hits of the format test over Gas 2.0 content | 0, with a short allow-list |
| Targets | smallest target on crisis and in-room screens | 60 pt or more |
| Dim contrast | lowest ratio for clinical text in OR-dim | 7:1 or more |
| Finding time | median seconds, 5 to 8 residents | 6 s or less for a dose |

## 6. Licence note

The Stanford Emergency Manual is CC BY-NC-ND 4.0 (https://emergencymanual.stanford.edu/downloads). Gas may learn
from its design and cite it, and must not copy or adapt its text or pages. ISMP's documents allow internal
non-commercial reproduction by provider organisations only; cite them, do not reproduce their tables in the app.
