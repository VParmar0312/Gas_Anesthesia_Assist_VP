# What needs the owner (28 November 2026)

Every open question and decision for the owner in this repository. **Nothing here is shown in the product.** Each item
says where it lives, what the choice is, and what happens if nothing is decided. When the owner answers, move the item
to `ops/DECISIONS.md` (with the date and his words) and delete it here. Mirrored in `studio-hq/OWNER-QUEUE.md`.

Grouped by what the owner has to do. Newest first within each group. The first two block all building.

---

## A. Decide

| ID | Raised | Item | Choices | If undecided | Evidence |
|---|---|---|---|---|---|
| **GAS2-01** | 2026-11-28 | **Which codebase does 2.0 build on?** `main` was restored today to the 25 Feb 2026 snapshot (PR #6, `5ca7f5b`): root-level Expo app, no lockfile (`npm ci` fails), 1 type error, 1 lint error, no tests, 67 unsourced drug doses. The September refurbishment (`backup/pre-appstore-rollback`, `f7e8916`, app in `expo/`) has the source registry, review gate, 33 tests, migrations and recovery, and is where `CLINICAL_REVIEW.md` lives | **A (recommended):** build on the refurbishment tree, carrying the store identity (name, bundle ID, version) from `main`. **B:** build on `main` and re-create the gates and tests. **C:** new `expo/` app taking code from both | Phase B rows B-01 to B-06 stay blocked; no product code starts | `ops/HANDOFF.md` §3; `git show 5ca7f5b` |
| **GAS2-02** | 2026-11-28 | **The store build conflicts with your own gate (D-06).** `main` shows pediatric ETT, LMA and blade sizing and weight-based pediatric drug and defibrillation doses (`app/(tabs)/(home)/pediatric-setup.tsx:48-92`), 67 adult and 67 pediatric drug doses with no sources (`mocks/drugs.ts`), antibiotic regimens without sources, and ACGME minimums that are not the ACGME's (`mocks/acgmeRequirements.ts`: "Total Cases 600", "ICU Months 4"; pediatric 30/40 instead of 100/20/5) | **a (recommended):** before any new submission from `main`, ship a v1.0.x that withholds the pediatric outputs and corrects the minimums (logged as corrections). **b:** leave the store build until 2.0 replaces it. **c:** pause sales until 2.0 | The live app keeps showing outputs your gate says must be withheld | `ops/REGULATORY.md` §2; `ops/ACGME-RULES.md` §2 |
| GAS2-03 | 2026-11-28 | **ACGME Terms of Use and in-app filling.** The Terms bar "any robot, spider or other automatic device, process or means to access the Website" and require exiting the account at the end of each session; whether this covers apps.acgme.org pre-filling inside the resident's own session is not settled by the text; the ADS-specific terms were not readable here | **a (recommended):** build phone filing as specified (resident presses Submit, as Capnolog does), and before public release send the ACGME (ads@acgme.org) a one-page description and ask for objections. **b:** get a lawyer's view first. **c:** proceed without asking | Phone filing gets built; the own-agent path stays unbuilt | `ops/ACGME-RULES.md` §1.2 |
| GAS2-04 | 2026-11-28 | Build the resident's-own-agent filing queue? | Yes after GAS2-03 / no / later | Specified only (ADR-001 §9); row D-39 blocked | `ops/adr/ADR-001-acgme-filing.md` §9 |
| GAS2-05 | 2026-11-28 | Accept ADR-001 (filing) and ADR-002 (privacy, de-identification) | Accept / change | They guide the build as proposals; changes later cost rework | `ops/adr/` |
| GAS2-06 | 2026-11-28 | Backend | **Supabase (recommended)** / Cloudflare Workers + D1 (your existing vendor; bespoke authorization) / Firebase | Phase C blocked at C-01 | `ops/adr/ADR-003-backend-accounts.md` |
| GAS2-07 | 2026-11-28 | Release thresholds for AI features | Proposed: de-identification recall ≥ 99% overall and 100% for MRN and date of birth; extraction ≥ 95% per ACGME field, ≥ 90% for other fields; citation validity 100% | E-24 blocked; nothing ships | ADR-002 §4; D-09 |
| GAS2-09 | 2026-11-28 | **Weight-based dose suggestions and App Store 1.4.2** ("drug dosage calculators must come from … a hospital, university … or receive approval by the FDA") | **a (recommended):** clinician enters the dose (mg/kg); Gas does the arithmetic and shows the label range with its source as reference. **b:** publish under a university or hospital partner. **c:** withhold dose features | G-12, H-05 blocked; E-16 does arithmetic only | `ops/REGULATORY.md` §2 |
| GAS2-10 | 2026-11-28 | Patient-specific doses on crisis screens (FDA: time-critical functions do not meet Criterion 4) | **a (recommended):** crisis cards are reference only; dose arithmetic (for example dantrolene vials) lives in a separate calculator screen with its source. **b:** keep arithmetic inside the crisis flow | J-K15 and J-K53 are built as reference only | `ops/REGULATORY.md` §2 |
| GAS2-11 | 2026-11-28 | LLM provider, retention setting and monthly cost ceiling | Provider with no training on API data and zero-retention available; you set the ceiling | C-16 blocked; E-10 cannot run | ADR-002 §5 |
| GAS2-12 | 2026-11-28 | Off-pump cardiac minimum | Capnolog shows "off-pump (no CPB) 10"; the 2026 PR text states 20 cardiac with 10 on bypass and no off-pump number. Gas shows only what the PR states, unless you know a Review Committee document that says otherwise | Gas shows 20 / 10 only | `ops/ACGME-RULES.md` §2 |
| GAS2-15 | 2026-11-28 | Build tooling: the app is a Rork project (`bunx rork start`, bundle ID `app.rork.…`). Keep Rork, or move to EAS under your Apple developer account (bundle ID unchanged) | EAS (recommended) / Rork | B-03 blocked | `package.json`, `app.json` |
| GAS2-17 | 2026-11-28 | Product name: keep "Gas: Anesthesia Companion" for 2.0 | Keep / change | Kept | `app.json` |
| GAS2-18 | 2026-11-28 | Shared content with lag-anesthesia-subi (studio D2, HQ-02) | Decide in studio-hq | G-31 blocked; Gas keeps its own calculators | studio-hq `ops/DECISIONS.md` |
| GAS-04 | 2026-09-26 | Restore the 44 historical monographs; build the opt-in transient cross-tool patient snapshot | Decide | Neither built (catalog K36 stays an idea) | refurb `expo/docs/REFURBISHMENT.md` |
| GAS-06 | 2026-11-27 | Gas 2.0 scope relative to D1/D2 | Answered in part by the 2.0 prompt; D1/D2 still open | — | studio-hq HQ-07 |

## B. Switch on or set up (owner accounts, keys, people)

| ID | Raised | Item | Steps for the owner | If not done | Evidence |
|---|---|---|---|---|---|
| GAS2-13 | 2026-11-28 | ACGME national Case Log report for anesthesiology (for "national average beside the minimum") | Find out whether it is public (ACGME "Case Log Graduate Statistics") or ask a program coordinator for the current report; give a session the file or URL | D-17 blocked; Gas shows minimums without national averages | `ops/ACGME-RULES.md` §6 |
| GAS2-14 | 2026-11-28 | Named clinical reviewers (continues GAS-01): an accountable anesthesiologist and a pharmacist; also the clinician who approves the paste-to-plan golden set | Name them; they sign in `content/review.ts` | E-08, L-08 blocked; no release | refurb `expo/docs/CLINICAL_REVIEW.md` |
| GAS2-16 | 2026-11-28 | **Resident testers.** You have no ACGME Case Log account until residency starts (2027); verifying the field map on the live form and the TestFlight beta need consenting residents | Recruit 2–3 residents (any program); written consent; synthetic or their own non-patient test entries | D-31, L-12 blocked | ADR-001 §5 |
| GAS2-08 | 2026-11-28 | Regulatory check: FDA's mobile medical apps policy (not re-read) and, if you want certainty, a short regulatory counsel review of `ops/REGULATORY.md` | Say "re-read it" (a session) or name counsel | Memo stands as written | `ops/REGULATORY.md` |
| GAS2-19 | 2026-11-28 | Licences: AHA algorithm figures; any atlas image not openly licensed | Ask AHA for permission or accept link-and-summarize | Link and summarize only | `ops/REGULATORY.md` |
| GAS-02 | 2026-09-26 | Real-device verification with a signed build | Devices and Apple signing | No submission of 2.0 | refurb `VERIFICATION.md` |
| GAS-03 | 2026-09-26 | Dependency remediation | Approve (now row B-06) | — | — |
| GAS-05 | 2026-11-27 | Case log privacy (unencrypted AsyncStorage) | Planned fix: row C-09 (encrypted store) | — | ADR-002 §6 |
| GAS-01 | 2026-09-26 | Clinical approval for the 110 entries | See GAS2-14 | — | — |

## C. Clinical content for an attending to review

| ID | Raised | Unit | Site says | Source says | Note |
|---|---|---|---|---|---|
| GAS2-C1 | 2026-11-28 | ACGME minimums shown in the store build | Total 600; peds <3 y 30, 3–12 y 40; difficult intubations 20; arterial lines 40; central lines 20; ICU months 4 | 2026 PR 4.4.b–c: <12 y 100 (of which <3 y 20, of which <3 mo 5); no total, airway or line minimums | Correction planned in D-04 once GAS2-02 is answered |

## D. Known and deliberate (no action unless the owner wants one)

- No product code changed in the Phase 0 session (studio rules §8, plan before build).
- The Capnolog comparison cites Capnolog's own pages, including its comparison table; those cells are its claims.
- Analytics will be opt-in (stricter than Capnolog's on-by-default) per ADR-002 §7.

## E. Features worth paying for later (D-03: nothing is paywalled now)

**Resident side** (individual willingness to pay is low while competitors are free; Capnolog and Anesto are free for
residents): attending-mode credentialing reports after graduation (Anesto charges attendings for this); board-prep
question bank (Follie charges $4.99/month for practitioners); unlimited paste-to-plan model calls beyond a fair-use
ceiling; fellowship packs.

**Program side** (where Capnolog charges): program console with class grid, pace and gaps; OR-board photo to proposed
assignments; CCC and milestone packets; case-mix heatmaps and rotation balancing; chase list and reminders; program
templates and institution knowledge base administration; audit trail exports; an assistant connection (MCP) for
coordinators; onboarding and roster import.
