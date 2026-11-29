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
| D-02 | 2026-11-28 | **Superseded on 2026-11-29 by D-13.** Credentials go only to ACGME, typed by the resident on ACGME's page in an in-app web view; staying signed in uses only ACGME's own session or the iOS Keychain; the resident sees the filled form and presses Submit; no silent submission; a versioned field map with read-back of every field and a daily health check; reconciliation of the resident's ACGME list; an optional desktop extension under the same rules; the resident's-own-agent path specified, built only if the owner approves | Required properties of the filing architecture | Auto-submit; sending or storing credentials on any server | Same prompt, §0.3 |
| D-03 | 2026-11-28 | The whole overhaul is free for now, for residents and programs; only the program side might be paid later. Build the best features; no paywalls. Keep a list of features worth paying for (resident and program side) in `ops/OWNER-REVIEW.md` | Adoption first | Paywalls, trial limits, case caps | Same prompt |
| D-04 | 2026-11-28 | The program side runs on a de-identified copy of case data that syncs by default | Programs need counts without patient data | A program view built from identifiable data; sync off by default | Same prompt |
| D-05 | 2026-11-28 | Do not regress App Store Guideline 1.4.1 (physical harm) or the support-URL review outcome, or FDA clinical decision support guidance | The app passed review after both rejections | Unsourced clinical numbers; directive outputs in time-critical screens; a dead support URL | Same prompt |
| D-06 | 2026-11-28 | **Superseded on 2026-11-29 by D-12.** The clinical-review gates in `expo/docs/CLINICAL_REVIEW.md` stay in force: unreviewed pediatric sizing and dosing outputs stay withheld until reviewed | Patient safety; no named reviewer yet | Showing pediatric device sizes or pediatric doses before review; weakening `release:check` | Same prompt (the file is on `backup/pre-appstore-rollback`) |
| D-07 | 2026-11-28 | Before any network call, run on-device de-identification (HIPAA Safe Harbor 18 identifiers; dates reduced to what ACGME needs; age as ACGME's age category), show the resident what was removed, let them edit; LLM calls through a backend proxy with no content logging and provider zero-retention where available; store no PHI anywhere | Pasted plans may contain PHI | Raw text to any server or model; content logs | Same prompt, §0.4 |
| D-08 | 2026-11-28 | Sign in with Apple is offered on iOS whenever any third-party sign-in is offered | App Store 4.8 | Google-only sign-in | Same prompt, §0.5 |
| D-09 | 2026-11-28 | Paste-to-plan needs a golden set of at least 50 synthetic case plans with expected outputs and per-field accuracy reported before release; never invent a citation; if retrieval fails, say so | CLINICAL-CONTENT §9 | Shipping an LLM feature unmeasured | Same prompt, §2E |
| D-10 | 2026-11-28 | Regional atlas images only from openly licensed sources (CC BY, CC BY-SA, public domain) or original illustrations, licence recorded per image with a credits page; no images from NYSORA, textbooks or other copyrighted sites | Licence risk | Copying images | Same prompt, §2H |

| D-11 | 2026-11-29 | Gas 2.0 builds on the refurbishment codebase (`backup/pre-appstore-rollback`, app in `expo/`), carrying the App Store identity | Owner: "build up on the refurbishment … I want to be able to build upon the code base that reflects the current status of the application" | Building on `main`'s root-level app | Owner chat, 29 Nov 2026 (answer to GAS2-01) |
| D-12 | 2026-11-29 | Nothing in the App Store app is withheld or gated: pediatric ETT, LMA and blade sizing, weight-based pediatric doses, the 67 drugs and every other output stay visible. Content is cross-referenced against the textbooks in the studio library and expanded (more drugs, calculators, tools); differences are logged as corrections with sources | Owner: the content "has been verified by a physician … prior to publishing"; "do not gate or withhold any of the functionality that currently exists" | Display gates, "withheld" outputs, draft banners that hide content; `release:check` blocking a build (it stays as an internal review report). Agents still never invent a reviewer name or approval date | Owner chat, 29 Nov 2026 (GAS2-02, GAS2-09, GAS2-10) |
| D-13 | 2026-11-29 | ACGME filing: the resident signs in to ACGME once in an in-app ACGME tab that stays open in the background; Gas fills the form and, when the resident taps Submit in Gas, submits it on ACGME (Gas's button is the proxy for ACGME's Submit). Read-back confirms each filing. As seamless as possible | Owner: "the application can automatically fill those things in and submit it when they click Submit on the application"; the ACGME Terms of Use question "has already been taken into account"; programs attest | Making the resident open ACGME's page per case; asking ACGME before release | Owner chat, 29 Nov 2026 (GAS2-03) |
| D-14 | 2026-11-29 | Dose calculators and dosing recommendations are built without limits, with every formula shown | Owner: already approved by the App Store with formulas visible; the app is for institutions and approved entities | Arithmetic-only fallback for doses (GAS2-09 option a) | Owner chat, 29 Nov 2026 (GAS2-09) |
| D-15 | 2026-11-29 | Backend: Supabase | Owner: "You can utilize Supabase" | Cloudflare D1 or Firebase for 2.0 | Owner chat, 29 Nov 2026 (GAS2-06) |
| D-16 | 2026-11-29 | Claude is the primary AI provider (on the backend): plan and dictation structuring, to-do lists, attending-profile updates, form filling data | Owner | Other providers as primary | Owner chat, 29 Nov 2026 (GAS2-11, provider part) |
| D-17 | 2026-11-29 | Resident testers and faculty come after a working TestFlight build; build the best working app first | Owner | Waiting on testers before building | Owner chat, 29 Nov 2026 (GAS2-16) |
| D-18 | 2026-11-29 | 2.0 focus: overhaul of UI, functionality and features; seamless ACGME logging; a regional anesthesia section (labelled ultrasound, positioning, the best of Regional Anesthesia Reference and Anso); paste or dictate the plan → ACGME pre-fill, comprehensive to-do list, attending and institution profile updates, heads-up from other users' submissions and attending preferences; a case setup reference (Jaffe first, then other books and current guidelines, better than Vargo); a background guideline-watch agent with "recently updated" badges and change view; a neuraxial timing guide; glove- and voice-friendly use | Owner's 29 Nov 2026 brief | — | Owner chat, 29 Nov 2026 |
| D-19 | 2026-11-29 | The ledger is a continuous loop: new ideas, research, textbook findings, owner feedback and user feedback become rows as they arise | Owner | Ideas kept only in chat | Owner chat, 29 Nov 2026 |
| D-20 | 2026-11-29 | The TestFlight build is the demo build: complete and usable, not a reduced version | Owner | Shipping a reduced build to testers | Owner chat, 29 Nov 2026 |

Agent notes on D-12 to D-16, said once (studio rules §5), and followed:
- D-13 is implemented on the resident's device (an in-app web view holding the resident's own ACGME session). A Gas
  server never receives the ACGME session or password, so a server breach cannot expose residents' ACGME accounts.
- D-12 keeps the studio rule that agents never fill in a reviewer or approval date; the owner's statement that the
  content was physician-verified is recorded here as the owner's attestation, without a reviewer name.
- D-10 (openly licensed or original images only) still holds for the regional section.

## Proposals waiting for a decision

Prepared this session; they bind nothing until moved into the table above. Each has an item in `ops/OWNER-REVIEW.md`.

| Proposal | File | Owner item |
|---|---|---|
| Filing architecture | `ops/adr/ADR-001-acgme-filing.md` | GAS2-05 |
| Privacy and PHI design | `ops/adr/ADR-002-privacy-phi.md`, `ops/THREAT-MODEL.md` | GAS2-05 |
| Build order and phase plan | `ops/PLAN.md` | The plan as a whole |
