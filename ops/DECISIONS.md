# Decisions: Gas

Decisions the owner has made for this repository. **Agents never re-ask anything recorded here** (studio rules §5). If
you think one is wrong, say why once in chat and keep following it. Only the owner adds or changes a decision; an agent
records it, with the owner's words and the date.

Studio-wide decisions live in `studio-hq/ops/DECISIONS.md` (S-01–S-05) and bind here too. Studio proposals D1 (shared
simulator engine) and D2 (shared clinical content) are **not decided** (studio-hq HQ-01, HQ-02); Gas does not depend on
them until they are.

| ID | Date | Decision | Why | Rules out | Source |
|---|---|---|---|---|---|
| D-01 | 2026-11-28 | ACGME filing either pre-fills ACGME's own Case Log form, or lets the resident's own computer-use agent file from the app's data. Never vendor access to the resident's ACGME account. | ACGME prohibits vendor access to its systems; the resident attests each case | A Gas server or Gas staff signing in to ACGME; storing ACGME credentials anywhere but ACGME's session or the device's own Keychain | Owner's Gas 2.0 prompt, 28 Nov 2026 |
| D-02 | 2026-11-28 | Credentials go only to ACGME, typed by the resident on ACGME's page in an in-app web view; staying signed in uses only ACGME's own session or the iOS Keychain; the resident sees the filled form and presses Submit; no silent submission; a versioned field map with read-back of every field and a daily health check; reconciliation of the resident's ACGME list; an optional desktop extension under the same rules; the resident's-own-agent path specified, built only if the owner approves | Required properties of the filing architecture | Auto-submit; sending or storing credentials on any server | Same prompt, §0.3 |
| D-03 | 2026-11-28 | The whole overhaul is free for now, for residents and programs; only the program side might be paid later. Build the best features; no paywalls. Keep a list of features worth paying for (resident and program side) in `ops/OWNER-REVIEW.md` | Adoption first | Paywalls, trial limits, case caps | Same prompt |
| D-04 | 2026-11-28 | The program side runs on a de-identified copy of case data that syncs by default | Programs need counts without patient data | A program view built from identifiable data; sync off by default | Same prompt |
| D-05 | 2026-11-28 | Do not regress App Store Guideline 1.4.1 (physical harm) or the support-URL review outcome, or FDA clinical decision support guidance | The app passed review after both rejections | Unsourced clinical numbers; directive outputs in time-critical screens; a dead support URL | Same prompt |
| D-06 | 2026-11-28 | The clinical-review gates in `expo/docs/CLINICAL_REVIEW.md` stay in force: unreviewed pediatric sizing and dosing outputs stay withheld until reviewed | Patient safety; no named reviewer yet | Showing pediatric device sizes or pediatric doses before review; weakening `release:check` | Same prompt (the file is on `backup/pre-appstore-rollback`) |
| D-07 | 2026-11-28 | Before any network call, run on-device de-identification (HIPAA Safe Harbor 18 identifiers; dates reduced to what ACGME needs; age as ACGME's age category), show the resident what was removed, let them edit; LLM calls through a backend proxy with no content logging and provider zero-retention where available; store no PHI anywhere | Pasted plans may contain PHI | Raw text to any server or model; content logs | Same prompt, §0.4 |
| D-08 | 2026-11-28 | Sign in with Apple is offered on iOS whenever any third-party sign-in is offered | App Store 4.8 | Google-only sign-in | Same prompt, §0.5 |
| D-09 | 2026-11-28 | Paste-to-plan needs a golden set of at least 50 synthetic case plans with expected outputs and per-field accuracy reported before release; never invent a citation; if retrieval fails, say so | CLINICAL-CONTENT §9 | Shipping an LLM feature unmeasured | Same prompt, §2E |
| D-10 | 2026-11-28 | Regional atlas images only from openly licensed sources (CC BY, CC BY-SA, public domain) or original illustrations, licence recorded per image with a credits page; no images from NYSORA, textbooks or other copyrighted sites | Licence risk | Copying images | Same prompt, §2H |

## Proposals waiting for a decision

Prepared this session; they bind nothing until moved into the table above. Each has an item in `ops/OWNER-REVIEW.md`.

| Proposal | File | Owner item |
|---|---|---|
| Filing architecture | `ops/adr/ADR-001-acgme-filing.md` | GAS2-05 |
| Privacy and PHI design | `ops/adr/ADR-002-privacy-phi.md`, `ops/THREAT-MODEL.md` | GAS2-05 |
| Backend: Supabase | `ops/adr/ADR-003-backend-accounts.md` | GAS2-06 |
| Build order and phase plan | `ops/PLAN.md` | GAS2-01 (baseline) and the plan as a whole |
