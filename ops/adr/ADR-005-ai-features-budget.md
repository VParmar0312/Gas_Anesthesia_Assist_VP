# ADR-005: AI features, model routing, budgets and the evidence scale

**Status:** proposed 29 November 2026 from owner decisions D-16 and D-21–D-24; the numbers in §4 and §6 are
**estimates** until rows E-26, E-31 and N-10 measure them. **Must hold:** ADR-002 (de-identify on the device first; no
PHI to any model; no content logs), D-09 (golden set before release), GAS2-07 thresholds, CLINICAL-CONTENT §2 and §9.

## 1. Prices used

Anthropic API standard rates from claude.com/pricing, opened 29 November 2026 (per million tokens; Haiku rates for
prompts of 100K tokens or fewer). Batch processing is 50% off; web search is $10 per 1,000 searches.

| Model | Input | Output | Cache read | Cache write (5 min) |
|---|---|---|---|---|
| Claude Haiku 5.5 (`claude-haiku-5-5`) | $0.10 | $0.50 | $0.01 | $0.125 |
| Claude Sonnet 5.5 (`claude-sonnet-5-5`) | $2 | $10 | $0.10 | $2.50 |
| Claude Opus 5.5 (`claude-opus-5-5`) | $4 | $20 | $0.20 | $5 |

Thinking tokens bill as output. Prompt caches are shared across requests in the same workspace when the prefix is
byte-identical, so the shared instructions are written to the cache once per five minutes, not once per user.

## 2. The resident-facing features (D-22)

| Feature | Ledger rows | What the model does | What never comes from the model |
|---|---|---|---|
| Plan → ACGME log | E-06b, E-12, E-13 | Maps the de-identified plan onto `rules.v1` categories and the case model | ACGME category definitions and counting rules (from `rules.v1`); the Submit tap |
| Clarifying questions | E-27 | Returns 2–5 options plus "Other" for each ambiguous or missing field | A guessed ACGME field |
| Preparation page and to-do | E-14–E-18, E-30 | Picks the relevant Gas calculators, values, checklist items and attending preferences, and pre-fills inputs | The arithmetic (Gas's tested functions do it, D-14 formulas shown) |
| Attending preference updates | F-09a | Proposes profile changes from the plan; PHI and tone checks run first | Publishing without the resident's confirmation |
| Plan improvement | E-29 | Suggests an addition only when a rule fires (missing element, guideline conflict, attending preference), with its source | Unprompted rewrites; a suggestion without a citation |
| Anesthetic plan note | E-28 | Writes a structured note from the confirmed fields | Anything the resident has not confirmed |
| Literature | E-21 | Summarises abstracts the proxy fetched from PubMed | A citation (PMIDs come from PubMed, never from generation; E-22) |

## 3. Model routing (starting point; E-31 decides)

**D-160 (31 December 2026) overrides this table for two tasks:** the case page goes to Claude Opus, plans to Sonnet or Opus, each with a rewritten
prompt. Unit C5.8 builds it, measures it before release (D-09), looks up the prices again and rewrites section 1 and the costs of section 4. The
limits of D-21 stand. Until then the server runs the routes below.

The router lives on the server (C-23), so a model change needs no app release.

| Task | Start on | Effort | Escalate to | Why |
|---|---|---|---|---|
| Plan → ACGME log, extended log | Sonnet 5.5 (Haiku 5.5 tried in E-31 once grounded, E-32) | low | Opus 5.5 when schema validation fails twice or the case is complex (for example cardiac on bypass, age under 1 year) | Mapping onto a fixed schema with the categories in the request |
| Preparation page, to-do, plan improvement | Sonnet 5.5 | medium | Opus 5.5 for flagged cases | Clinical selection over retrieved content; must be right or silent |
| Plan note | Sonnet 5.5 | low | — | Writing from confirmed fields |
| Clarifying questions, attending updates, literature summaries | Haiku 5.5 | low | Sonnet 5.5 | Short extraction and classification |
| Guideline-watch triage | Haiku 5.5, Batch | low | — | Relevance sorting |
| Guideline-watch analysis | Opus 5.5, Batch | high | — | Accuracy matters more than cost; not time-critical |

E-31 runs every output on all three models at low and medium effort against the golden set; the cheapest model that
meets the GAS2-07 thresholds is used. The owner's expectation that a cheaper model will do once Gas's content is in the
database (D-22) is plausible for the extraction tasks; it is tested, not assumed.

Request rules: structured outputs (`output_config.format`) for every schema; pasted text goes in the user turn as data,
never in the system prompt; check `stop_reason` (including `refusal`) before reading content; shared instructions and
content context first so they cache (C-25); no message threads (not eligible for zero data retention); `max_tokens`
capped per task.

## 4. Per-user cost (D-21: $5–15 per user per month)

**Assumptions** (stated so they can be corrected): per case, one plan call (12,000 cached + 4,000 new input tokens,
3,000 output), a clarifying round in half of cases (12,000 cached + 2,000 new, 500 out), one plan note (4,000 cached +
3,000 new, 1,500 out), an attending update in 30% (3,000 cached + 2,000 new, 400 out), a literature summary in 30%
(3,000 new, 600 out). A typical resident logs about 30 cases a month (ADR-003 §1); a heavy month is 60.

| Routing | Per case | 30 cases | 60 cases |
|---|---|---|---|
| Everything on Haiku 5.5 | $0.004 | $0.11 | $0.22 |
| Everything on Sonnet 5.5 | $0.072 | $2.15 | $4.31 |
| Everything on Opus 5.5 | $0.144 | $4.31 | $8.61 |
| §3 routing (Sonnet for plan and note, Haiku for the rest, Opus on 10% of plans) | $0.069 | $2.07 | $4.14 |
| §3 routing if E-31 moves the plan call to Haiku 5.5 | $0.032 | $0.96 | $1.91 |

Add about $0.50 a month for ad-hoc in-app requests (voice commands, questions on an entry).

**Enforcement (C-22):** the proxy keeps tokens and dollars per user per month at the §1 prices. Target under $5;
warning to the studio at $10; **hard ceiling $15**, after which on-device outputs (E-06 rules extraction, every
calculator and reference) keep working and the screen says model features resume on the 1st. Per-request
`max_tokens` and a daily request cap stop a runaway client. Against the intended $50 seat (D-24), the §3 routing is
4–8% of the price.

## 5. Accounts and data handling (GAS2-20)

- One Anthropic Console organization for Gas with `gas-dev` and `gas-prod` workspaces, each with its own key and spend
  limit; keys only in the backend's secret store.
- Request zero data retention for `gas-prod`. Opus 5.5, Sonnet 5.5 and Haiku 5.5 on the Messages API can run under it;
  the Fable models cannot (Anthropic API documentation, as summarised in the claude-api reference cached 3 Nov 2026;
  confirm when requesting). Managed Agents and message threads are not eligible, so user features do not use them.
- De-identification on the device still comes first (D-07); zero retention is a second layer, not the first.

## 6. Guideline-watch pipeline (D-23; budget $100 per month, D-21)

A code-driven workflow on the Messages API, run weekly from a scheduled GitHub Actions job in this repo (or a
scheduled cloud session) with its own key in the `gas-dev` workspace. It handles no patient data.

| Stage | What runs | Monthly estimate |
|---|---|---|
| 0. Fetch and hash | Society guideline pages in the registry (N-01, N-11: ASA, ASRA Pain Medicine, SOAP, SCA, SPA, SAMBA, APSF, ESAIC, AHA/ACC, ERAS Society, others) and PubMed E-utilities searches for new guidelines, RCTs and meta-analyses; a page only goes further if its hash changed | $0 (no model) |
| 1. Triage | Haiku 5.5 on the Batch API sorts about 1,500 new abstracts and changed pages: relevant to which Gas entries, practice-changing or not | about $0.10 |
| 2. Analysis | Opus 5.5 on the Batch API reads about 25 changed guidelines or high-signal papers in full against the affected Gas entries and drafts each change: old → new, source, evidence level (§7) | about $5.50 |
| 3. Corroboration | Web search where a draft needs a second source (about 100 searches) | about $1 |
| 4. Report | Monthly report (N-07) and feedback and usage summary (N-14) | under $1 |
| | **Typical month** | **about $7–10** |

The headroom pays for a one-time first-month pass that checks every existing entry against its current guideline
(about 500 entries at 20,000 input and 3,000 output tokens on Opus 5.5 Batch: about $35), and for months with a large
guideline release. The agent counts its own spend per run and stops at $100 (N-10).

**Changes reach users only after a person approves** (agent note under D-23): major-society guideline changes arrive
in a fast lane marked "apply" with the diff and source (N-13); other findings are added with their evidence level. When
a new study conflicts with a current guideline, the guideline text stays and the study is shown beside it as newer
evidence; the difference goes to `ops/CLINICAL-REVIEW.md` (CLINICAL-CONTENT §2).

## 7. Evidence-strength scale (N-08)

Every entry and every change carries one level. The word and the icon always appear with the colour, so the scale
works for colour-blind users, in VoiceOver ("Evidence: moderate") and in glove mode.

| Level | Label shown | Use for | Colour | Icon |
|---|---|---|---|---|
| Guideline | "Guideline" plus the body and year, and the guideline's own grade where it gives one | A current recommendation from a major society guideline or practice standard | Teal | Shield |
| High | "Strong evidence" | Meta-analysis or several consistent RCTs; GRADE high | Green | Three bars |
| Moderate | "Moderate evidence" | One good RCT or consistent observational studies; GRADE moderate | Amber | Two bars |
| Low | "Limited evidence" | Small or observational studies, case series, expert opinion, textbook consensus; GRADE low or very low | Grey | One bar |

Separate from the level: the "Updated" badge (B-32, N-05) marks any entry changed in the last 30 days and opens the
old → new view. Red is not used, so the scale is never confused with alarms or crisis screens. Exact colour values and
their contrast tests are part of the design tokens (B-08).
