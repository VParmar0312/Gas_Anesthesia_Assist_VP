# Verification: audit of "library-reference"

Adversarial check, 24 Dec 2026, of
`/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-a44491aa4f5a0531b.md`
against HEAD `9226b725` (branch `claude/ultracode-s6`).

Where this file is: plan mode allowed one writable file, so the table is here and not at
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/verify-library-reference.md`. Nothing in the repository
was changed; no build, export, simulator or ACGME call ran.

Prefixes: `EXPO` = `/Users/viren/Developer/Gas-TestFlight/expo`, `OPS` = `/Users/viren/Developer/Gas-TestFlight/ops`,
`WEB` = `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web`,
`S5` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s5/native/end`,
`S4` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s4/shots/u4-4`,
`S6` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s6`,
`S10` = `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s10/shots`.

## 1. One-screen summary

- **The audit's facts hold.** Every file:line I opened says what the audit says it says. 24 findings: 13
  confirmed-new, 2 confirmed-has-row, 6 partly, 3 conflicts, 0 refuted outright. Three side claims are wrong (below).
- **Three proposals break a recorded decision or an enforced number as written (05, 07, 10), and a fourth (04) rests
  on an open owner question:**
  - 05 (setup page): `/library/setup-lap-chole` is an ENFORCED surface budget of 6 controls
    (`EXPO/tests/surface-budget.test.ts:86-88`), already 6 of 6 (S-154). The proposed first screen needs 8 or more.
  - 07 (native large title): D-103 says "Large titles stay cut (Y-11d)" (`OPS/DECISIONS.md:116`).
  - 10 (weight in the dose table): the weight map holds 2 pages and names propofol as left out
    (`EXPO/features/doseFor.ts:8-36`); the audit's example is propofol. "Fills from the open case" contradicts
    "never read from a case, never filled unasked" (`EXPO/features/DoseForWeight.tsx:11-13`). D-109 keeps it off.
  - 04 (subtitle cap x1.5): text caps at accessibility sizes are the open owner question GAS2-U16-1
    (`OPS/OWNER-REVIEW.md:562`), built as "no cap".
- **A lead decision the audit did not see:** Library rows show the catalog summary whole, pinned by
  `EXPO/tests/library-search.test.ts:310` ("five passes at a shortened summary each dropped a condition or a
  caution"). The audit's list rows (01), top-hit card (06) and two-line summary cap (05) all shorten or replace it.
- **Most proposals touch source-pinned tests.** Tests read the source text, so moving a tile, a band or a label fails
  them. Each needs the table procedure of `OPS/prompts/ULTRACODE-PROGRAM.md` §4.4, not a deleted assertion (rule 11).
- **The block-page hero was designed from the best page.** 7 of 20 image sets have no scan, 5 blocks have a plain
  frame, 8 blocks have no images (H-03b). "Hold to hide labels" works on 5 blocks.
- **Wrong side claims:** "664 native, 665 web disagree" is two dates, not two platforms (`S5/se_dark_default_library.png`
  22 Dec shows 664; `S10/c-library_q_____.png` native and `WEB/library__se__light.png` both show 665).
  `S6/shots/native/note-typed.png` is the Start a case sheet, not the Library note editor.
  "No screenshot of search results with text typed exists" is true of the folders given, but `S4/fix6-after/` holds them.

## 2. Screenshots viewed first-hand (20)

Native: `S5/pro_light_default_library.png`, `S5/se_dark_default_library.png`, `S5/se_light_largest_library.png`,
`S5/pro_light_largest_library.png`, `S5/se_light_largest_library-drug-1.png`, `S5/pro_dark_default_library-drug-1.png`,
`S10/b-library-drug-28.png`, `S10/c-library_q_____.png`, `S10/b-library-rx-esmolol.png`,
`S6/shots/native/s7/drug-17-after.png`, `S6/shots/native/note-typed.png`.
Web: `WEB/library-drug-1__promax__dark.png`, `WEB/library-drug-1__se__light.png`,
`WEB/library-setup-lap-chole__se__light.png`, `WEB/library-setup-lap-chole__promax__dark.png`,
`WEB/library-block-interscalene__se__dark.png`, `WEB/library-block-interscalene__promax__light.png`,
`WEB/appstore-references__promax__light.png`, `WEB/appstore-references__se__dark.png`, `WEB/library__se__light.png`,
`WEB/or-tools__se__light.png`, `S6/rev/s7-241-pd3YvZ/held-library_drug-1-se.png`.
Older, not in the audit: `S4/fix6-scrolled/library-query-case__se__light.png` (search typed, 21 Dec),
`S4/fix5-after/library-query-no-results__se__light.png`,
`/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/s5/end2-041809f3/w-contrast-std/standard-light-_library_block_peng.png`.

Not seen by anyone: Labs, Anticoagulation, a facet list, the image viewer, the note editor, any Library screen in glove
mode or OR-dim. Those stay "from code".

## 3. Verdict per finding

Status words are the ledger's. "Pinned" means a test reads that source text.

| ID | True at HEAD? | Ledger row | Decision, rule or pinned test the proposal touches | Verdict |
|---|---|---|---|---|
| 01 pushed list screens | Yes. Tiles and Pharmacology call `setKind` (`EXPO/features/Discovery.tsx:500,508,516,631`); chip wall at `:583-594` | None. S-088 (done) built the in-place facet | Pinned: `tests/library-search.test.ts:61,155-157,396,421`. Row content "name plus first dose" or "position and duration" drops the whole summary pinned at `:310`. Plan's `?kind=procedure` link (`Discovery.tsx:292`) must still land | confirmed-new |
| 02 atlas hero | Yes for interscalene (`WEB/library-block-interscalene__se__dark.png`: first image at about 387 px, and it is the area photo). Area-first is S-008's choice (`EXPO/features/BlockImages.tsx:411-412`); `OPS/v3/fable/04-DESIGN-SYSTEM.md` §6.6 asks for the scan first | None for the hero. H-03b and H-37 (todo, moved to 3.0-1) | D-40 and D-10 for one credit line (audit flagged). Coverage: 7 of 20 sets have no scan, 5 blocks have a plain frame, 8 blocks have no images. Area photos are 3:4 portrait (`EXPO/features/blockImageFiles.ts:123-124`), so a 4:3 black hero letterboxes them | partly |
| 03 `DoseTable` | Mostly. Band exists (`EXPO/features/DrugDetail.tsx:263-266`); two blocks, each with its own source line, no heading. "Loudest element is a label" is true at AX5, not at default size (`S5/pro_dark_default_library-drug-1.png`: the 22 pt numeral outweighs the 17 pt band title) | S-153 (in progress): items 5, 9, 11 | Pinned band: `tests/drug-page.test.ts:102-103`, `tests/drugs-s10.test.ts:181`, `tests/colour-meaning.test.ts:131`, `tests/note-icon.test.ts:60`. D-12: a v1 line ("1.5–2.5 mg/kg IV (induction)") cannot be re-ordered into use-left, amount-right; today `DoseRows` keeps word order (`DrugDetail.tsx:215-221`). Moving the "Induction only" caveat is free (`:241-246`, no test) | partly |
| 04 SE AX5 shows no dose | Yes (`S5/se_light_largest_library-drug-1.png`) | S-153 item 10 (in progress, "not taken") | Cap x1.5 on the subtitle: GAS2-U16-1 (open; built default is no cap at accessibility sizes; S-110's critic failed capped titles on rule 10). Removing the band alone may meet the close test | confirmed-has-row |
| 05 setup page | Yes (`WEB/library-setup-lap-chole__se__light.png`) | S-154 (todo), S-146 items 2 and 3 (todo) | D-61, D-77, rule 8: ENFORCED 6 controls and 60 words (`tests/surface-budget.test.ts:86-88`), today Back, note, star, Crisis, Add to case, Apfel = 6. Tool chips plus Quick and In-depth plus one tick box is 8 or more. Two-line summary cap repeats what `library-search.test.ts:310` records as failed five times. "Make it mine" pinned in 3 tests and named by packet 029 §1 (S-046a). Legend pinned at `tests/checklists-you-own-quality.test.ts:161` and meets M-10 under D-60 FR4 | conflicts |
| 06 answer in search | Yes. Blocks print "TOPIC" (`Discovery.tsx:177,184`; `EXPO/services/librarySearch.ts:3-4`) | None | Pinned: `library-search.test.ts:357` (`entry.kind.toUpperCase()`). A focal dose shown alone is what S-152 (blocked, attending) asks about. Many pages have no chip (`EXPO/features/drugPage.ts:207`; sugammadex opens on a pointer). 04 §5.12: a crisis name is always first. Scope chips under the field put back what S-088 removed (first result at 208 px today) | partly |
| 07 native title and search bar | Problem yes: bar ends at 114 pt with one gear (`S5/pro_light_default_library.png`) | Y-11d (todo, cut) for large titles; none for a native search bar | needs owner decision: D-103. Native search bar cannot grow in glove mode (same limit as the tab bar, Y-11a). `?focus=1`, lock reset and Search-key behaviour are pinned on `LibrarySearchField` | conflicts |
| 08 image viewer | Yes (`BlockImages.tsx:95-237`, hex colours `:78,83,156`) | H-40, H-40a (done) built it; none open | Rule 6: no reanimated, so drag-to-dismiss and double-tap need RN Animated or a newly approved module. Keep the lock guard (`GuardedModal`, rule 12). Zoom transition is alpha | confirmed-new |
| 09 root order | Yes. Side claim wrong: 664 and 665 are two dates | None. S-055 (done) is the Today strip | Pinned order: `library-search.test.ts:133-146,406-421`; badge `:70,:496`. D-74 note in code (`Discovery.tsx:488-491`): Crisis stays on the first screen, re-measure at AX (S-204) | confirmed-new |
| 10 weight in the dose table | Flag is off (`EXPO/content/flags.ts`). The rest is not as described | S-098 (done, flag off). S-152 is a different question | D-109; S-098's own rules; 2 pages in `WEIGHT_BASIS`; propofol excluded by name | conflicts |
| 11 footer action | Yes (`S10/b-library-rx-esmolol.png`; `DrugDetail.tsx:296,302-309,345`) | S-153 item 7 (in progress, "not taken") | Pinned order `tests/drug-page.test.ts:566`. Footer control counts on the ENFORCED setup page. S-416 keyed button (`EXPO/features/case/AddToCase.tsx:78-85`) must survive an in-place swap. Footer plus floating tab bar plus header on SE, and the label at AX5, not addressed | confirmed-has-row |
| 12 press, fold, star motion | Yes. `TurnChevron` used only in `ChecklistSection.tsx` | None | `OPS/design/MOTION-HAPTICS.md` §2 records instant opacity as the 2.0 rule; update it in the same unit. `PressableScale` carries the second-tap guard (S-443); keep it | confirmed-new |
| 13 Lucide in grey squares | Yes (`EXPO/components/ui/clinical.tsx:118-157`; `Icon.tsx` maps SF) | B-15, Y-11 (in progress) as umbrellas only | `IconBox` pinned in `library-search.test.ts:357` and others | confirmed-new |
| 14 On this page strip | Problem yes (S-153 item 6: drug-1 is 5,298 px at 375 wide) | None for an index | Six names in 36 pt at AX5 and in glove mode (rule 10) not answered. No sticky support in `EXPO/components/ui/index.tsx` today | confirmed-new |
| 15 Labs and Anticoagulation | Yes from code. "ADULT REFERENCE DRAFT" is not v1 text: only `EXPO/features/Labs.tsx:17`, nothing in `content/appstore/` | S-094 (todo): Anticoagulation answer first, searchable chooser. None for Labs | The badge needs no owner decision: AGENTS.md Part 2 §5, rule 10, precedent B-34. Labs notice pinned at `tests/colour-meaning.test.ts:668`. Audit understates Anticoagulation (missed 3) | partly |
| 16 context menus | Yes, none exist | Y-11 (in progress) names press-and-hold; no sub-row | Rule 12 and B-14b: a native preview sits above the lock cover. Rows are `Pressable` plus `router.push` with the tap guard and `recordRecent` (`Discovery.tsx:144-152`), not `Link` | confirmed-new |
| 17 note sheet | Yes (`EXPO/features/EntryNote.tsx:116-143`). Cited screenshot is another screen | B-31 (done); Y-11b (in progress) for sheets | Rule 12: lock cover inside the sheet (`GuardedSheet`). "Save note" pinned in 4 tests; the de-identification notice stays | confirmed-new |
| 18 no-results | Yes (`Discovery.tsx:737-757`; `S4/fix5-after/library-query-no-results__se__light.png`). No count announcement in `Discovery.tsx` | None | `near` (`EXPO/services/search.ts:18`) is a one-edit yes or no already used by search, so "three nearest" is new ranking, not existing. "No matching references" pinned in 2 tests | confirmed-new |
| 19 page ends | Yes (`S6/rev/s7-241-pd3YvZ/held-library_drug-1-se.png`; `Discovery.tsx:156-164`; `CitationPanel.tsx:62-75`) | S-200 (done) fixed the crisis page only | "Open authoritative source" pinned in `tests/or-crisis-steps.test.ts` | confirmed-new |
| 20 root at AX5 | Yes (`S5/pro_light_largest_library.png`). Equal sizes follow GAS2-U16-1 (a): the screen title drops to card size from AX1 | S-204 (done), S-146 item 5 (todo) nearby | None for weight 400 and no icon line | confirmed-new |
| 21 caps labels | Yes (`Discovery.tsx:426,460`; `Anticoagulation.tsx:41`; `DrugDetail.tsx:322-323`) | None open (Y-08 done) | Pinned: `library-search.test.ts:70,139,496` | confirmed-new |
| 22 v1 references | Yes visually (`WEB/appstore-references__promax__light.png`) | S-143 (todo) for the Labs wrap | D-12 for the badge (audit flagged). The expand haptic is kept on purpose: "v1 screens keep their own calls (D-12)", `MOTION-HAPTICS.md` §3 | partly |
| 23 header icons arrive late | Code yes (`FavoriteIcon.tsx:39`, `EntryNote.tsx:53`). The screenshot proves nothing: both also return nothing while locked | None | Reserved slots must stay hidden under the lock (B-14) | partly |
| 24 Volume can be closed | Yes (`EXPO/app/library/[id].tsx:268-297`); the fold is S-008's design | S-008 (done) | needs owner decision: does D-86 reach block volumes | confirmed-new |

Big ideas

| Idea | Verdict | Note |
|---|---|---|
| 1 Answer in search | partly | As finding 06. Needs a rule for pages with no chip and for S-152's three drugs |
| 2 Atlas hero, hold to hide labels | partly | As finding 02. The hold gesture works on 5 blocks |
| 3 Dose table that knows the case | conflicts | As finding 10. The table half (03) can ship; the weight half cannot as written |
| 4 Library that knows tomorrow | confirmed-new | Feasible: a case holds `setupIds` (`EXPO/content/caseWorkspace.ts:394`), `blocksForSetup` exists. No row. Overlaps packet 019 "atlas in the case" (3.0-1). `/library` budget is report-only (D-61) |
| 5 On this page, footer, long-press | partly | Sum of 14, 11, 16 with their caveats |

## 4. Problems the audit missed

1. **Case setups do not scale as a list.** About 457 setups (`EXPO/content/caseSetupIndex.ts`), summary whole by a
   pinned decision. One "cesarean" row is about 310 pt and fills an SE screen
   (`S4/fix6-scrolled/library-query-case__se__light.png`). The facet is about 12 presses of "Show 40 more". The audit
   walked Pharmacology only. `jaffeSection` gives a chapter to group by.
2. **Drugs are not one of the four ways in.** Pharmacology is the first row under the SE fold
   (`S5/se_dark_default_library.png`), while Calculators, already the OR tab's Tools screen
   (`WEB/or-tools__se__light.png`), holds a tile. `OPS/design/IA.md:28` lists drugs first. The audit's 2 x 2 keeps
   the same four.
3. **Anticoagulation is a form that ends in nothing.** Three panels, 4 free-text fields, a "reviewed with the
   responsible team" tick and a filled teal "Summarize scenario for source review" produce a card that repeats the
   inputs under "TIMING NOT GENERATED" (`EXPO/features/Anticoagulation.tsx:79-176`), then five static panels. The
   answer already shows on choosing an agent (`:56-77`). S-094 covers "answer first" only. The wording is
   refurbishment text, so removing it needs the owner.
4. **Review-status and build wording still on Library screens.** "ADULT REFERENCE DRAFT", "Source reconciliation is
   not independent clinical approval" (`Labs.tsx:17-22`), "Source reconciliation only." (`DrugDetail.tsx:322-323`),
   "Guided source-review checklist" (`Anticoagulation.tsx:44`), "This build does not infer…" (`:204-205`).
   `EXPO/tests/product-copy.test.ts` has no pattern for them.
5. **Block pages without a scan or without images have no design.** See finding 02. The PENG page
   (`.../s5/end2-041809f3/w-contrast-std/standard-light-_library_block_peng.png`) opens on a hip photo.
6. **Glove mode was not checked, and the audit's number is wrong.** The glove target is 64 pt
   (`EXPO/constants/theme.ts:104`); the audit writes 56 four times. `Discovery.tsx` and `clinical.tsx` never read
   `useGlove`: the star and note stay 44 pt (`FavoriteIcon.tsx:63-64`, `EntryNote.tsx:62-63`), the search clear 44
   (`Discovery.tsx:1001-1002`), the viewer buttons 56 (`BlockImages.tsx:72`). No OR-dim or increased-contrast Library
   shot was viewed.
7. **Favourites are unbounded on the root.** Every favourite is a full row above Recently opened and More in Library
   (`Discovery.tsx:405,565-571`); recents stop at 4 (`:406-407`). Twelve favourites push Pharmacology and Labs twelve
   rows down.
8. **Two rule breaks not listed.** Boxed rows inside a panel in "Blocks for this surgery"
   (`app/library/[id].tsx:299-311`) and as the whole Cheat sheets list (`:116-120`), from code. "Make it mine" is a
   filled teal primary on a Library page (`WEB/library-setup-lap-chole__promax__dark.png`), where rule 1 allows none
   (`OPS/prompts/ULTRACODE-PROGRAM.md:155`); S-108 and S-119 cover OR only.

Smaller: the placeholder "Search drugs, tools, labs…" (`Discovery.tsx:935`) does not say that cases, setups, blocks and
the resident's notes are searched; 04 §5.12 gives "Search cases, drugs, tools, blocks".

## 5. Not verified

- The setup count (457) is a count of `id: "setup-` lines, not a run of the catalog.
- Block image counts come from a text split of `content/blockImages.ts` (20 sets; `labeled:` appears 21 times, the
  audit says 20 scans).
- Whether removing the "Dosing context" band alone puts a dose on the SE first screen at AX5.
- Anything about native search bars, link previews or the zoom transition on this stack: no simulator ran.

## 6. Outside this area, seen in passing

`git status` shows uncommitted edits to `expo/app.json` and `expo/package.json`: `expo-updates`, a `runtimeVersion`
and updates URL, and Android permissions for camera, microphone and location. Not part of this audit; the lead should
know they are there before the next commit.
