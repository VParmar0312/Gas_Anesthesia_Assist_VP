# 03 · Product vision and information architecture

**Row:** Z-03, Pass 3. **Builds on:** 01 (diagnosis), 02 (market), `ops/design/IA.md`, `ops/design/CASE-WORKSPACE.md`.
**Respects:** D-03, D-05, D-07, D-12, D-13, D-48, D-51, D-55, D-56, D-58. This document is my judgment throughout;
numbers quoted from the pack are marked as measured.

## 1. North star

> **Gas is the anesthesia resident's case companion: give it anything about a case, and it prepares you tonight,
> stands beside you in the room, and files the log when you are done. Everything else in Gas exists to make that
> case, and the resident, better.**

One measurable form of it (the **north-star metric**): *cases that go from capture to "filed" in Gas per active
resident per week*, with a guard metric: *median taps and seconds from capture to a ready log* (targets in 05 §3).
Gas has no analytics today (L-13 inventory: none); until an opt-in count exists (owner question in 09), both are
measured by the scripted journeys and by tester sessions (Y-14).

## 2. Principles (each has a test, so it can be enforced)

| # | Principle | The rule | How it is checked |
|---|---|---|---|
| P1 | **One case, one object** | A case is drawn by one component (`CaseCard`) everywhere and worked on one page. No feature keeps its own copy of a case | `tests/case-card-usage.test.ts`: no screen renders case title + progress outside `CaseCard`; identity-chain test (07 §3) |
| P2 | **Give Gas anything** | One Capture sheet takes paste, speech, a board, a photo or three typed words. The resident never chooses a tool first | Journey script: every input type starts from the same route and ends on a case page |
| P3 | **One primary, small surface** | Per screen: exactly 1 filled button; ≤ 7 controls and ≤ 40 words above the fold on working screens (≤ 60 on reading screens), at iPhone SE, default text | `scripts/review-pack.js` already measures both; add `scripts/surface-budget.js` that fails over budget (packet 002) |
| P4 | **Ask, never make them fill** | Missing information becomes a multiple-choice question with the likely answer first. An ACGME field is never guessed (E-27) and never left as a silent blank | Unit test: every owed required field yields exactly one question; no log write while a required field is owed unless "Finish later" is chosen |
| P5 | **Every number shows its basis** | Each dose, score, count and suggestion carries a provenance tag and opens its source or formula in one tap (D-05, D-14) | Content check: every numeric token in Tool view sits in a block with a `source`; component test on `Provenance` |
| P6 | **Glance, expand, deep dive** | Three tiers with word budgets (§5). Prose lives only in the third | `eval:readability` extended with the tier budgets |
| P7 | **The fast path is never more than two taps** | Log a routine case: ≤ 2 taps. Crisis: 2 taps from anywhere. Next case: 1 tap. Capture to a case: ≤ 3 taps plus the paste | `scripts/flow-audit.js` (24 flows today; add the capture flows) |
| P8 | **Quiet intelligence** | Suggestions arrive in place, marked "Suggested" until accepted, with no vendor names on working screens (D-51). Rules first; the model only adds | Lint on strings in working screens; validator tests |

A proposed change that breaks a principle needs a line in the packet saying why.

## 3. Jobs to be done

| Who | When | Job (in their words) | What Gas gives | Not their job |
|---|---|---|---|---|
| **CA-1** (first 6 months) | 9 pm | "Tell me what to set up and what I'll be asked, so I don't look lost" | Full-depth to-do: room, drugs with doses for this patient, airway, lines, "likely questions", every item explained on tap | Case-mix strategy |
| CA-1 | 7 am | "Did I forget anything?" | In-room view: unchecked items only, crisis, doses | Reading |
| CA-1 | After the case | "Log it before I forget, without the ACGME site" | Log sheet pre-filled; questions for gaps; File now | — |
| **CA-2** | 9 pm | "What's different about this one?" | Compact to-do: only case-specific and attending-specific items; standard set-up collapsed | Basics |
| CA-2 | Weekly | "Am I getting my numbers on this rotation?" | Deficit-first progress, pace, what to ask for | — |
| **CA-3** | Any | "Log in two taps; show me gaps before I graduate; boards" | Repeat / templates, graduation forecast, keyword review from own cases | Checklists (off by default) |
| **Student / sub-I** | Evening | "Understand tomorrow's case and not embarrass myself" | Case page in Learn depth; personal log only (no ACGME) | Filing |
| **Attending** (later) | Evening | "See that my resident is prepared; keep my own log for credentialing" | Shared plan view; preference card; personal log export | Minimums |
| **Program director / coordinator** (later, web) | Monthly, CCC | "Is everyone logging, on pace and getting the right mix?" | De-identified dashboard (D-04): completeness, pace, gaps, suggested assignments | Individual clinical content |

**Depth setting** follows from this: the to-do engine renders at three depths, *Full* (CA-1, students), *Focused*
(CA-2) and *Minimal* (CA-3), chosen at onboarding from the training year and changeable per case (05 §4.4). It
replaces the "How will you use Gas?" question as the main personalisation (the existing modes map onto it).

## 4. Information architecture

### 4.1 Decision: keep the five tabs, give each a tense

D-55 and D-56 fix the middle tab ("OR", straight to the case). The other names are familiar and good. What changes is
that each tab answers one question and owns one job; duplicates are removed.

| Tab | Tense | The question it answers | Holds | Loses (moved or removed) |
|---|---|---|---|---|
| **Today** | Next | "What is next for me?" | Capture bar; the next case as a hero `CaseCard`; later cases today and tomorrow; a filing strip when cases are ready; pace ring; search | Template shortcut buttons, Weekly review button, quick-link list (→ Log, Library, search) |
| **Plan** | Before | "What is coming, and am I ready?" | Cases by day (Tonight, Tomorrow, Later) as `CaseCard`s with what is owed; Capture; saved templates and checklists; attending cards | The procedure catalogue (→ Library, where it already is), separate Paste / Dictate / Board buttons (→ Capture) |
| **OR** | Now | "What do I need this minute?" | Crisis strip (7 chips, unchanged reach); the current case in **In-room view**: unchecked items, patient-specific doses and sizes, timers, tools | The full preparation page duplicate, "(v1)" lists (→ one Tools entry) |
| **Log** | After | "What have I done, and what do I owe?" | Segments **Cases · Progress**. Cases: To finish, Ready to file, Filed. Progress: deficits first, pace, weekly review. Log a case (primary), Repeat last | Migration notice (→ one-time banner, dismissible), board entry (→ Capture), rotations and import/export (→ a "…" menu) |
| **Library** | Learn | "What do I need to know?" | Search first; "For your next case" row; kinds (Drugs, Setups, Regional, Crisis, Tools, Labs); A–Z | Nothing |

Alternative considered and rejected: four tabs plus a centre "+" (Today · Cases · + · Progress · Library). It is
cleaner on paper but moves the middle tab (against D-56), hides crisis one level deeper, and renames what the owner
already uses. The tense model gets most of the benefit with no relearning.

### 4.2 Three global elements

| Element | Where | Behaviour |
|---|---|---|
| **Capture** | A bar at the top of Today ("Paste, type or say tomorrow's case"), a "+" in the Plan and Log headers, the Share sheet (later), Siri (B-29) | Opens one sheet (04 §6.2). It is the only way a case is created |
| **Crisis** | The red control in every header (unchanged), the OR tab's chips | 2 taps from anywhere; never covered by a sheet (existing rule) |
| **Search** | Today and Library fields; pull down on any tab root | Cases, drugs, tools, setups, blocks, crisis |

### 4.3 Screen map

```text
Tabs
├─ Today ............................ /today
│   ├─ Capture (sheet) .............. /capture          ← replaces /case/new, /paste-plan, /pre-chart, /board
│   ├─ Case page .................... /case/:id          (stages: Prep · In room · Log)
│   ├─ File all ready ............... /file/:id (queue)
│   └─ Preferences .................. /today/about → groups: You · Appearance · Privacy & suggestions · Data · About
├─ Plan ............................. /plan
│   ├─ Case page .................... /case/:id
│   ├─ Attending card ............... /attending/:id     (2.x; local, private)
│   └─ My checklists & templates .... /my-checklists
├─ OR ............................... /or                 (In-room view of the current case, or a case picker)
│   ├─ Crisis protocol .............. /or/crisis/:id
│   └─ Tools ........................ /or/tools → /tool/:id
├─ Log .............................. /log                (segments: Cases · Progress)
│   ├─ Log sheet (sheet) ............ quick log / follow-up questions / confirmation
│   ├─ File ......................... /file/:id
│   ├─ Weekly review ................ /weekly-review
│   ├─ Detailed form ................ /log/new-case       (v1, kept; reached from the Log sheet's "All fields")
│   └─ Rotations · Import · Export .. /log/rotations, menu
└─ Library .......................... /library
    ├─ Topic page ................... /library/:id        (drug, setup, block, card: one page pattern, §5)
    └─ v1 screens ................... /appstore/*         (same content in the new shell; no "(v1)" labels, D-12)
```

Route rules: old routes stay as redirects into the Capture sheet's matching mode (`/paste-plan` → `/capture?mode=paste`
and so on), so deep links, Siri intents and tests keep working. `/case-plan` becomes the "Plan" section of the case
page. `/account` is hidden until sign-in ships. `/catalogue` stays a developer route.

### 4.4 What each screen is allowed to hold (surface budgets, P3)

| Screen | Primary (the one filled button) | Max controls above fold | Max words above fold |
|---|---|---|---|
| Today | Capture bar (it is the primary) | 7 | 40 |
| Plan | "+ New case" | 7 | 40 |
| Case page | Sticky action for the stage ("Start case", "Case done · log it", "File now") | 7 | 40 |
| OR | none (crisis chips are not primaries) | 10 | 30 |
| Log | "Log a case" | 7 | 40 |
| Library root | none (search) | 8 | 30 |
| Topic page | none; contextual "Add to case" when a case is open | 6 | 60 |
| Sheets | one | 9 | 30 |

Measured today for comparison (SE, light): Today 11 controls / 65 words; case page 80 words and 88 controls on the
screen; paste 130 words; Log 76 words.

## 5. The three-tier content pattern (replaces walls of text)

| Tier | Name | Where it shows | Budget | Contains |
|---|---|---|---|---|
| 1 | **Glance** | Cards, list rows, the top of every page, chips on a case | ≤ 12 words + ≤ 3 number chips | The one thing to remember and its key numbers with units |
| 2 | **Working view** ("Quick" today) | The page body, sections collapsed except the first | ≤ 5 bullets per section; ≤ 14 words per bullet (two lines at 393 pt); ≤ 60 words per section | What to do and check; numbers as chips; each bullet may expand |
| 3 | **Deep dive** ("In-depth" today) | Inside an expanded bullet ("Why") or the In-depth switch | Paragraphs ≤ 80 words; unlimited length; citations inline | Mechanism, evidence, exceptions, the textbook view and where sources differ (D-52) |

Rules that apply to every page type:

1. The page opens on tier 1 and tier 2 of the first section. Nothing from tier 3 is visible until asked for.
2. A section header shows its name, an icon, a one-line glance and a chevron; tapping toggles it. State is remembered
   per page type, not per page.
3. Every bullet with a number shows the number as a chip (`NumberChip`: value, unit, and what it is per).
4. Every section ends with its sources, collapsed to one line ("Jaffe 6e 7.7 · Barash 9e ch 44").
5. No explanation of how Gas works on a content page; that lives in a sheet behind an "i".

Applied:

| Page type | Tier 1 (glance) | Tier 2 sections, in order | Tier 3 |
|---|---|---|---|
| **Drug** | Class badge; one line of use; dose chips for the common use | Dose (table: use · dose · route) → Onset / duration chips → Cautions → Preparation → Related tools | Pharmacology prose, label text, sources |
| **Calculator / score** | Result (large) with its unit and the inputs used | Inputs (chips, steppers) → Result with interpretation in one line → Formula | Derivation, validation study, limits |
| **Case setup** | Position · duration · EBL · technique chips (from the existing "at a glance") | The to-do sections (05 §4): Room, Airway, Drugs, Lines & monitors, Blocks, Watch for, Post-op | In-depth setup text, where the textbooks differ |
| **Crisis** | The first action, large | Numbered steps, one line each, dose chips | Differential, references. Never collapsed by default on a crisis page: steps are tier 2, always open (D-05: reference, shows its basis) |
| **Regional block** | Indication line; volume and concentration chips; image | Images (probe, ultrasound, area) → Landmarks → Needle and injectate → Complications to watch → Dose check (linked LA maximum) | Anatomy prose, evidence, alternatives |
| **Library card** (comorbidity, pathway, lab) | One-line "why it matters to the anesthetic" | Pre-op → Intra-op → Post-op bullets | Physiology and evidence |

Y-05a (5,009 blocks over two lines) is resolved by this pattern rather than by rewording 5,000 lines at once: tier 2
is *generated from structure* (first sentence, number chips) where a curated key point does not exist, and curated
key points (M-12) replace generated ones page by page, most-used pages first (08).

## 6. Onboarding and first run

1. Screen one is the product: a synthetic note already in the Capture sheet ("Try it: tap Build") → the case page
   assembles in front of them (the Y-16 scenes can dress this). One tap, about ten seconds.
2. Then two questions on one sheet, as chips: training year (sets depth) and program (sets site; W-12). Skippable.
3. ACGME sign-in is offered the first time a case is ready to file, not before.
4. Suggestions consent is asked in flow the first time a capture would use it (D-57), as one line with a sheet.

## 7. What this vision deliberately leaves out

- A chat assistant. Residents distrust agreeable assistants (02 §2); Gas's intelligence stays structured and cited.
- Simulations and personalised curricula (deferred by D-58).
- Anything directive on a time-critical screen (D-05).
- Android, iPad-specific layouts and other specialties until the resident loop is proven with testers.
