# Handoff: Gas 2.0

**Written:** 2026-11-28; **updated** 2026-11-29 (branch `claude/gas-2-0-plan-vpqc9l`). **Purpose:** everything a new
session, or a different model, needs to continue with no chat history. Structure:
`studio-hq/standards/LEDGER-SPEC.md` §6.

---

## 1. Prompt to paste into the next session

The full prompt is `ops/NEXT-SESSION-PROMPT.md`. Short version:

```text
You are continuing Gas 2.0 ("Gas: Anesthesia Companion"), an Expo / React Native anesthesia app on the App Store,
being overhauled around effortless ACGME case logging. Repos: VParmar0312/Gas_Anesthesia_Assist_VP (app in expo/)
and VParmar0312/studio-hq. Work on branch claude/gas-2-0-plan-vpqc9l in both. Commit per unit of work, push often, no
pull request unless I ask. Read AGENTS.md, ops/HANDOFF.md, ops/LEDGER.md, ops/DECISIONS.md (D-01–D-20; never re-ask)
and ops/OWNER-REVIEW.md. Run the starting checks in HANDOFF §3, print `python3 scripts/ledger.py summary`, and work
rows in the build order of ops/PLAN.md §5. Every new idea, finding or piece of my feedback becomes a ledger row
(D-19). Before you stop: run the checks, update the ledger, this handoff and OWNER-REVIEW, push both repos, update
studio-hq PORTFOLIO and OWNER-QUEUE, and tell me the next row.
```

## 2. Where things stand

Run `python3 scripts/ledger.py summary` for the live table. On 2026-11-29: **22 of 478 rows done** (A 7/7, 0 8/8,
B 4/32, C 1/21, D 2/42; E, F, G, H, I, J, M, N, V, R, K, L not started).

**Done in the build so far:** baseline switched to the refurbishment with the App Store identity (B-01, B-02, B-04);
every v1.0.0 screen and monograph carried in under `expo/app/appstore/` and `expo/content/appstore/` (B-26); review
badges and "pending review" notices removed (D-12); Supabase chosen (C-01).

**Next row:** B-05 (confirm the first green CI run on GitHub), then B-07 (information architecture), B-08 (tokens),
B-27 (re-skin the v1 screens), B-28 (glove mode), then D local rows. See `ops/PLAN.md` §5 for the order.

## 3. Starting checks (expected 2026-11-29)

```sh
cd expo
npm ci                         # exit 0
npm run check                  # exit 0: tsc clean, eslint 0 warnings, 37 of 37 tests, "Content structure valid"
npx expo export --platform web # exit 0
npm run release:check          # exit 1 by design (internal review report; not a gate under D-12)
cd ..
python3 scripts/ledger.py summary   # 22 / 478
python3 scripts/ledger.py check     # exit 0
python3 ../studio-hq/standards/sync_rules.py --check AGENTS.md   # in sync (studio rules v1)
```

Render check used on 2026-11-29: export the web build, serve it with an SPA fallback (any path → `index.html`), and
open `/appstore/pediatric`, `/appstore/calculators`, `/appstore/references`, `/appstore/crisis`,
`/appstore/crisis/malignant-hyperthermia`, `/appstore/airway`, `/library/rx-morphine`, `/library/drug-1` and
`/(tabs)/tools` in Playwright Chromium at 393×852: all rendered, 0 page errors.

Node 22.23.5, npm 10.9.9 in the cloud image.

## 4. Ground rules and owner decisions

`ops/DECISIONS.md` D-01–D-20 bind; D-02 and D-06 are superseded by D-13 and D-12. Most important for a build session:
build on `expo/` (D-11); nothing in the v1.0.0 app is withheld or gated, and values change only with a cited source
(D-12); ACGME: background tab, Submit in Gas, filed only after read-back, session stays on the device (D-13); dose
calculators without limits, formulas shown (D-14); Supabase (D-15); Claude for AI (D-16); TestFlight is the demo build
(D-20); free (D-03); de-identified program copy syncs by default (D-04); de-identify on device before any network call
(D-07); openly licensed or original images (D-10); every idea becomes a ledger row (D-19).

## 5. Method that worked (Phase 0)

- **Fetch pages to scratch, extract text with a small stdlib HTML-to-text script, strip boilerplate lines shared by
  many pages, then read.** 59 Capnolog pages in about 3 minutes. The web-fetch agent cannot reach hosts outside the
  environment's allowlist; plain `curl` through the proxy can once the host is allowed.
- **Read PDFs from primary sources** (ACGME program requirements, FDA guidance) with `pdftotext -layout`, and diff
  successive versions (2026 vs 2027 PRs) rather than trusting a summary.
- **Generate tables from data** (ledger and feature-mining tables came from scripts), then check counts with
  `scripts/ledger.py`.

## 6. Lessons learned

- 2026-11-29: the v1.0.0 app has **13** crisis protocols, not 26: `grep -c "title:"` also counts `subtitle:`. Count by
  `id:` or by importing the data in a test (`tests/appstore-parity.test.ts`).
- 2026-11-29: the v1 screens were tab screens with no header; under `app/appstore/` they need the stack in
  `app/appstore/_layout.tsx` for a back button.
- 2026-11-29: tool catalog entries must resolve to a tool definition or a route (`tests/content.test.ts`); new routed
  tools go in `appstoreRoutes` (or a successor map).
- 2026-11-29: the refurbishment had changed the bundle ID to `app.anesthassist-medical-suite`; it was set back to the
  App Store's `app.rork.anesthassist-medical-suite`. Check `expo/app.json` after any merge from old branches.

- 2026-11-28: the owner restored `main` to the 25 Feb 2026 snapshot the same day this session began; the prompt
  described the refurbishment layout (`expo/`), which is now only on `backup/pre-appstore-rollback` and
  `codex/gas-refurbishment`. Always check `git log main` before trusting a path in a prompt.
- 2026-11-28: the Default environment allowed only package registries; this session's environment
  "Anesthesia studio (research access)" adds capnolog.com, acgme.org, apps.apple.com, chromewebstore.google.com,
  fda.gov, developer.apple.com, supabase.com, firebase.google.com, developers.cloudflare.com and others. apps.acgme.org
  is **not** allowed (do not add it: Gas must not access ACGME systems from a server, and a cloud session is one).
- 2026-11-28: apps.apple.com returns HTTP 429 after a few quick requests; wait a few seconds and send a browser
  user-agent.
- 2026-11-28: lag-anesthesia-subi uses Cloudflare Workers with Durable Objects, not D1.

## 7. Open questions

In `ops/OWNER-REVIEW.md`. None blocks building. Needed before the first TestFlight build: GAS2-15 (EAS under the
owner's Apple account). Still open: GAS2-05 (ADR-001/002 acceptance as amended), GAS2-07 (AI thresholds), GAS2-11
(cost ceiling), GAS2-12, GAS2-13, GAS2-14, GAS2-17, GAS2-18, GAS2-19, GAS2-08.

## 8. Files to know

| File | What it is |
|---|---|
| `ops/LEDGER.md` | Source of truth for remaining work (272 rows) |
| `ops/PLAN.md` | Goals, phases, build order, risks |
| `ops/DECISIONS.md` | Owner decisions; never re-ask |
| `ops/OWNER-REVIEW.md` | Open questions; §E paid-features list |
| `ops/PARITY.md` | Feature matrix vs Capnolog and others, sourced |
| `ops/ACGME-RULES.md` | ACGME terms, minimums, counting rules, form field list |
| `ops/adr/ADR-001-acgme-filing.md` | Filing architecture |
| `ops/adr/ADR-002-privacy-phi.md`, `ops/THREAT-MODEL.md` | Privacy, de-identification, threats |
| `ops/adr/ADR-003-backend-accounts.md` | Backend choice |
| `ops/REGULATORY.md` | FDA CDS and App Store fit per feature |
| `ops/FEEDBACK.md` | Feedback log (empty) |
| `expo/docs/REFURBISHMENT.md`, `CLINICAL_REVIEW.md` (D-12 note at the top), `HISTORICAL_DRUGS.md`, `IMPLEMENTATION.md`, `VERIFICATION.md` | Earlier audit, review notes, drug inventory, verification record |
| `expo/content/appstore/` | v1.0.0 content verbatim (drugs, crisis protocols, ACGME rows, types) and `library.ts` (catalog entries, routes) |
| studio-hq `knowledge/anesthesia/FEATURE-MINING.md` | Textbook chapter → feature table and catalog |
