# Paste-to-plan: specification and output schema (E-01)

**Written:** 5 December 2026 (fiftieth run). **Binds:** D-07 and ADR-002 (de-identify on the device first; nothing
identifying is kept or sent), D-09 (golden set and measured accuracy before release), D-13 (the resident taps Submit;
filed only after read-back), D-14 (Gas's own tested arithmetic, formulas shown), D-16 and D-22 (Claude for
structuring; improve the plan only when appropriate), ADR-005 (routing and budget), GAS2-07 (release thresholds,
proposed). **Schema:** `expo/content/acgme/planOutput.ts` (types and the JSON Schema given to the model);
**golden set and harness:** E-07, E-09 (`npm run eval:plans`).

## 1. The flow

1. The resident pastes or dictates the plan they would text their attending ("67M lap chole, GETA, ASA 3, OSA on
   CPAP, Dr. Patel").
2. **On the device:** de-identify (`utils/deidentify.ts`), show the review screen (original vs de-identified, E-04),
   then run the rules (E-06, `parsePlan.ts`). Everything below marked *device* works offline and with model features
   off or out of budget (ADR-005 §4).
3. **Only with consent (E-05) and only the accepted de-identified text:** the proxy (C-21) sends it to Claude with the
   schema in §3 as a structured output. The model never sees the original text, the resident's name or any staff
   name other than the attending names the resident chose to share.
4. Gas merges the two: a rules value the resident has not changed wins over a model value for the same ACGME field
   unless the rules left it out; disagreements become clarifying questions, never silent picks.
5. The resident confirms. The ACGME draft goes to the filing queue (the Submit tap is still theirs, D-13); the private
   log, checklist and to-do are saved on the device.

## 2. The six outputs

| # | Output | Device (rules, offline) | Model (Claude via proxy) | Never from the model |
|---|---|---|---|---|
| 1 | **ACGME draft** (`acgme`) | Anesthesia types, age band, ASA, emergency, category, difficult airway, airway, access, monitoring, attending (from the resident's list) | Fields the rules left out; mapping free wording to `rules.v1` categories | ACGME definitions and counting rules (`rules.v1`), the Submit tap |
| 2 | **Private log entry** (`log`) | Procedure label and setup match (455 setups), weight, height | A short procedure label in the resident's words; private tags | Any identifier; the note leaves out PMH details that could identify |
| 3 | **Preparation checklist and to-do** (`prepare`) | The matched setup's room section, MS MAIDS room items by case type (M-02), the block suggestions for that surgery (M-05) | To-do items tied to the plan (for example "CPAP machine for PACU"), each naming its reason | An item with no reason; anything not in Gas's content or the plan |
| 4 | **Pre-filled calculators** (`calculators`) | Weight and height into weight-based tools (`body`, `local-max`, `block-plan` and others) | Which Gas tools apply and which inputs the plan supplies | The arithmetic: Gas's tested functions compute every number (D-14) |
| 5 | **Risk scores** (`riskScores`) | Inputs the rules can read (age band, ASA) | Which Gas scores apply (RCRI, Apfel, STOP-Bang, DASI, PERISCOPE) and the inputs the plan states; missing inputs listed | A score value; an input the plan does not state |
| 6 | **Literature** (`literature`) | — | 2–5 guidelines or papers relevant to the case, each with a PMID or DOI the proxy fetched from PubMed (E-21, E-22) | A citation that did not come from the search; if the search fails, the output says so (D-09) |

Plus **clarifying questions** (`questions`, E-27): for each ambiguous or missing required field, 2–5 options and
"Other", never a guess.

## 3. Output schema

`PlanOutput` in `expo/content/acgme/planOutput.ts`; `planOutputSchema` is the same structure as JSON Schema for
`output_config.format`. Rules:

- Enumerations come from Gas's own lists (`caseModel.ts`: anesthesia types, age bands, procedure categories;
  `caseSetups` ids; tool ids), so a model cannot invent a category, setup or calculator.
- Every model value carries `evidence`: the words of the de-identified plan it came from. A value without evidence is
  dropped.
- No field for a patient identifier exists anywhere in the schema (a test checks the property names).
- Calculator and score inputs are named inputs, never results.

## 4. Release gates

- Per-field accuracy on the golden set (E-07, at least 50 plans) at or above GAS2-07 once the owner confirms it
  (proposed: 95% per ACGME field, 90% for the others), reported by the harness for each model and prompt version
  (E-09, E-31). The rules baseline is the floor every model must beat.
- De-identification recall on E-03 before any network call ships.
- Citation validity 100% (every PMID resolves; E-22).

## 5. Open points

- How a caudal is logged in ACGME (TESTFLIGHT-REVIEW 108) decides one mapping in output 1.
- GAS2-07 thresholds are proposed, not decided (`ops/OWNER-REVIEW.md`).
