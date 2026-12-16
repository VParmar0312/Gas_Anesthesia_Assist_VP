# ADR-006: LLM evaluation harness: keep the in-repo harness, adapt six ideas

**Status:** proposed, 16 December 2026 (ledger row P-09). **Must hold:** D-07 (de-identify on the device first; no PHI
to any model), D-09 (golden set of at least 50 synthetic plans, per-field accuracy before release), D-53 (gas-dev
workspace, every evaluation run capped in dollars and logged in `ops/evals/ai-spend.md`), ADR-002, ADR-005 §3 and §5,
studio rules §6 (no identifiers in prompts sent to an LLM) and §7 (scripts are standard-library Python or Node).

## 1. Question

P-09 asks whether the DeepEval plugin's skills should replace, change or leave alone Gas's own evaluation harness
(`npm run eval:plans`, `eval:ai`, `eval:deid`, the plan and spoken-case golden sets).

## 2. What could be checked about DeepEval, and what could not

| Fact | Source | Verified |
|---|---|---|
| The studio lists DeepEval (Confident AI) as a directory plugin with 3 skills: evaluations, tracing, datasets, "for Gas LLM features (D-09 golden sets)" | studio-hq `standards/CLAUDE-PLUGINS.md` §3 | Yes (the studio's own record) |
| The plugin is not available in Gas sessions | ledger P-01 (blocked on owner step HQ-11); this session's skill list has no DeepEval skill | Yes, 16 Dec 2026 |
| The `deepeval` package is installed locally | `pip show deepeval`: "Package(s) not found" | Not installed, so its documentation could not be read |
| Its metrics, which of them call an LLM judge, its language and runtime, whether it uploads results to a hosted service, its licence | none available in this session | **Not verified** |

So this memo cannot compare Gas's harness with DeepEval feature by feature. It decides from what Gas's harness does
today, the rules any evaluation tool must keep, and the gaps measured below. §6 says when to look again.

## 3. What the current harness measures (run 16 December 2026, offline, no network)

All numbers from a copy of `main` at rules version `rules-2026-12-16a`, case-builder prompt `case-build-2026-12-16a`.

| Command | Set | Result |
|---|---|---|
| `npm run eval:plans` | plan-golden.json (52: 32 normal, 10 boundary, 5 invalid, 5 out of scope) | anesthesia 51/52, every other field 52/52; only miss #19 (ECT names no technique, by design) |
| `npm run eval:plans -- plan-heldout.json` | 24 | 24/24 on all 9 fields |
| same, plan-heldout2/3/4.json | 24 each | 24/24 on all 9 fields |
| same, `../../content/evals/fresh-2026-q4.json` (S-021, hashed before scoring) | 30 | setup 28/30, every other field 30/30 (#14 two hernia candidates, #20 colectomy read as laparoscopic bowel resection) |
| same, plan-injection.json | 10 | anesthesia 9/10, emergency 9/10 (the plan's own words, by design, E-11) |
| `npm run eval:first-detail` | first-detail-golden.json (24, board rules) | anesthesia 22, ASA 20, emergency 22, other fields 24 of 24 |
| `npm run eval:deid` | deid-golden.json | recall 252/252, false positives 0 |
| `npm run eval:board` | board-golden.json | identifiers removed 42/42, procedure words kept 41/41 |
| spoken-golden.test.ts parser (no CLI; counted with a scratch script) | spoken-cases.json (55) | anesthesia 53, age band 55, ASA 55, emergency 55, category 55 |
| Model path, last runs (`ops/evals/ai-spend.md`, ledger E-33d/f/h, E-11) | golden 52, held-out 24, injection 10, first-detail 24 | golden 52/52 every field (prompt 2026-12-09b); held-out 24/24; injected markers 0/8 raw, 0/8 kept; first detail 17/21 normal lines every field right. Total spend to date $0.0902 of the $20 limit |

What the harness does well, with where it lives:

- **Field-level exact match** with stated tolerances (weight 0.1 kg, height 0.5 cm, anesthesia as an unordered set,
  setup only when it is the single answer): `expo/content/acgme/planEval.ts` `fieldCorrect`. Every report names the
  extractor and its version (`planExtractors.ts` `RULES_VERSION`; `eval-ai.ts` model, effort, prompt version).
- **Floors in the test suite:** `tests/plan-golden.test.ts`, `spoken-golden.test.ts`, `deid-golden.test.ts`,
  `fresh-eval.test.ts` fail `npm test` if any field drops below its first measurement.
- **Held-out discipline, written down:** each plan-heldout set records its one first run and says when it stopped
  being held out because rules were tuned on it. `fresh-2026-q4.json` is hashed (sha256 `bdc436b3…`) before its only
  scoring run and a test checks the hash, so labels cannot move after scoring.
- **Labels before change:** golden and held-out answers are written before the extractor runs on them; corrections
  after a first run are recorded in the test comment and the ledger (e.g. E-06g, E-33h #19).
- **Grounding checked by code, not by a judge:** `validateCaseBuild` drops a model value whose evidence is not in the
  plan, an unknown id, an out-of-range number or identifier-like text, and `eval:ai` counts every drop by reason.
- **Injection check:** `forbidden` markers are searched in the raw and the validated answer (E-11).
- **Replay:** `eval:ai --save` keeps raw answers outside the repository; `--replay` re-scores them with today's
  validation and merge at no cost, and refuses answers from another fixture.
- **Cost cap and prompt identity:** `--max-usd` (default $1.00) stops before a call once reached; every run appends a
  row to `ops/evals/ai-spend.md`; the run stops if the deployed prompt fingerprint differs from the repository's;
  an early stop marks the run INCOMPLETE and exits non-zero (S-034e); evaluation calls count against the daily
  ceiling (C-31a, `tests/eval-ceiling.test.ts`).
- **Privacy:** `eval:ai` sends `p.clean` (the de-identified text), never the raw fixture, and only to the gas-dev
  Edge Function under zero data retention (D-57, D-67).

## 4. Gaps (measured 16 December 2026)

| # | Gap | Evidence | Suggested row |
|---|---|---|---|
| G1 | Only the 9 ACGME/plan fields are scored. The case build's `prepare`, `calculators`, `attendingPrefs` and `questions` (D-53's "one customized checklist") have no metric for usefulness or correctness; empty questions were counted by hand once (E-33f: 6 of 76) | `content/ai/caseBuild.ts:464` returns six parts; `buildPrediction` maps only fields | P-09a |
| G2 | No per-prompt-version score record. Scores live in ledger prose; `ai-spend.md` logs cost, not accuracy. The last `eval:ai` row is 11 Dec 2026; the prompt version is now `case-build-2026-12-16a`. Whether the prompt text changed since the last scored run was not checked here | `ops/evals/ai-spend.md`; `caseBuild.ts:31` | P-09b |
| G3 | Reports are text only (`formatReport`), so two versions cannot be diffed by a script and no gate compares model runs | `planEval.ts` `formatReport` | P-09b |
| G4 | The spoken-case set (55) has no CLI report, is not in `eval:accuracy`, and cannot be fed to `eval:ai` (no `kind`, `staff`, `setupId`, weight, height, attending keys), so the dictation path's model output is unmeasured although dictation is live (E-33i) | `spoken-cases.json` keys: text, anesthesia, ageBand, asa, emergency, category | P-09c |
| G5 | The model path has never been scored on the only untouched set (fresh-2026-q4); every plan-heldout set has been tuned on | `ai-spend.md` has no fresh row; `plan-golden.test.ts` comments | P-09d |
| G6 | Sample sizes cannot show the 95% target on their own. Wilson 95% lower bound: 24/24 → 86.2%, 30/30 → 88.6%, 52/52 → 93.1%, 51/52 → 89.9%; 73 of 73 is the smallest perfect run whose bound reaches 95%. Reports show counts and percentages only | computed 16 Dec 2026 (Wilson score interval, z = 1.96) | P-09e |
| G7 | The committed `ops/evals/accuracy.md` is stale: it says plan-golden anesthesia 49/52 "Below" at rules-2026-12-12; the generator now gives 51/52 "Meets" at rules-2026-12-16a. `ops/OWNER-REVIEW.md` GAS2-07 still quotes 49/52 | `diff ops/evals/accuracy.md <(npm run --silent eval:accuracy)` | P-09f |

Not gaps: faithfulness to the plan is checked deterministically by the grounding validator (stronger than a judge for
extraction); injection and refusal have their own set; cost and spend are capped and logged.

## 5. Privacy if an LLM-judge metric were used

Any metric that asks a model to grade an answer sends the plan text and the answer to that model's provider.

- The plan fixtures are synthetic and contain only listed synthetic attending names; the de-identification fixtures
  (`deid-*.json`) are built to contain identifier-shaped text and must never be sent to any model or service.
- Only `fresh-2026-q4.json` has a test that runs the de-identifier over every case (S-021). The other sets do not.
- Allowed path, if a judge is ever adopted: the de-identified text only (as `eval:ai` sends today), to the gas-dev
  Anthropic workspace only (zero data retention, D-57/D-67), under `--max-usd` and logged in `ai-spend.md`. Not to a
  third-party evaluation service or hosted dashboard; whether DeepEval sends anything to one by default is not verified.
- Before any set leaves the device: a test that the set passes the de-identifier with no finding except its listed
  synthetic staff, as S-021 does.

## 6. Decision

**Keep** the in-repo harness. **Adapt** six ideas as rows P-09a–P-09f, all deterministic and offline except two capped
model runs. **Do not adopt** DeepEval now, because:

1. Nothing about it could be verified in this session (plugin absent, package not installed).
2. The outputs Gas measures today are closed-schema extraction, where exact match plus the grounding validator is the
   right metric and needs no judge.
3. A third-party evaluation dependency would need its own privacy review (§5); a Python one would also sit outside
   studio rule §7 (standard-library scripts) and add a second toolchain.

**Revisit** when both hold: P-01 is done (the skills can be read), and Gas ships a free-text LLM output (plan note,
preparation prose, literature summary; ADR-005 §2) for which exact match does not work. A judge pilot then needs: the
§5 path, a judge-agreement check against human labels on at least 30 items before its scores count, and a dollar cap.

## 7. Next steps and cost

| Row | Work | Cost |
|---|---|---|
| P-09f | Regenerate `ops/evals/accuracy.md`, correct GAS2-07's quoted number; add a test that the committed report equals the generator output | under 1 hour; $0 |
| P-09b | `--json` on `eval:plans` and `eval:ai` (scores and misses by index only, no plan text); store one result file per set and version under `ops/evals/results/`; a compare script that fails on any field drop | 1 session; $0 |
| P-09e | Wilson lower bound beside each count in `formatReport` and `accuracy.md` | under 1 hour; $0 |
| P-09c | Adapter so spoken-cases.json runs through `eval:plans` and `eval:ai`; add to `eval:accuracy`; then a fresh spoken held-out set labelled and hashed before scoring | 1 session; one capped run, about $0.02 at the 52-plan rate in `ai-spend.md` |
| P-09d | One `eval:ai` run of the current prompt on fresh-2026-q4 (30) and plan-golden (52), recorded as P-09b result files | about $0.03; `--max-usd 0.10` |
| P-09a | Label expected prepare and calculator ids on 20–30 golden plans before running; score precision and recall of suggested ids and count empty questions automatically | 1–2 sessions; one capped run, about $0.02 |
