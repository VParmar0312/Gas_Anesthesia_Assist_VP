# Handoff: Gas 2.0

**Written:** 2026-11-28 at the end of the Phase 0 plan session (branch `claude/gas-2-0-plan-vpqc9l`, started from
`main` at `e2ff2c7`). **Purpose:** everything a new session, or a different model, needs to continue with no chat
history. Structure: `studio-hq/standards/LEDGER-SPEC.md` §6.

---

## 1. Prompt to paste into the next session

```text
You are continuing Gas 2.0 ("Gas: Anesthesia Companion"), an Expo / React Native anesthesia app on the App Store,
being overhauled around effortless ACGME case logging. Work on branch claude/gas-2-0-plan-vpqc9l (or a new branch
started from it). Commit per unit of work, push often, and do not open a pull request unless I ask.
Read AGENTS.md, ops/HANDOFF.md, ops/LEDGER.md, ops/DECISIONS.md and ops/OWNER-REVIEW.md first. Run the starting checks
in HANDOFF §3, print `python3 scripts/ledger.py summary`, and continue from the "Next row". First check whether I have
answered GAS2-01 (baseline) and GAS2-06 (backend); record any answer in ops/DECISIONS.md before building. The full
specification is ops/NEXT-SESSION-PROMPT.md. Before you stop for any reason: update the ledger, this handoff and
ops/OWNER-REVIEW.md, commit and push, update studio-hq PORTFOLIO and OWNER-QUEUE if attached, and tell me the next row.
```

## 2. Where things stand

| Phase | Done / total | State |
|---|---|---|
| A. Adopt the studio kit | 7 / 7 | Complete |
| 0. Plan | 8 / 8 | Complete |
| B. Baseline, design system and UI/UX | 0 / 25 | Not started; B-01–B-06 blocked on GAS2-01 (and GAS2-15) |
| C. Accounts, sync and backend | 0 / 21 | Not started; C-01, C-02, C-16 blocked |
| D. Case log and ACGME filing | 2 / 41 | Specs D-37, D-38 done; D-17, D-31, D-39 blocked |
| E. Paste-to-plan | 0 / 26 | E-08, E-24 blocked |
| F. Shared attending knowledge base | 0 / 13 | Not started |
| G. Calculators | 0 / 31 | G-12, G-31 blocked |
| H. Regional anesthesia atlas | 0 / 22 | H-05 blocked |
| I. Program director side | 0 / 20 | Not started |
| J. Knowledge features | 0 / 31 | Not started |
| K. Further ideation | 0 / 11 | Not started |
| L. Hardening and release | 0 / 16 | L-08, L-12 blocked |

**Next row:** Phase B, "B-07 Information architecture for a resident's day" (a document; safe before GAS2-01).
The first code row is B-01, which waits for the owner.

**Left behind for reuse:** the Phase 0 documents (`ops/PARITY.md`, `ops/ACGME-RULES.md`, `ops/adr/ADR-001..003`,
`ops/THREAT-MODEL.md`, `ops/REGULATORY.md`, `ops/PLAN.md`) and studio-hq
`knowledge/anesthesia/FEATURE-MINING.md` (641 rows). The generator scripts for the ledger and the mining table lived in
the session scratchpad and were not committed; the files they wrote are the record.

## 3. Starting checks (expected 2026-11-28)

**On this branch (= `main` code, 25 Feb 2026 snapshot, app at the repository root):**

```sh
npm ci                       # FAILS: exit 1, no package-lock.json (only bun.lock)
bun install --frozen-lockfile  # exit 0
npx tsc --noEmit             # exit 2: 1 error, app/(tabs)/(calculators)/index.tsx(775,81) TS1382 unescaped '>'
npx expo lint                # exit 1: 1 error (same line), 3 warnings (unused imports and a variable)
npm run check                # FAILS: no "check" script on main
python3 scripts/ledger.py summary   # 17 / 272 (A 7/7, 0 8/8, D 2/41)
python3 scripts/ledger.py check     # exit 0
python3 ../studio-hq/standards/sync_rules.py --check AGENTS.md   # in sync (studio rules v1)
```

**On the refurbishment tree** (`git worktree add <dir> origin/backup/pre-appstore-rollback`, then in `<dir>/expo`):

```sh
npm ci                 # exit 0
npm run check          # exit 0: TypeScript, ESLint, 33 of 33 tests, content check
npm run release:check  # exit 1 by design: 110 entries lack authorized approval and acceptance fixtures
```

Node 22.23.5, npm 10.9.9, bun available at `/root/.bun/bin/bun` in the cloud image used on 2026-11-28.

## 4. Ground rules and owner decisions

`ops/DECISIONS.md` D-01–D-10 bind (from the owner's Gas 2.0 prompt). Most important for a build session: no vendor
access to ACGME and the resident presses Submit (D-01, D-02); free, no paywalls (D-03); de-identified program copy
syncs by default (D-04); do not regress 1.4.1 or the support URL (D-05); pediatric sizing and dosing stay withheld
(D-06); de-identify on device before any network call (D-07).

## 5. Method that worked (Phase 0)

- **Fetch pages to scratch, extract text with a small stdlib HTML-to-text script, strip boilerplate lines shared by
  many pages, then read.** 59 Capnolog pages in about 3 minutes. The web-fetch agent cannot reach hosts outside the
  environment's allowlist; plain `curl` through the proxy can once the host is allowed.
- **Read PDFs from primary sources** (ACGME program requirements, FDA guidance) with `pdftotext -layout`, and diff
  successive versions (2026 vs 2027 PRs) rather than trusting a summary.
- **Generate tables from data** (ledger and feature-mining tables came from scripts), then check counts with
  `scripts/ledger.py`.

## 6. Lessons learned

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

In `ops/OWNER-REVIEW.md`. Blocking all code: GAS2-01 (baseline). Blocking the shipped build's safety: GAS2-02.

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
| Refurb docs (on `backup/pre-appstore-rollback`): `expo/docs/REFURBISHMENT.md`, `CLINICAL_REVIEW.md`, `HISTORICAL_DRUGS.md`, `IMPLEMENTATION.md`, `VERIFICATION.md` | Earlier audit, review gate, drug inventory, verification record |
| studio-hq `knowledge/anesthesia/FEATURE-MINING.md` | Textbook chapter → feature table and catalog |
