# Supabase (backend, D-15)

Projects (owner's account, C-02): `gas-dev` (ref `ahcrfvhhxblbvpfqkjov`) and `gas-prod` (ref `jglsmskaeioeqpwlpmmf`).
Sessions deploy to `gas-dev` only; `gas-prod` changes only at the owner's word.

| Path | What it is |
|---|---|
| `functions/case-build/` | E-33c: de-identified plan in, Claude case build out (deploy with JWT verification off; the function checks its own token) |
| `functions/_shared/request.ts` | The function's input checks and request body (hand-written, tested from `expo/tests/case-build-server.test.ts`) |
| `functions/_shared/caseBuild.json`, `deidentify.ts`, `clinicalWords.ts` | Generated from `expo/` by `npm run gen:case-build`; never edit |

Secrets (dashboard, Edge Functions > Secrets; never in this repository): `ANTHROPIC_API_KEY` on each project, from
that project's Anthropic workspace; `GAS_EVAL_TOKEN` on `gas-dev` only, also saved as the cloud environment's network
secret for `ahcrfvhhxblbvpfqkjov.supabase.co` (header `x-gas-eval-token`).
