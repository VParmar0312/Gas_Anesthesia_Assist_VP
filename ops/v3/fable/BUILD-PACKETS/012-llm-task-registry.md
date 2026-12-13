# Packet 012 · Model task registry and case-build schema v2

| | |
|---|---|
| **Phase** | 2.x |
| **Size** | M (S = 1 session, M = 2, L = 3) |
| **Recommended model tier** | Opus-class. Schema and prompt changes need the eval discipline. |

## Goal
One guarded client runs every model task; case-build returns placed, provenanced to-do items.

## Why
07 A7; 05 §7.3.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md
- ops/v3/fable/05-CASE-FLOW-SPEC.md §7, §8
- expo/content/ai/caseBuild.ts, expo/services/caseBuild.ts, buildQueue.ts
- supabase/functions/case-build and _shared (generated files)
- expo/scripts/eval-ai.ts, gen-case-build.ts
- ops/adr/ADR-005-ai-features-budget.md §3

## Spec
`services/llm/` registry `{ task, schemaVersion, promptVersion, validate, merge, evalSet, maxUsd }`; `run(task, input)` enforces consent, de-identification recheck, queue, metering, and refuses a prompt version with no eval record. Schema v2 per 05 §7.3; validator accepts v1 and v2. Literature leaves the build response. Use the Supabase and claude-api skills for current API facts; do not answer from memory.

## Files to create or change
- expo/services/llm/*
- expo/content/ai/caseBuild.ts
- supabase/functions/*
- ops/evals/*

## Acceptance tests and evidence required
- Offline: all validator and merge tests pass for v1 and v2 fixtures.
- With the owner's go-ahead (09 question 5): golden and fresh held-out runs recorded per model in ops/evals/, within the dollar cap; required fields ≥ 95%, wrong-fill ≤ 1%, every model item has evidence or a valid source id.
- No deployment of v2 without that record.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger row records before and after numbers and the commits.

## Decisions it must respect
- D-09, D-53, D-07, D-51
- gas-prod untouched
- Synthetic data only; no patient identifiers anywhere; no clinical value changed.
