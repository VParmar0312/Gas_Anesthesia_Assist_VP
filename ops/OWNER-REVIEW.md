# What needs the owner (29 November 2026, second update)

Every open question and decision for the owner in this repository. **Nothing here is shown in the product.** Each item
says where it lives, what the choice is, and what happens if nothing is decided. When the owner answers, move the item
to `ops/DECISIONS.md` (with the date and his words) and delete it here. Mirrored in `studio-hq/OWNER-QUEUE.md`.

Grouped by what the owner has to do. Newest first within each group. Answered on 29 Nov 2026 and moved to
`ops/DECISIONS.md`: GAS2-01 (D-11), GAS2-02, GAS2-09, GAS2-10 (D-12, D-14), GAS2-03 and GAS2-04 (D-13), GAS2-06 (D-15),
GAS2-11 provider (D-16), GAS2-16 (D-17). Answered later on 29 Nov 2026: GAS2-11 cost ceilings and AI scope (D-21–D-24),
GAS2-14 names before launch (D-25), GAS2-15 build tooling (D-26, ADR-004). Answered 30 Nov 2026: GAS2-21 (D-27, the owner
stays the account holder). GAS2-15 and GAS2-20 are in progress on the owner's side. Nothing open blocks building.

---

## A. Decide

| ID | Raised | Item | Choices | If undecided | Evidence |
|---|---|---|---|---|---|
| GAS2-05 | 2026-11-28 | Accept ADR-001 (filing) and ADR-002 (privacy, de-identification) | Accept / change | They guide the build as proposals; changes later cost rework | `ops/adr/` |
| GAS2-07 | 2026-11-28 | Release thresholds for AI features | Proposed: de-identification recall ≥ 99% overall and 100% for MRN and date of birth; extraction ≥ 95% per ACGME field, ≥ 90% for other fields; citation validity 100% | E-24 blocked; nothing ships | ADR-002 §4; D-09 |
| GAS2-12 | 2026-11-28 | Off-pump cardiac minimum | Capnolog shows "off-pump (no CPB) 10"; the 2026 PR text states 20 cardiac with 10 on bypass and no off-pump number. Gas shows only what the PR states, unless you know a Review Committee document that says otherwise | Gas shows 20 / 10 only | `ops/ACGME-RULES.md` §2 |
| GAS2-17 | 2026-11-28 | Product name: keep "Gas: Anesthesia Companion" for 2.0 | Keep / change | Kept | `app.json` |
| GAS2-18 | 2026-11-28 | Shared content with lag-anesthesia-subi (studio D2, HQ-02) | Decide in studio-hq | G-31 blocked; Gas keeps its own calculators | studio-hq `ops/DECISIONS.md` |
| GAS-06 | 2026-11-27 | Gas 2.0 scope relative to D1/D2 | Answered in part by the 2.0 prompt; D1/D2 still open | — | studio-hq HQ-07 |

## B. Switch on or set up (owner accounts, keys, people)

| ID | Raised | Item | Steps for the owner | If not done | Evidence |
|---|---|---|---|---|---|
| GAS2-15 | 2026-11-29 | Move the build to EAS (D-26). **In progress (owner, from 30 Nov 2026); he will say when it is done** | Follow `ops/guides/BUILD-MIGRATION.md` steps 1–10 on your Mac (about 2 hours); then tell a session the TestFlight build number | B-03a blocked; no TestFlight build | ADR-004 |
| GAS2-20 | 2026-11-29 | Anthropic Console organization for Gas. **In progress (owner), after GAS2-15** | Create (or use) an Anthropic Console organization; make `gas-dev` and `gas-prod` workspaces; set spend limits (dev $50, prod per D-21); ask Anthropic for zero data retention on the prod workspace; keys go into the backend secret store only (a session can request them with the credential tool) | C-24 blocked; no model calls from the app | ADR-005 §5 |
| GAS2-22 | 2026-11-30 | The ASRA antithrombotic guideline, 5th edition (Kopp et al., Reg Anesth Pain Med 2026;51(11):1233–1261, doi 10.1136/rapm-2024-105766), for row V-calc Anticoagulant table and GAS2-C3 | Either put the PDF in the studio Drive library (a session downloads it by file ID), or allow `rapm.bmj.com` (and `doi.org`) in the cloud environment's network list. PubMed lists it without an abstract or PubMed Central full text; the publisher host is refused by this environment | The v1 anticoagulation table stays as it is, unverified; GAS2-C3 stays open | PubMed record 39880411, checked 30 Nov 2026 |
| GAS2-13 | 2026-11-28 | ACGME national Case Log report for anesthesiology (for "national average beside the minimum") | Find out whether it is public (ACGME "Case Log Graduate Statistics") or ask a program coordinator for the current report; give a session the file or URL | D-17 blocked; Gas shows minimums without national averages | `ops/ACGME-RULES.md` §6 |
| GAS2-08 | 2026-11-28 | Regulatory check: FDA's mobile medical apps policy (not re-read) and, if you want certainty, a short regulatory counsel review of `ops/REGULATORY.md` | Say "re-read it" (a session) or name counsel | Memo stands as written | `ops/REGULATORY.md` |
| GAS2-19 | 2026-11-28 | Licences: AHA algorithm figures; any atlas image not openly licensed | Ask AHA for permission or accept link-and-summarize | Link and summarize only | `ops/REGULATORY.md` |
| GAS-02 | 2026-09-26 | Real-device verification with a signed build | Devices and Apple signing | No submission of 2.0 | refurb `VERIFICATION.md` |
| GAS-03 | 2026-09-26 | Dependency remediation | Approve (now row B-06) | — | — |
| GAS-05 | 2026-11-27 | Case log privacy (unencrypted AsyncStorage) | Planned fix: row C-09 (encrypted store) | — | ADR-002 §6 |
| GAS-01 | 2026-09-26 | Clinical approval for the 110 entries | D-25: names recorded before launch (L-08) | — | — |

## C. Clinical content for an attending to review

| ID | Raised | Unit | Site says | Source says | Note |
|---|---|---|---|---|---|
| GAS2-C3 | 2026-11-30 | Anticoagulation table (v1.0.0; now also shown inside the 2.0 checklist): enoxaparin prophylactic restart | "4 hours post-op (single-shot); 24h (catheter removal)"; the table also cites "ASRA 2018" (4th edition) | Not re-read this session. The agent's recollection of ASRA is the reverse order: first prophylactic dose about 12 h after the neuraxial puncture, and about 4 h after catheter removal. Row V-calc Anticoagulant table checks it against the ASRA 5th edition (2025) | Unchanged until checked against the guideline text (D-12); raised first because it concerns neuraxial bleeding |
| GAS2-C2 | 2026-11-30 | Pediatric sizing and doses (v1.0.0 screen, and the 2.0 pediatric workspace that now shows the same values): succinylcholine | 2 mg/kg when **weight < 2 kg**, otherwise 1.5 mg/kg (`utils/pediatricV1.ts`) | Not yet read against a source; row V-drug Succinylcholine will compare M&M 7e, Barash 9e and the label | A kilogram threshold of 2 is below almost every patient this screen serves, so 2 mg/kg is effectively never shown; an age threshold (infants) may have been intended. Unchanged until a source and an attending decide (D-12) |
| GAS2-C1 | 2026-11-28 | ACGME minimums shown in the store build (not clinical content: these are the ACGME's published numbers, so D-04 corrects them with the citation) | Total 600; peds <3 y 30, 3–12 y 40; difficult intubations 20; arterial lines 40; central lines 20; ICU months 4 | 2026 PR 4.4.b–c: <12 y 100 (of which <3 y 20, of which <3 mo 5); no total, airway or line minimums | Correction planned in D-04 once GAS2-02 is answered |

## D. Known and deliberate (no action unless the owner wants one)

- No product code changed in the Phase 0 session (studio rules §8, plan before build). Building began 29 Nov 2026.
- The Capnolog comparison cites Capnolog's own pages, including its comparison table; those cells are its claims.
- Analytics will be opt-in (stricter than Capnolog's on-by-default) per ADR-002 §7.
- ACGME filing runs on the device (D-13 note): the resident's ACGME session never reaches a Gas server.

## E. Features worth paying for later (D-03: nothing is paywalled now)

Owner's pricing intent (D-24, 29 Nov 2026): at least $50 per user seat and $200–1,000 for the institutional seat and
data, possibly freemium later, all free at the start. Packaging memo: row K-15.

**Resident side** (individual willingness to pay is low while competitors are free; Capnolog and Anesto are free for
residents): attending-mode credentialing reports after graduation (Anesto charges attendings for this); board-prep
question bank (Follie charges $4.99/month for practitioners); unlimited paste-to-plan model calls beyond a fair-use
ceiling; fellowship packs.

**Program side** (where Capnolog charges): program console with class grid, pace and gaps; OR-board photo to proposed
assignments; CCC and milestone packets; case-mix heatmaps and rotation balancing; chase list and reminders; program
templates and institution knowledge base administration; audit trail exports; an assistant connection (MCP) for
coordinators; onboarding and roster import.
