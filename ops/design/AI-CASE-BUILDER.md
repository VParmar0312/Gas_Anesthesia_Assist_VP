# AI case builder: any input becomes one complete case (E-33)

**Written:** 9 December 2026 (96th run), from the owner's message of the same day (D-53). **Binds:** D-07 and ADR-002
(de-identify on the device before any network call), D-09 (golden set and measured accuracy before release), D-13
(the resident taps Submit; filed only after read-back), D-14 (Gas's own arithmetic), D-16 and D-51 (Claude in the
background, "Suggested" marker, no model names on everyday screens), D-21 and ADR-005 (routing and budget),
PASTE-TO-PLAN.md (the six outputs; this note extends it to every input), CASE-WORKSPACE.md (the case record).

## 1. What the owner asked for

Whatever the resident gives Gas first, a pasted plan, a dictated plan, a dictated pre-chart or a plan typed into the
plan form, Gas should, in one pass:

1. fill the case log and the ACGME draft so that filing is one tap (File now, D-49);
2. propose updates to the attending's profile from what the plan says the attending wants (the resident confirms);
3. build one checklist for the case that pulls in Gas's own setups, calculators (pre-filled), risk scores, tools and
   attending preferences, with anything else that helps;
4. do all of it with as little spend as possible: the development workspace has $20 in total.

## 2. One request per input

| Step | Where | What happens |
|---|---|---|
| 1 | Device | De-identify (`utils/deidentify.ts`), review screen (E-04), consent check (E-05) |
| 2 | Device | Rules pass (`parsePlanText`, E-06): ACGME fields, weight, height, setup match. Works offline and out of budget |
| 3 | Device | Grounding (E-32): the setup candidates for this text (rules match first, then title and alias search), the attending's saved preferences, the resident's attending list |
| 4 | Server (C-14) | Rechecks de-identification and size, assembles the request from the server's own prompt and schema (`supabase/functions/_shared/caseBuild.json`, generated from the app content), routes the model (C-23), meters spend (C-22), never logs the body (C-15) |
| 5 | Model | Structured output (`output_config.format`, the `caseBuild` schema): ACGME fields, procedure label and setups, checklist items, tool inputs, risk-score inputs, attending-preference proposals, clarifying questions. Every value quotes the words it came from |
| 6 | Device | Validate (drop anything without its words in the text, any unknown setup, tool or field, any value out of a field's range, any text the de-identifier flags), merge with the rules (rules win; a disagreement becomes a question), apply to the case with the "Suggested" marker and one undo |

The client never sends a prompt: it sends the de-identified text, the input kind, candidate setup ids, the
attending names and preferences, and the rules' fields. The server owns the instructions and the schema, so the key
cannot be used for anything else.

## 3. What never comes from the model

ACGME definitions and counting rules (`rules.v1`); any number Gas computes (doses, sizes, scores: the model only
names inputs the text states); a setup, tool or field Gas does not have; a citation; the Submit tap; a saved attending
preference (proposals only, the resident confirms, F-09a).

## 4. Spending the $20 (development)

| Use | Model | Estimate |
|---|---|---|
| Smoke test (3 golden plans) | Haiku 5.5, effort low | under $0.01 |
| Golden set, 52 plans | Haiku 5.5, effort low | about $0.05–0.10 |
| Golden set, 52 plans | Sonnet 5.5, effort low | about $1.50 |
| Opus 5.5 | only for cases Sonnet fails twice (E-31) | measured, not assumed |

The evaluation script stops before it passes a dollar cap (`--max-usd`, default 1.00), prices tokens with ADR-005 §1,
and appends every run to `ops/evals/ai-spend.md`, so the running total is always known. The shared instructions and
catalog sit first in the request and carry `cache_control`, so repeated cases read them from cache (C-25).

## 5. Rows

E-33 (this design), E-33a (request, schema, validation and merge, on the device), E-33b (apply to the case with
"Suggested" and undo), E-33c (server function source and generated shared files), E-33d (evaluation with a dollar
cap and spend log), E-33e (the input screens call it: paste, dictation, pre-chart, plan form), C-29 (key hygiene: the
key pasted in chat on 9 Dec 2026 is revoked and replaced through the credential form).
