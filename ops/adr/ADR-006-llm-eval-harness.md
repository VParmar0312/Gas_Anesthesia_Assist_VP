# ADR-006: How Gas measures its AI

**Status:** written 16 December 2026 (row P-09), shortened 31 December 2026. Must hold: D-07, D-09, D-53, ADR-002, ADR-005 sections 3 and 5.

## 4. What was missing on 16 December 2026

| # | Gap | State |
|---|---|---|
| G1 | Only the 9 plan fields are scored; the preparation, calculators, preferences and questions are not | open, P-09a |
| G2 | No record of scores per prompt version | built, P-09b: `ops/evals/results/` |
| G3 | Reports were text, so two versions could not be compared by a script | built, P-09b: `expo/scripts/eval-compare.ts` |
| G4 | The spoken cases (55) do not run through the model | open, P-09c |
| G5 | The model was never scored on `fresh-2026-q4`, the only set nothing was tuned on | open, P-09d |
| G6 | Small sets cannot prove 95%: 24 of 24 has a lower bound of 86.2%, 52 of 52 of 93.1% (Wilson, z = 1.96); it takes 73 of 73 | built, P-09e: the bound stands beside each count |
| G7 | The committed accuracy report had drifted from the code | built, P-09f: `accuracy-report.test.ts` |

What the harness does: exact match per field with stated tolerances; floors in the test suite; answers written before the first run; the fresh set
hashed before its only scoring; values without evidence in the plan dropped by code and counted; injected markers searched in the raw answer;
`--replay` at no cost; `--max-usd` (1 dollar by default) and a line per run in `ops/evals/ai-spend.md`.

## 5. Privacy, if a model ever grades answers

Only the cleaned text, only to the gas-dev Anthropic workspace (zero data retention), under `--max-usd`, logged. Never to an evaluation service or a hosted
dashboard. The `deid-*.json` sets hold text shaped like identifiers and never go to any model. Before a set leaves the Mac, a test shows that the
cleaner finds nothing in it but its listed invented staff (as S-021 does).

## 6. Decision

**Keep the harness in this repository. Do not take DeepEval.** Its plugin and documentation could not be read; the answers measured are fields with one right value,
where exact match is the right measure; and a second toolchain would need its own privacy review.

**Look again** when Gas ships free text written by a model (a plan note, a summary of literature; the short plan of D-160 may be the first). A model as
judge then needs the path of section 5, a check against human labels on at least 30 items before its scores count, and a cap in dollars.
