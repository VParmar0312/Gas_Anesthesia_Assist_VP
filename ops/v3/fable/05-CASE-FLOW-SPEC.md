# 05 · The signature flow: Capture → Case → Log

**Row:** Z-03, Pass 5. **Redesigns from what exists**, not from scratch: `ops/review-pack/CASE-FLOW-TODAY.md`,
`ops/design/PASTE-TO-PLAN.md`, `ops/design/AI-CASE-BUILDER.md`, `expo/content/acgme/planOutput.ts`,
`expo/content/caseWorkspace.ts` (`GasCase`, `CaseItem`, `CaseAsk`, `owed`, `answerAsk`, `applyCaseBuild`),
`expo/content/ai/caseBuild.ts` (`validateCaseBuild`, `mergeWithRules`), `expo/content/acgme/caseModel.ts`
(`caseProblems`, `minimumsCountedBy`). I opened the type definitions of those files in this run; I did not read
their full logic, so "exists" below means the export exists, and packets say "verify" where behaviour matters.
**Binds:** D-07, D-09, D-13, D-48, D-49, D-51, D-53, D-55, D-57; ADR-005. Components are in 04 §5.

## 1. What exists and what changes

| Piece | Exists today | Change |
|---|---|---|
| Case record, history, undo | `GasCase`, `CaseEvent`, `undoEvent` | Add fields to `CaseItem` (§4.2); no new record |
| Inputs | 4 routes: `/paste-plan`, `/pre-chart`, `/board`, `/case/new` | One `/capture` sheet with input detection (§2); old routes redirect |
| De-identification + review | `utils/deidentify.ts`, `features/DeidReview.tsx` (a separate step, always) | Inline review, shown only when something was removed (§2.3) |
| Rules parse | `parsePlan.ts`, `firstDetail.ts`, `board.ts` | One entry `readCapture(text)` that dispatches; unchanged logic |
| Model build | `services/caseBuild.ts` → edge function `case-build`; validated and merged | Schema additions (§7.3); same one-request design |
| To-do | Flat `checklist: CaseItem[]` with `phase` and `from`; prose summary on the page | Sections, kinds, provenance, depth (§4) |
| Tools | `suggestedTools`, a link list at the bottom | Ranked tool row + chips on items (§5) |
| Questions | `CaseAsk` for `ageBand`, `asa`, `category`, `attending`; rendered inline on the page | `logQuestions()` for every owed field; `QuestionSheet` (§6) |
| Logging | `saveToLog` writes at once, lists owed fields afterwards | Questions first, then `LogConfirmCard`, then write (§6) |
| Filing | D-13 flow built on mock pages | Unchanged protocol; the confirm card gains the diff column |

## 2. Capture

### 2.1 Inputs (one sheet, 04 §6.2)

| Input | How it enters | Detection (`readCapture`) | Output |
|---|---|---|---|
| Pasted note | Paste chip or long-press in the field | Default: ≥ 1 line that is not board-shaped | 1 case |
| Dictation | Mic chip → on-device speech (W-08a); live transcript in the same field | Same as a note; headings optional (the existing `preChart.ts` sorter still runs if headings are spoken) | 1 case |
| OR board text | Paste | ≥ 2 lines each matching the board-line pattern (`parseBoardLine`) | N cases, shown as "3 cases found" rows; Build all |
| OR board photo | Camera chip → on-device text recognition → the same board path. Image never stored or sent | — | N cases (3.0-1; needs a native module: propose, do not add in 2.0) |
| A few words | Type "lap chole tomorrow" | < 40 characters and no line breaks → `firstDetail` path | 1 case |
| Manual | "Log a case" on the Log tab (no capture) | — | 1 log entry, no case page unless asked |
| Siri, Share sheet | Existing Siri inbox (B-29); Share extension later | Lands in Capture pre-filled, or in the inbox if spoken while locked | Draft |

The resident never chooses the input type. A wrong detection is corrected with one chip under the field ("Read as: a
note ▾").

### 2.2 The two paths from one capture

The sheet's primary is **Build case**. A secondary text button, **Just log it**, is always beside it.

| | FAST (log only) | RICH (case page) |
|---|---|---|
| For | The resident who only wants the ACGME entry | The resident preparing the case |
| Steps | Capture → (identifier line) → questions for owed fields → confirm card → Log (and File now) | Capture → (identifier line) → case page assembles → … → "Case done · log it" → questions → confirm → Log |
| Creates | A `GasCase` in status `done`/`ready` with its checklist built but unopened | A `GasCase` in `planned`/`prepared` |
| Switch | From the toast or the Log row: "Open case page" (the to-do is already there) | From anywhere on the case page: the sticky action or the "Log" stage |

Because both paths create the same record, switching loses nothing. A fast-logged case can still be opened, prepared
retrospectively or used as a template.

### 2.3 De-identification and review (D-07), made fast

1. `deidentify()` runs on every keystroke-settled text (debounced 300 ms) so the result is ready before Build.
2. The sheet shows one line: "🔒 Names and numbers are removed on this phone first. How ›".
3. On Build:
   - **Nothing removed** → no review step; the line reads "Nothing identifying found".
   - **Something removed** → an inline strip above the Build button: chips for each removed span by kind (`NAME`,
     `MRN`, `DOB`, …). A staff name can be kept with one tap ("keep as attending", fixes Z-02c; only kinds ADR-002 §4
     allows can be kept). One button: **Looks right**. No second screen.
4. The original text is never stored. Only the de-identified text enters the case or any request (unchanged).
5. Ages: an age below 90 is not an identifier under the Safe Harbor list the de-identifier implements; the capture
   must keep the age band even when it hides other spans. Z-02 observed "45M" lost on the one-detail path
   (`FLOWS.md` Planner finding 3); packet 003 adds a test that an age token always yields an age band before removal.
   *(Verify against `utils/deidentify.ts`; I did not read it.)*

Budget: the review adds 0 taps when clean and 1 tap otherwise (today: 2 taps always).

## 3. Numbers this spec commits to

Measured by `scripts/review-journeys.js` (extended) on the web export at 393 × 852, offline unless stated; "s" is the
keystroke-level estimate the pack uses, so results are comparable with `FLOWS.md`.

| Flow | Today (measured) | Target | 
|---|---|---|
| Paste a complete note → case page | 6 taps, ≈ 15 s | **3 taps** (open, Paste, Build), ≤ 8 s |
| Paste a complete note → logged (FAST) | not offered as one flow | **5 taps**, 0 characters, ≤ 15 s (open, Paste, Just log it, Log, —) |
| Each missing required field | a form field + Save | **+1 tap** (one answer) |
| Three typed words → case page | 4 taps + 9 chars | 3 taps + the words |
| Prepared case → logged | 13 taps, 27 chars, ≈ 41 s (with 2 fields still owed) | **2 taps + 1 per question**, 0 chars, ≤ 12 s, **0 fields owed** |
| Repeat last | 2 taps / 1 hold | unchanged |
| First case ever from a template | 5 taps + 18 chars | 3 taps, 0 chars (program and site chosen once at onboarding, W-12) |
| Logged → filed | 2 taps after match (not measured on device) | 1 tap ("Log and file now") when the ACGME session is live; verified on device (D-31) |
| Time to first on-device result after Build | ≈ 1.1 s app time | ≤ 1.5 s at 4× CPU throttle |
| Suggestions arrive (online) | not measured | p50 ≤ 6 s, p95 ≤ 15 s, never blocking the page |
| Controls / words above the fold, case page (SE) | 4 / 80 (88 rendered) | ≤ 7 / ≤ 40 (≤ 24 rendered with sections collapsed) |

## 4. The to-do engine

### 4.1 Sources and provenance

A case's to-do is assembled on the device, in this order; each item carries exactly one provenance (04 §2.1).

| # | Source | Provenance | Produced by | Rules |
|---|---|---|---|---|
| 1 | What the note says ("CPAP machine for PACU", "2 PIVs", "ask about blood") | **Your note** | Rules (`planItems`) first; the model adds items the rules missed, each with the note's words as `evidence` | No evidence span in the de-identified text → dropped by the validator (exists) |
| 2 | The matched setup's checklist (455 setups, 34 curated) | **Gas · ‹book short cite›** | `checklistFor(setupId)` | Cited (`ChecklistItem.sources`); D-44 case-specific |
| 3 | Room set-up for the case type (MS MAIDS, M-02) | **Gas · Room set-up** | Existing `addRoomChecklist` | Added by default at depth Full, collapsed at Focused, off at Minimal |
| 4 | Blocks suggested for the surgery (M-05) | **Gas · Regional** | Existing block suggestions | A "know" item linking the block page; never an instruction to place a block |
| 5 | The attending's saved preferences | **Dr ‹A› prefers** (role `neutral`, person icon) | `addAttendingPrefs` | Private to the resident until Phase F |
| 6 | Additions the model proposes from Gas's own content for this patient (a comorbidity card, a tool) | **Suggested** | Model, `prepare[]` with `sourceId` naming a Gas page or tool | Must reference an existing Gas content id; shown purple until accepted; never auto-ticked |
| 7 | Evidence the proxy fetched (E-21) | **Evidence · ‹year›** | Separate, lazy request (§7.2) | Only PMIDs/DOIs the proxy itself retrieved and resolved (D-09); never in the first build |
| 8 | The resident's own items and saved template edits | **You** | `addPersonalItem`, templates (§4.5) | — |

De-duplication: normalised text match, then the higher source wins the wording and the lower one's provenance is kept
as a second tag ("Your note · Gas"). An item the note states and the library also lists is the best case: it is shown
once and ticks the resident's own plan.

### 4.2 Data changes (`CaseItem`, backward compatible)

```ts
export interface CaseItem {
  text: string; done: boolean; from: ItemOrigin; phase: string; source?: string; suggested?: boolean; // existing
  section?: TodoSection;         // new; absent → derived by sectionFor(item) at render
  kind?: "do" | "know";          // new; absent → "do"
  evidence?: string;             // new; the note's words, for "Your note" items
  sourceIds?: string[];          // new; content/sources.ts ids for the citation line
  tools?: string[];              // new; ≤ 2 tool ids that serve this item
  tier?: "core" | "standard" | "specific"; // new; drives depth (§4.4)
}
export type TodoSection = "room" | "airway" | "drugs" | "lines" | "blocks" | "attending" | "watch" | "postop" | "other";
export type ItemOrigin = "setup" | "attending" | "plan" | "mine" | "evidence"; // "evidence" added
```

All new fields are optional, so stored cases need no migration and `isGasCases` keeps accepting them.

### 4.3 Sections

> **Built in run 133 (S-004, first step), with two changes.** `expo/content/caseSections.ts` adds two sections to the
> eight below: **Before the case** (first) and **During the case** (after Blocks). The curated checklists hold 196
> assessment items under "Before you go in" and 161 conduct items under "During the case" that are not room, airway,
> drug, line or block items. Measured against hand labels (`expo/tests/fixtures/todo-labels.json`, one labeller): on
> the 200 items the rules were tuned on, section 92.5% and kind 96.5% (first pass, before tuning: 72.5% and 79%); on
> 50 held-out items, section 80% and kind 86%. The 90% target is therefore not met out of sample; the fix is to set
> `section` and `kind` on the curated items themselves (ledger S-028), which rule 1 below already honours.

Fixed order: **Room · Airway · Drugs · Lines & monitors · Blocks · Attending prefs · Watch for · Post-op** (and
"Other" only if something cannot be placed). `sectionFor(item)`:

1. `item.section` if set (curated checklists gain it over time).
2. `from === "attending"` → attending.
3. Phase mapping from today's phases: "After the case" → postop; "Watch for" → watch (and `kind: "know"`);
   "Positioning" → room.
4. Keyword rules on the text (airway devices → airway; drug names from `content` drug index → drugs; line and monitor
   terms → lines; block names → blocks).
5. Otherwise the phase's default ("Prepare" → room, "Room and drugs" → room, "Anesthetic" → drugs).

`kind: "know"` is assigned when the text has no imperative verb at the start and the phase is "Watch for" or the
sentence states a risk (pattern list in the packet); it can always be overridden by curation. Acceptance: on a
hand-labelled sample of 200 items from the 34 curated checklists, section agreement ≥ 90% and kind agreement ≥ 90%;
the labelled sample is committed as a fixture (packet 004). Until measured, these are targets.

### 4.4 Depth by training level

| Depth | Default for | Shows |
|---|---|---|
| **Full** | CA-1, students | Everything; Room set-up expanded; each item's "Why" available |
| **Focused** | CA-2 | `specific` items, note items, attending items, Watch for; `standard` items collapsed under "Standard set-up (12) ›" |
| **Minimal** | CA-3, attendings | Note items, attending items, Watch for and anything Suggested; the rest one tap away |

`tier` is `specific` for setup-checklist items, `standard` for room set-up items, `core` for items every case has.
Depth is a setting (from the training year) and a per-case override in the case page's ⋯ menu. Nothing is removed
from the record; depth only filters the view (D-12 spirit: nothing withheld).

### 4.5 Editing, reordering, templates

- Swipe an item: **Edit**, **Remove** (undo toast). Long-press: reorder within its section. "＋ Add item" at the
  bottom; typing `.` offers saved checklists and phrases (W-07 idea).
- **Save as my template**: stores the resident's *diff* for this setup (items added, removed, reordered) in
  `my-checklists`; the next case that matches the same setup applies the diff, with a history line "+ your template
  (3 changes)" that can be undone. Stored diffs contain no patient facts (rule from `ops/v3/ROADMAP.md`).
- Accepting a Suggested item converts it to a normal item with provenance kept; dismissing removes it and records the
  dismissal so the same suggestion is not re-added on the next build of this case.

## 5. Tool surfacing

**Where:** (a) the *tool row* under the case header, (b) chips on the to-do item a tool serves (`CaseItem.tools`),
(c) "All tools ›" at the end of the row. **Never more than 4 chips in the row and 2 on an item.**

**Which, ranked** (first four win; ties broken by the order here):

| Rank | Rule | Source of truth |
|---|---|---|
| 1 | Tools the matched setup lists | The setup's own tool list (exists on setup pages: "Calculators and tools for this case") |
| 2 | Risk scores whose trigger conditions the case meets | `content/caseRisk.ts` (exists; triggers are defined and cited there, not here) |
| 3 | Sizing and weight tools when the case has an age band under 12 years or a weight | Existing pediatric sizing and body-weight tools |
| 4 | Local anesthetic maximum when the case includes a block or neuraxial technique | G-12 |
| 5 | Tools the model suggests (`suggestedTools`, validated against Gas's tool ids) | Marked Suggested until opened |

**Pre-fill:** every input the case knows (weight, height, age band, ASA, sex if stated) is passed in; each pre-filled
input shows its provenance. A chip shows its result when all required inputs are known ("Apfel 3"), otherwise the
missing input ("＋ weight"). All arithmetic is Gas's tested functions with the formula one tap away (D-14); the model
never supplies a number. Opening a chip expands the calculator in place (half sheet on small screens); the resident
never leaves the case.

Acceptance: on the golden set, expected tools (hand-listed per plan) appear in the row for ≥ 80% of expectations,
and ≥ 90% of chips shown are in the expected list (packet 004).

## 6. ACGME mapping, questions and logging

### 6.1 Field-by-field source

"Required" follows `caseProblems()`.

| Field | Required | 1st source | 2nd source | If still unknown | Provenance shown |
|---|---|---|---|---|---|
| Case ID (Gas label) | yes | Generated | — | — | — |
| Case date | yes | Capture "When" | Today at logging | — | You |
| Year in program | yes | Profile (onboarding) | — | Ask once, ever | Profile |
| Site | yes | Profile / last used on this rotation | Note (if it names a known site) | **Ask** (chips: saved sites + Other) | usual / note / You |
| Attending | yes | Note, matched to the resident's staff list or kept in the identifier strip | Board line | **Ask** (chips: recent attendings + Other) | note / You |
| Patient age band | yes | Rules, from an age in the note | Model (blank only) | **Ask** (5 ACGME bands) | note / You |
| ASA class | yes (procedure) | Rules ("ASA 3") | Model (blank only) | **Ask** (1–6) | note / You |
| Emergency (E) | no | Rules ("E", "emergent") | — | Default "No", shown and editable on the confirm card; not asked | note / default |
| Anesthesia type(s) | yes (procedure) | Rules | Model (blank only) | **Ask** (multi-select) | note / You |
| Procedure category | no for filing; needed to count | Rules + the setup's category mapping | Model, from Gas's enumeration | **Ask** when rules and model disagree or neither has it | Gas rules ⓘ / You |
| Airway, vascular access, monitoring | no | Rules | Model (blank only) | Left blank; editable under "More" | note |
| Difficult airway, life-threatening | no | Rules only when stated | — | Blank; "More" | note |
| Private tags, notes | no | Resident | — | — | You |

### 6.2 Confidence without invented numbers

A model's self-reported confidence is not calibrated on this task and Gas has never measured it, so thresholds are
**agreement classes**, not percentages:

| Class | Definition | What Gas does |
|---|---|---|
| **A · Stated** | Rules read it from the text (deterministic, with the source words) | Fill. Tag "Your note". Shown on the confirm card |
| **B · Agreed** | Rules left it blank; the model filled it with evidence words that the validator found in the text | Fill, marked Suggested until the confirm card is accepted |
| **C · Inferred** | Model only, evidence is indirect (e.g. category from the procedure name), or the field is required and the value came only from the model | **Ask**, with the model's value as the first option marked "Suggested ✦". One tap accepts |
| **D · Conflict** | Rules and model disagree | **Ask**, both values first; never a silent pick (existing rule) |
| **E · Unknown** | Neither has it | **Ask**, options ordered by the resident's history on this rotation |

For required ACGME fields a class-B value still appears on the confirm card with its tag, so the resident's Log tap
confirms it (E-27: never guessed silently).

### 6.3 `logQuestions(case, context)` (new pure function)

Input: the `GasCase`, the resident's profile and history (sites, attendings, rotation). Output: an ordered list of
`LogQuestion { field, question, options[], suggested?, hint?, multi, allowOther }`. It subsumes `CaseAsk` (which
covers 4 fields today) and `owed()` (which only names fields). Invariants, each a unit test:

1. Every field in `owed(case)` yields exactly one question; no question for a field that is filled.
2. Options are a subset of the ACGME values for that field (`askAllowed`), 2–5 shown, the rest behind "Other".
3. Order: fields that decide what the case counts toward first (anesthesia type, age band, category), then ASA,
   attending, site.
4. `suggested` is set only from a class-C model value or a history default; never for class E without history.
5. No question text contains an identifier (tested with the de-identifier).

### 6.4 Batching: decision

**One sheet, one question per card, auto-advance; switch to the chip form at four or more.**

- 1–3 questions (the common case after a note): serial cards. Reasons: one decision in view, 52-pt answers that work
  with gloves, no scrolling, and the answer itself advances, so n questions cost n taps. A single form with three
  pickers costs more reading and the same taps.
- ≥ 4 questions (a bare "lap chole"): the `QuickLogSheet` chip form (04 §5.6) with everything known pre-selected.
  Reasons: serial cards beyond three feel like an interrogation, and chips let the resident see what is owed at once.
- "Finish later" is always available and puts the case in **To finish** with its missing chip on the row.
- Questions are asked **when logging**, not when capturing. During preparation the owed fields are a quiet caution
  line on the case card; nothing interrupts reading at 9 pm. The exception is a class-D conflict about the
  procedure, which changes the checklist and is asked on the case page.

### 6.5 Wording standards

Question ≤ 8 words, ends with "?", names the field as ACGME does ("Patient age band?", "ASA class?", "Anesthesia
type?", "Attending?", "Where was this case?"). Hint line quotes the note when it has one. Options use ACGME's wording
exactly. No apology, no explanation, no "please".

### 6.6 Logging and filing

1. "Case done · log it" (or "Just log it") → `logQuestions`. Zero questions → straight to step 3.
2. `QuestionSheet` → answers applied with `answerAsk`-style pure functions (extended to the new fields).
3. `LogConfirmCard`: every field with its provenance and the **count line** from `minimumsCountedBy(draft)` ("Counts
   toward: …"). Any row is editable in place.
4. **Log** writes via `saveToLog` (unchanged). **Log and file now** then opens the D-13 flow: Gas fills the ACGME form
   in the on-device tab, the same card shows the diff column, the resident's tap is the Submit, and the case becomes
   `filed` only after read-back. No automatic retry (existing rule).
5. Toast: what moved ("‹category› 31 → 32 of 40"), **File now** if not filed, Undo.
6. Typed values (attending, site via "Other") are saved on blur and on any primary action. There are no per-field
   Save buttons (fixes Z-02b).

## 7. Model pipeline

### 7.1 Where each step runs

| Step | Where | Notes |
|---|---|---|
| De-identify, inline review | Device | Unchanged; eval 252/252 |
| Input detection, rules parse, setup match | Device | Offline; ≤ 1.5 s |
| Checklist assembly, sections, depth, tool ranking and pre-fill, all arithmetic | Device | Offline |
| Questions | Device (`logQuestions`) | The model may propose a `suggested` option; the device decides whether to ask |
| Case build (blank fields, note items, suggestions, tool ids, attending-preference proposals) | Proxy → model, one request per capture (D-53) | Only with consent and sign-in; de-identified text only |
| Evidence (E-21) | Proxy → PubMed fetch → model summary | Lazy: only when the resident opens "Evidence for this case"; not in 2.0 unless E-22 passes |
| Plan note (E-28) | Proxy → model | On request |
| Speech to text | Device | iOS on-device recognition (W-08a) |

### 7.2 Model tier per step

Per ADR-005 §3 and the existing `CASE_BUILD_MODELS`; E-31 measures and decides, this is the starting proposal.

| Step | Start on | Escalate | Why |
|---|---|---|---|
| Case build | **Haiku 5.5**, low effort | Sonnet 5.5 once, when validation drops any required field or the request is flagged complex (ADR-005 §3 list) | Grounded extraction over fixed enumerations; the run-131 score was 52/52 on prompt 09b (model per that run's record); cheapest that passes wins |
| Plan note | Haiku 5.5 | — | Writing from confirmed fields |
| Evidence summary | Sonnet 5.5 | — | Must be right or silent |
| Guideline watch (Phase N) | as ADR-005 §6 | — | Not in this flow |

Models on the zero-retention path only (ADR-005 §5 records that the Fable tier is not eligible; not re-checked here).

### 7.3 Schema changes (`caseBuildSchema` / `PlanOutput`)

| Change | From | To | Why |
|---|---|---|---|
| `prepare[]` | `{ item, reason }` | `{ item, section, kind, basis: "note" \| "gas", evidence?, sourceId?, toolIds? }` with `section` and `kind` enumerated; `evidence` required when `basis = "note"`; `sourceId` (a Gas page or tool id from the grounding list) required when `basis = "gas"` | Provenance and placement; "no item without a reason" becomes checkable |
| `questions[]` | `{ field, question, options }` (4 fields) | `{ field, suggested?, evidence? }`; `field` enumerates every askable field; the device writes the wording and options | Wording standards and ACGME enumerations stay on the device |
| `acgme.*` | value + evidence | unchanged | — |
| `calculators[]`, `riskScores[]` | toolId + inputs | unchanged; add `forItem?` (index into `prepare`) | Chips on items |
| `literature[]` | in the same response | **removed from the build response**; separate endpoint | No citation can come from generation (D-09) |

The server keeps owning the prompt and schema (AI-CASE-BUILDER §2). A schema change is a new prompt version and needs
a golden-set run before deployment (D-09); the app accepts both versions during the transition (validator drops
unknown fields today, verify).

### 7.4 Prompt principles

1. The note is data in the user turn; instructions and Gas's lists are the cached prefix (existing, C-25).
2. "Fill only what is blank; quote the words; if not stated, leave it out": absence is a valid answer.
3. Enumerations only; ids only from the grounding list sent with the request.
4. Items are actions a CA-1 could do tonight, ≤ 14 words, verb first; considerations are `kind: "know"`.
5. No doses, no numbers computed, no citations, no vendor voice.
6. One request; no conversation; refusal and `stop_reason` checked before reading.

### 7.5 Cost per case

From ADR-005 §4 (prices as recorded there on 29 Nov 2026; not re-priced in this run): about **$0.004** per case on
Haiku 5.5, about **$0.07** on Sonnet 5.5. Target: mean ≤ **$0.02** per case with ≤ 10% escalations, so 60 cases a
month is about **$1.20** per resident, under the D-21 ceiling. The per-user and daily ceilings (C-22, L-25) stay.

### 7.6 Failure and offline

| Situation | Behaviour |
|---|---|
| Offline, no consent, not signed in, over budget | The rules-built case is complete in itself; a one-line note "Suggestions will arrive when online" only if consented |
| Request fails or times out (15 s) | Queue and retry on foreground (`buildQueue`, ≤ 5 attempts, ≤ 7 days: exists) |
| Validation drops everything | Keep the rules result; record the drop for the eval log; no user message |
| Result arrives after the resident edited the case | Resident values win; suggestions only fill what is still blank (existing merge rule; `ROADMAP.md` durable decision) |
| Result arrives after the case was logged | Discard field suggestions; offer to-do suggestions only if the case is not done |

## 8. Evals (D-09)

### 8.1 How the golden set grows

| Set | Today | Target | Contents |
|---|---|---|---|
| plan-golden | 52 | 120 | + 30 dictation-style (run-on, no punctuation), + 20 terse CA-3 notes, + 18 messy abbreviations and multi-procedure notes |
| first-detail | 24 | 40 | Three-word and one-line inputs |
| board | 42 lines | 60 | + mixed formats |
| de-identification | 252 spans | 300 | + staff-name keep cases, ages under and over 89 |
| **fresh held-out** | none that is untouched (the report says the "held-out" sets were used for tuning) | 30 per quarter | Written before any prompt or rule change, scored once, then retired into golden |
| to-do labels | none | 200 items | Section and kind labels on curated checklist items |
| tool expectations | none | 120 | Expected tool ids per golden plan |

All synthetic (D-07). Clinician approval of the set stays an owner item (E-08, GAS2-14).

### 8.2 Targets and release thresholds

| Output | Metric | Release threshold |
|---|---|---|
| Required ACGME fields (age band, ASA, anesthesia, attending, site) | Per-field agreement before confirmation | ≥ 95% each (GAS2-07) **and** wrong-fill ≤ 1% (a wrong value is worse than a question; count wrong and blank separately) |
| Category | Agreement | ≥ 95% |
| Setup match, weight, height | Agreement | ≥ 90% |
| Questions | Owed field → exactly one question | 100% (unit-tested invariant) |
| Questions | Unnecessary questions (field was stated in the note) | ≤ 2% of cases |
| Questions | "Suggested" first option correct | ≥ 90% |
| To-do, note items | Recall of items the note states | ≥ 90% |
| To-do, any model item | Has evidence in the text or a valid Gas `sourceId` | 100% (validator) |
| To-do sections / kind | Agreement with labels | ≥ 90% each |
| Tools | Expected tool shown / shown tool expected | ≥ 80% / ≥ 90% |
| De-identification | MRN and DOB recall; overall recall; false positives on clinical words | 100%; ≥ 99%; 0 on the board set |
| Citations | Resolve and match | 100% or the feature stays off |
| Cost | Mean per case | ≤ $0.02 |
| Latency | Suggestions p50 / p95 | ≤ 6 s / ≤ 15 s |

Rules for the harness: report every prompt version and model; never pool sets to hide a miss (existing rule);
E-23a (score the deployed prompt 12d) is a precondition for calling the current builder released; a new schema
version is scored on the fresh held-out set before it ships. No live model calls were made in this run (D-53).

## 9. Open points

- Whether "Just log it" should skip building the checklist to save a model call (default: build with rules only,
  request suggestions only if the case page is opened).
- CSE counting (D-02a) and caudal mapping (E-06g) affect the count line; the card shows "to confirm" until settled.
- The site list needs the ACGME program search (W-12); until then sites are learned from use.
