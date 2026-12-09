# AI spend log (D-53)

Every evaluation or test call against the gas-dev workspace, appended by `expo/scripts/eval-ai.ts`. Prices from
ADR-005 §1 (per million tokens). The workspace limit is $20.

| Date (UTC) | Run | Model | Effort | Cases | Input | Cache read | Cache write | Output | Cost (USD) | Running total (USD) |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-09 17:33 | eval:ai plans 0–2 | claude-haiku-5-5 | low | 2 | 573 | 5442 | 5442 | 1937 | 0.0018 | 0.0018 |
| 2026-12-09 17:40 | eval:ai plans 0–51 | claude-haiku-5-5 | low | 52 | 11832 | 282984 | 0 | 31324 | 0.0197 | 0.0215 |
| 2026-12-09 17:47 | eval:ai plan-golden.json 0–51 | claude-haiku-5-5 | low | 52 | 11832 | 282984 | 0 | 30767 | 0.0194 | 0.0409 |
| 2026-12-09 17:48 | eval:ai plan-heldout.json 0–23 | claude-haiku-5-5 | low | 24 | 9424 | 130608 | 0 | 13082 | 0.0088 | 0.0497 |
