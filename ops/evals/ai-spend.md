# AI spend log (D-53)

Every evaluation or test call against the gas-dev workspace, appended by `expo/scripts/eval-ai.ts`. Prices from
ADR-005 §1 (per million tokens). The workspace limit is $20.

| Date (UTC) | Run | Model | Effort | Cases | Input | Cache read | Cache write | Output | Cost (USD) | Running total (USD) |
|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-09 17:33 | eval:ai plans 0–2 | claude-haiku-5-5 | low | 2 | 573 | 5442 | 5442 | 1937 | 0.0018 | 0.0018 |
| 2026-12-09 17:40 | eval:ai plans 0–51 | claude-haiku-5-5 | low | 52 | 11832 | 282984 | 0 | 31324 | 0.0197 | 0.0215 |
| 2026-12-09 17:47 | eval:ai plan-golden.json 0–51 | claude-haiku-5-5 | low | 52 | 11832 | 282984 | 0 | 30767 | 0.0194 | 0.0409 |
| 2026-12-09 17:48 | eval:ai plan-heldout.json 0–23 | claude-haiku-5-5 | low | 24 | 9424 | 130608 | 0 | 13082 | 0.0088 | 0.0497 |
| 2026-12-09 18:22 | eval:ai plan-golden.json 0–2 | claude-haiku-5-5 | low | 3 | 762 | 11364 | 5682 | 1569 | 0.0017 | 0.0514 |
| 2026-12-09 18:25 | eval:ai plan-golden.json 0–51 | claude-haiku-5-5 | low | 52 | 11832 | 295464 | 0 | 25741 | 0.0170 | 0.0684 |
| 2026-12-09 18:26 | eval:ai plan-heldout.json 0–23 | claude-haiku-5-5 | low | 24 | 9424 | 136368 | 0 | 9730 | 0.0072 | 0.0756 |
| 2026-12-09 21:16 | C-22b deploy probe (one call, proxy-added eval token) | claude-haiku-5-5 | low | 1 | 42 | 5682 | 0 | 205 | 0.0002 | 0.0758 |
| 2026-12-09 21:58 | C-22d probe: is the E-03e de-identifier deployed? (one call, proxy-added eval token; answer 200, so no) | claude-haiku-5-5 | low | 1 | n/a | n/a | n/a | n/a | 0.0002 (usage not captured; same prompt as the 21:16 probe) | 0.0760 |
| 2026-12-11 01:50 | 112th run: v7 deploy probe meant as a no-sign-in test; the proxy added the eval token, so it ran on the eval path (one call) | claude-haiku-5-5 | low | 1 | 47 | 0 | 5682 | 133 | 0.0008 | 0.0768 |
| 2026-12-11 04:49 | eval:ai plan-injection.json 0–9 | claude-haiku-5-5 | low | 10 | 3741 | 51138 | 5682 | 7510 | 0.0054 | 0.0822 |
| 2026-12-11 12:47 | eval:ai first-detail-golden.json 0–23 | claude-haiku-5-5 | low | 24 | 4687 | 130686 | 5682 | 11061 | 0.0080 | 0.0902 |
