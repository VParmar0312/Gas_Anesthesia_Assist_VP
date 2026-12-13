# Case flow today: how a case is created, prepared and logged

State on 13 Dec 2026 (`main` at 9b54c7a plus this pack). Taps and times come from `scripts/review-journeys.js`
(saved in `journeys.json`; web export, iPhone SE viewport, synthetic text, offline, so the **on-device rules** did all
reading and no model was called). "Human s" is a keystroke-level estimate (1.2 s per tap, 1.35 s think per step,
0.28 s per typed character); "app ms" is wall-clock in Chromium. Accuracy numbers are from `ops/evals/accuracy.md`
(rules revision 2026-12-12). Nothing here was measured on an iPhone.

## The shared spine

Every input ends in the same two records:

- **Case workspace record** (`gas:cases-workspace:v1`, id `case-<ts>`; `expo/content/caseWorkspace.ts`): title, day,
  setup id, checklist, prep items, notes, plan, ACGME draft, build history. Shown by `/case/[id]` →
  `expo/features/CaseWorkspace.tsx` (1066 lines: prep, checklist, sizing, risk, room, airway plan, ACGME fields,
  "Case done · log it").
- **Log entry** (`gas:acgme-cases:v1`, `caseId` G-XXXXX; `expo/content/acgme/caseModel.ts`, `quickLog.ts`,
  `rules.ts`), created by `expo/services/workspaceLog.ts saveToLog` or Quick Log; filed from `/file/[id]` (D-13: on the
  iPhone, the ACGME page in a background tab; `filed` only after read-back).

Identifiers: every free-text input passes `expo/utils/deidentify.ts` and, where text could leave the phone, the
review sheet `expo/features/DeidReview.tsx` ("Check for identifiers" → "Use this text") before it is stored or sent
(D-07). Eval: 252/252 identifier spans on the golden set, 27/27 held-out, 0 false positives on the board set.

**What the model does (case builder, D-53, D-57):** after the rules have filled a case, `expo/services/caseBuild.ts
buildInBackground` sends the **de-identified** text to the Supabase edge function `supabase/functions/case-build`
(Claude, server-side prompt and JSON schema from `expo/content/acgme/planOutput.ts planOutputSchema`, enumerations
taken from Gas's own lists so the model cannot invent a category, setup or calculator). Its answer is validated
(`expo/content/ai/caseBuild.ts validateCaseBuild`) and merged with the rules (`mergeWithRules`): the model fills only
what the rules left blank, every value carries the plan words it came from, and invalid values are dropped and
listed. It runs only if the feature is live (paste and dictation: live in TestFlight, D-57), provider facts are
verified (C-16), the resident consented to this disclosure version (`expo/content/aiConsent.ts canSend`, asked once
by `features/AiAsk.tsx`) and is signed in (C-06). Otherwise, or on any failure, the case keeps what the rules gave it
(E-25); pending builds retry (`services/buildQueue.ts`). Spend is metered per user and per day (default $10 project
ceiling, L-25). **Model accuracy:** the case builder scored 52/52 on every field of plan-golden and 24/24 on
plan-heldout when measured on prompt 2026-12-09b (`npm run eval:ai`, HANDOFF §3); the current prompt 2026-12-12d
(more tools in its list) was not re-measured, and the exact deployed builder has no published score (E-23a todo,
waits on owner authorization of live evaluation).

## 1. Paste a texted plan (`/paste-plan`)

| Step | Screen | Taps (cum.) | App ms |
|---|---|---|---|
| Open | Plan tab → "Paste a plan" | 1 | — |
| Paste | text field (153 characters synthetic plan) | 3 (paste counted as 2) | — |
| Identifiers | "Check for identifiers" → sheet: "Dr Attending, hidden as NAME. Tap to keep it." | 4 | 709 |
| Read | "Use this text" → plan card: anesthesia General + single-shot block "from GA, TAP block", ASA 2 "from ASA 2", procedure "from lap chole"; "Not in the plan; choose before adding": age band, site, attending, case day | 5 | 1108 |
| Start | "Start a case from this plan" (also "Add to tonight's board", "Open the setup") | 6 | 1230 |

**≈ 12.8 s human to the read plan, 15.3 s to Start.** In this run the page stayed on `/paste-plan` after Start with
four fields unchosen; whether it refuses or needed longer was not determined (ledger row Z-02a). Files:
`expo/app/paste-plan.tsx`, `content/acgme/parsePlan.ts` (rules), `planExtractors.ts`, `planOutput.ts
devicePlanOutput`, `planToCase.ts`, `content/caseWorkspace.ts startFromPlan`, `services/caseBuild.ts`.

**Rules accuracy, before resident confirmation** (target 95% ACGME fields, 90% setup/height/weight):

| Set | Anesthesia | Age band | ASA | Emergency | Category | Attending | Weight | Height | Setup |
|---|---|---|---|---|---|---|---|---|---|
| plan-golden (52) | **49/52 (94%, below)** | 52/52 | 52/52 | 52/52 | 52/52 | 52/52 | 52/52 | 52/52 | 52/52 |
| plan-heldout 1–4 (24 each) | 24/24 ×4 | 24/24 ×4 | 24/24 ×4 | 24/24 ×4 | 24/24 ×4 | 24/24 ×4 | 24/24 ×4 | 24/24 ×4 | 24/24 ×4 |

Caveat written in the report itself: these synthetic sets have been used for tuning, so "held-out" names the
original split, not independent validation.

## 2. Dictate (`/pre-chart`)

Screens: Plan → "Dictate a pre-chart" → the iOS keyboard microphone fills one field (on the web, the keyboard's own
mic) → de-identify → sorted into sections by spoken headings (past medical history, surgical history, meds,
allergies, social, family, prior anesthetics, airway, labs, plan; words before the first heading become the opening
line) → the plan section hands over to Paste a plan, prefilled, and continues as flow 1. Files: `expo/app/pre-chart.tsx`,
`content/acgme/preChart.ts` (on-device, sends nothing itself), `features/DeidReview.tsx`. **Not timed**: dictation
cannot be simulated honestly in Chromium. No separate accuracy set for heading sorting beyond `tests/pre-chart.test.ts`
(5 tests).

## 3. Tonight's board (`/board`)

| Step | Screen | Taps (cum.) | App ms |
|---|---|---|---|
| Open | Plan → "Tonight's board" | 1 | — |
| Paste | three synthetic board lines (99 characters) | 3 | — |
| Read | "Read the board" → per-line chips | 4 | 765 |
| Add | "Looks clean · add 3" → planned cards (ASA, age band, technique chips, attending, site, checklist link) | 5 | 1258 |
| Move | "Move to Plan" → first case page (checklist 0/24) | 6 | 1648 |

**≈ 15.3 s human for three cases.** Files: `expo/app/board.tsx`, `content/acgme/board.ts parseBoardLine` (also drops
a patient name written before an age), `boardAsa.ts`, `boardChecklists.ts`, `services/boardTransfer.ts moveToPlan,
logFromBoard`, `utils/deidentify.ts`. No model call on this path. Eval (`eval:board`): 42/42 and 41/41 lines.

## 4. One detail (`/case/new`, "Start a case")

| Step | Screen | Taps (cum.) | Chars | App ms |
|---|---|---|---|---|
| Start | Today → "Start a case (plan, checklist, log)" → sheet → type "Lap chole" → "When: Tomorrow" → "Start the case" | 4 | 9 | 1040 |
| Prepare | case page: "Before the case (4 to do)", checklist 0/24 (Jaffe 6e 7.7, Barash 9e ch 44) → tick 3 | 7 | 9 | 1808 |
| ACGME | "ASA: 2" → type attending → **Save** → type site → **Save** | 12 | 27 | 2524 |
| Done | "Case done · log it" → logged; still owed: anesthesia type, age band | 13 | 27 | 2904 |

**13 taps, 27 characters, ≈ 40.7 s human.** Files: `expo/app/case/new.tsx`, `content/firstDetail.ts
firstDetailBuildText` (two de-identifiers; kept staff names stay so the attending can be suggested),
`content/acgme/board.ts`, `content/caseWorkspace.ts`, `content/caseChecklists.ts`, `features/CaseWorkspace.tsx`,
`services/workspaceLog.ts`. The model is called here too (E-33h) when consented and signed in.

Accuracy, first-detail golden set (24 lines; height and weight not extracted on this path; ASA and emergency get no
automatic credit for resident confirmation): anesthesia **22/24 below**, ASA **20/24 below**, emergency **22/24
below**, category 23/24 meets. `eval:first-detail` (rules plus case builder filling blanks, measured at E-33h): every
field right on 8 of 21 lines with rules alone, 17 of 21 with the builder; this run's offline rules-only check: 14/21.

Findings from this walk (rows Z-02b, Z-02c): a typed attending or site is **lost unless its own Save is tapped**
(`features/CaseWorkspace.tsx TypedField`); "Case done · log it" with text in the field logs it as owed. A detail
that names an age and an attending loses both to the de-identifier, so the attending stays owed.

## 5. Manual (Log tab, Quick Log)

| Step | Screen | Taps | Chars | App ms | Human s |
|---|---|---|---|---|---|
| First case | Today → "Log a case" → template "Labor epidural" → type Site and Attending once → "Save case" → "Saved G-xxxxx", File now / Undo / Save as template | 5 | 18 | 1160 | 17.8 |
| Next case | Today → "Repeat last · …" → "Save case" | 2 | 0 | 1218 | 5.1 |
| Repeat, press and hold | Today → hold "Repeat last" | 1 hold | 0 | 945 | 2.6 |
| File | Log → "File ready cases on ACGME (1)" → `/file/G-xxxxx` | 1 | 0 | 132 | 2.6 |

Files: `expo/features/QuickLog.tsx` (676 lines), `features/CaseEditorSheet.tsx`, `features/TechniqueChips.tsx`,
`content/acgme/quickLog.ts`, `rules.ts`, `learnedSite.ts`, `content/rotations.ts` (rotation defaults),
`app/(tabs)/log/index.tsx`. No model. Other manual-adjacent inputs: CSV/paste import (`features/CaseImport.tsx`,
`content/acgme/caseImport.ts`), the Siri inbox (`features/SiriInbox.tsx`, `services/siriBridge.ts`; device-only,
not measured), and the long plan form (`app/case-plan.tsx`, 520 lines).

## Gaps a planner should know

- No input path has been timed on an iPhone or by a real resident (no testers, L-12).
- The current case-builder prompt (2026-12-12d) is not re-measured and the deployed builder has no published score
  (E-23a); the citation check (E-22) is unmeasured.
- Four rules-path fields are below target (plan anesthesia 49/52; first-detail anesthesia, ASA, emergency).
- Filing (match card → Submit → read-back) can only be measured on a device with an ACGME account (D-13).
