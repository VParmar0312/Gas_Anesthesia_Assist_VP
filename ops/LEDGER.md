# Progress ledger: Gas 2.0

**Rules:** `studio-hq/standards/LEDGER-SPEC.md`. One row per unit of work; a row is `done` only when its evidence
exists; populate a phase's whole table before starting it; commit and push the ledger at the end of every phase and
before stopping. Recount with `python3 scripts/ledger.py`.

**Last updated:** 2026-11-28, `claude/gas-2-0-plan-vpqc9l`. Phase 0 plan session: research and specification only; no
product code changed.

## Summary

| Phase | Done | Total | State |
|---|---|---|---|
| A. Adopt the studio kit | 7 | 7 | Complete |
| 0. Plan (research and specification) | 8 | 8 | Complete |
| B. Baseline, design system and UI/UX | 0 | 25 | Not started; 6 blocked |
| C. Accounts, sync and backend | 0 | 21 | Not started; 3 blocked |
| D. Case log and ACGME filing | 2 | 41 | In progress; 3 blocked |
| E. Paste-to-plan | 0 | 26 | Not started; 2 blocked |
| F. Shared attending knowledge base | 0 | 13 | Not started |
| G. Calculators | 0 | 31 | Not started; 2 blocked |
| H. Regional anesthesia atlas | 0 | 22 | Not started; 1 blocked |
| I. Program director side | 0 | 20 | Not started |
| J. Knowledge features from textbook mining | 0 | 31 | Not started |
| K. Further ideation (evaluate and rank) | 0 | 11 | Not started |
| L. Hardening and release | 0 | 16 | Not started; 2 blocked |

**Next row:** Phase B, row "B-07 Information architecture for a resident's day" (todo)

**Working notes for the next run**

- Two codebases: `main` (25 Feb 2026 store snapshot at the repository root) and `backup/pre-appstore-rollback`
  (refurbishment in `expo/`). Nothing in B onward starts until GAS2-01 says which one 2.0 builds on.
- Counts follow the code: main's `mocks/drugs.ts` holds 67 drugs (README says "80+"); `mocks/crisisProtocols.ts` holds
  13 protocols (corrected 29 Nov 2026 from 26, which counted subtitles); the refurb holds 23 source-linked drugs, 44 withheld, 110 review entries.
- Phase J rows are the catalog features scored ICE ≥ 6.0 that belong in Gas; everything else stays in
  studio-hq `knowledge/anesthesia/FEATURE-MINING.md`.

## Corrections to existing clinical content

Every change to existing clinical wording, with its source (`studio-hq/standards/CLINICAL-CONTENT.md` §2).

| Page or unit | Old | New | Source | Commit |
|---|---|---|---|---|

## Phase tables

### Phase A. Adopt the studio kit

| Item | Status | Evidence | Notes |
|---|---|---|---|
| Fill Part 1 of AGENTS.md | done | `AGENTS.md` Part 1 | Both baselines described; rules block synced from studio rules v1 |
| Record starting checks in ops/HANDOFF.md | done | `ops/HANDOFF.md` §3 | main: `npm ci` exit 1 (no package-lock), no `check` script, `bun install` ok, `tsc` 1 error, lint 1 error 3 warnings; refurb: `npm ci` ok, `npm run check` 33/33, `release:check` exit 1 (110 entries) |
| Move existing review notes into ops/ | done | `ops/HANDOFF.md` §8 | The refurbishment docs stay on `backup/pre-appstore-rollback` under `expo/docs/`; HANDOFF lists them; they move with the code once GAS2-01 is decided |
| Write ops/DECISIONS.md from what the owner has already decided | done | `ops/DECISIONS.md` D-01–D-10 | From the owner's Gas 2.0 prompt, 28 Nov 2026 |
| Write ops/OWNER-REVIEW.md from open questions | done | `ops/OWNER-REVIEW.md` GAS2-01–GAS2-19 and §E paid-features list | GAS-01–GAS-06 from studio-hq carried over |
| Write ops/PLAN.md and the first real phase table | done | `ops/PLAN.md`; every phase table below | All phases B–L populated before building (LEDGER-SPEC §4.1) |
| Add this repo's row to studio-hq/PORTFOLIO.md and its items to OWNER-QUEUE.md | done | studio-hq branch `claude/gas-2-0-plan-vpqc9l` | Gas row and Gas section updated |

### Phase 0. Plan (research and specification)

| Item | Status | Evidence | Notes |
|---|---|---|---|
| 0.1 Competitive parity matrix | done | `ops/PARITY.md` (16 sources opened 2026-11-28) | Capnolog read from 59 site pages, store listing, Chrome listing; ACGME Case Logs reviews; Anesto, Follie, Case Log Helper, Unira listings. Capnolog extension retired (help page) though its store listing still mentions it |
| 0.2 ACGME rules summary | done | `ops/ACGME-RULES.md` | Non-endorsement policy, Terms of Use (robot clause quoted), 2026 PR 4.4.b–c minimums, 2027 revision diffed (minimums identical), FAQ counting rules. ADS-specific terms not readable (apps.acgme.org not allowed): GAS2-03 |
| 0.3 Filing architecture ADR | done | `ops/adr/ADR-001-acgme-filing.md` | In-app web view, device fills, resident submits, read-back, filed-only-on-confirmation, versioned field map, on-device health check with daily signal, extension and own-agent paths specified |
| 0.4 Privacy ADR and threat model | done | `ops/adr/ADR-002-privacy-phi.md`; `ops/THREAT-MODEL.md` (16 entry points) | Safe Harbor de-identification on device with review; P0–P6 data classes; E2EE private log; analytics opt-in |
| 0.5 Backend and accounts ADR | done | `ops/adr/ADR-003-backend-accounts.md` | Supabase recommended; pricing pages opened 2026-11-28; lag-anesthesia-subi uses Durable Objects, not D1 (prompt said D1) |
| 0.6 Regulatory memo | done | `ops/REGULATORY.md` | FDA CDS guidance 29 Jan 2026 read; App Store 1.4.1, 1.4.2, 4.8, 5.1.1, 5.1.2, 5.1.3 read. Flags: weight-based dose suggestions (1.4.2), crisis-screen patient-specific doses (Criterion 4), shipped pediatric outputs |
| 0.7 Textbook feature mining | done | studio-hq `knowledge/anesthesia/FEATURE-MINING.md` (641 rows, 64-item catalog) | Every indexed chapter, event, section and sheet title mapped; no PDF opened (titles were enough to judge each row) |
| 0.8 Plan and ledger for every phase | done | `ops/PLAN.md`; this file | Stop after Phase 0 (no product code this session) |

### Phase B. Baseline, design system and UI/UX

| Item | Status | Evidence | Notes |
|---|---|---|---|
| B-01 Apply the baseline decision | blocked |  | GAS2-01: build 2.0 on the refurbishment tree (`backup/pre-appstore-rollback`, `expo/`) or on `main` (25 Feb 2026 store snapshot)? |
| B-02 Carry the store identity onto the chosen tree | blocked |  | Waits for B-01 (GAS2-01). Name "Gas: Anesthesia Companion", bundle ID `app.rork.anesthassist-medical-suite`, version 2.0.0, icons, privacy and support URLs; never change the bundle ID (it is the App Store record) |
| B-03 Remove Rork tooling; set up EAS build | blocked |  | GAS2-15: keep the Rork project or move to EAS under the owner's Apple account? |
| B-04 One package manager, committed lockfile, green `npm run check` | blocked |  | Waits for B-01 (GAS2-01). Record test, type and lint counts before and after |
| B-05 CI workflow | blocked |  | Waits for B-01 (GAS2-01). Type-check, lint, unit tests, content check, `scripts/ledger.py check` on every push |
| B-06 Dependency remediation | blocked |  | Waits for B-01 (GAS2-01). GAS-03; refurb audit 26 Sep 2026: 17 findings (16 moderate, 1 high in Metro image-size); before/after counts |
| B-07 Information architecture for a resident's day | todo |  | `ops/design/IA.md`: Tonight (plan), In the OR (case, tools, crisis reference), After the case (log, file), Library, Progress |
| B-08 Design tokens, light and dark | todo |  | Color, type, spacing, radius; contrast ≥ 4.5:1 for text pairs, tested |
| B-09 Dynamic Type to the largest accessibility size | todo |  | Every screen usable at AX5; screenshots as evidence |
| B-10 VoiceOver labels, roles and states | todo |  | Every control; checked state, expanded state, values |
| B-11 One-handed reach and 48-point targets | todo |  | Primary actions in the bottom third |
| B-12 Haptics on log, save and file | todo |  | expo-haptics; off when the system setting is off |
| B-13 Reduced motion everywhere | todo |  | Shared listener (refurb MotionStack) |
| B-14 Face ID app lock on by default | todo |  | Parity with Capnolog; 5-minute default; turning off needs authentication |
| B-15 Component library | todo |  | Buttons, rows, chips, steppers, numeric keypad, segmented control, cards, banners, sheets |
| B-16 Navigation shell per the IA | todo |  | Stable deep links; legacy routes redirect |
| B-17 Today screen | todo |  | Tonight's prep, today's planned cases, unfiled count, pace hint |
| B-18 Onboarding | todo |  | Role, program, training year, rotation schedule; every step skippable |
| B-19 Settings | todo |  | Appearance, units, input style (keypad or slider), lock, data and privacy, sources and about |
| B-20 Empty, loading, error and offline states | todo |  | Every screen |
| B-21 Screenshot harness at three iPhone sizes | todo |  | iPhone SE (3rd gen) 375×667 pt, iPhone 15 393×852 pt, iPhone 15 Pro Max 430×932 pt; light and dark; synthetic data only |
| B-22 Screenshot review and fixes | todo |  | Before and after captures for each finding |
| B-23 Support and privacy pages current | todo |  | Guideline 1.5 (the earlier support-URL rejection): contact on the page; page live |
| B-24 Independence and judgment copy | todo |  | REGULATORY §3; ACGME-RULES §1.1 wording; no "needs review" text in the product |
| B-25 Accessibility baseline audit | todo |  | Automated pass on the web export plus a VoiceOver checklist; counts before Phase L |

### Phase C. Accounts, sync and backend

| Item | Status | Evidence | Notes |
|---|---|---|---|
| C-01 Apply the backend decision | blocked |  | GAS2-06: Supabase (recommended), Cloudflare Workers + D1, or Firebase |
| C-02 Create dev and prod projects | blocked |  | Owner creates the accounts (2FA on); agents never create accounts (PRIVACY-SECURITY §3) |
| C-03 Schema migrations | todo |  | ADR-003 §4 tables |
| C-04 Row-level security and policy tests | todo |  | Every table; cross-program and cross-user denial tests |
| C-05 Sign in with Apple (native) | todo |  | App Store 4.8 |
| C-06 Email one-time code sign-in | todo |  | Personal address advised (hospital mail ends with training) |
| C-07 Google sign-in | todo |  | Only alongside Sign in with Apple |
| C-08 In-app account deletion, end to end | todo |  | App Store 5.1.1(v); server and device tested separately |
| C-09 Encrypted local store and migration | todo |  | Keychain key; migrate `anesthesia_case_logs`, `anesthesia_acgme_requirements` (main) and `gas:*` keys (refurb) with backup-before-write; closes GAS-05 |
| C-10 Sync engine | todo |  | Change log, push/pull, conflict rules; simulated offline tests |
| C-11 End-to-end encrypted vault for the private log | todo |  | Key wrap, recovery key, new-device restore; server holds ciphertext only (test) |
| C-12 De-identified copy sync, on by default | todo |  | D-04; one switch turns it off and purges the server copy (test) |
| C-13 Offline-first verification | todo |  | Airplane mode: every clinical feature works; LLM parts queue |
| C-14 LLM proxy | todo |  | Server-side de-identification recheck, size and rate limits, schema validation |
| C-15 Proxy never logs request bodies | todo |  | Evidence: platform log settings plus a test request |
| C-16 LLM provider and retention recorded | blocked |  | GAS2-11: provider, model, zero-retention setting, cost ceiling |
| C-17 Field-map health signal and daily alert | todo |  | ADR-001 §5; structure hashes only |
| C-18 Analytics and crash reports, opt-in | todo |  | Enum events; scrubber; off by default |
| C-19 Privacy policy rewritten to match the code | todo |  | Retention and deletion stated; App Store privacy label matches |
| C-20 Backend security review | todo |  | PRIVACY-SECURITY §7 checklist |
| C-21 Separate environments and server backups | todo |  | Preview never uses production data |

### Phase D. Case log and ACGME filing

| Item | Status | Evidence | Notes |
|---|---|---|---|
| D-01 ACGME rules data file | todo |  | `content/acgme/rules.v1.json` from ACGME-RULES §2–3 with PR section and effective date per row; tests for nesting |
| D-02 Case model matching the ACGME form | todo |  | ACGME-RULES §4 fields; Procedures and Pain bodies |
| D-03 Migrate existing case logs | todo |  | Legacy facts become cases marked for reconciliation; old counters never trusted |
| D-04 Correct the minimums shown | todo |  | Corrections table: main shows non-ACGME rows (Total 600, difficult intubations, lines, ICU months) and wrong pediatric numbers; needs GAS2-02 for the shipped build |
| D-05 Two-tap case entry | todo |  | Template or last case → confirm |
| D-06 Partial cases and the "will count" indicator | todo |  | Shows which ACGME categories a case will count toward |
| D-07 Templates | todo |  | Create from a case; starter templates (OB epidural, cesarean, peds, cardiac CPB, regional, GI) |
| D-08 Copy last case and same block again | todo |  | Private note never copied; age band confirmed |
| D-09 Sites, attendings, surgeons and rooms lists | todo |  | Attending carries the exact name the ACGME form expects |
| D-10 Rotation schedule and calendar import | todo |  | 13 blocks; ICS import |
| D-11 Rotation-aware form and learned defaults | todo |  | Rotation's techniques first; usual technique, site, attending after 3 cases |
| D-12 Private note with identifier check | todo |  | ADR-002 §4 rules before save |
| D-13 Private complications and tags | todo |  | K48; M&M, research, case report, teaching; never sent to ACGME |
| D-14 Undo and 30-day trash | todo |  |  |
| D-15 End-of-shift reminders | todo |  | Off until turned on |
| D-16 Progress against minimums with pace and forecast | todo |  | Residency and this year; deficits first; citation per row |
| D-17 National averages beside minimums | blocked |  | GAS2-13: the ACGME national Case Log report for anesthesiology (source and access) |
| D-18 Edited targets badged as differing | todo |  |  |
| D-19 Category explainer | todo |  | K64: which category a case type falls in, with the PR citation |
| D-20 Field map v1 | todo |  | ADR-001 §4 from ACGME-RULES §4 |
| D-21 Mock ACGME pages for tests | todo |  | Built from the field map, never copied from ACGME HTML |
| D-22 Embedded ACGME web view | todo |  | Host allowlist `*.acgme.org`, visible host, other hosts open in Safari |
| D-23 Fill script with URL allowlist | todo |  | Never loaded on sign-in or account pages |
| D-24 Read-back and match card | todo |  | "All N match", "K to set", "K to check", "Show me" |
| D-25 Filed status from read-back only | todo |  | State machine and tests (ADR-001 §6) |
| D-26 Batch filing | todo |  | "Filing 2 of 5", skip case |
| D-27 Structure check and copy-fields fallback | todo |  | ADR-001 §5, §7 |
| D-28 Reconciliation import | todo |  | Already in your log / new from ACGME / needs resolution, with field diff |
| D-29 Training-year mismatch warnings | todo |  | "Fix my year" and "See the cases"; Gas never edits ACGME |
| D-30 Filing safety tests | todo |  | ADR-001 §10: no submit, no credential access, allowlists |
| D-31 Live-form verification by a consenting resident | blocked |  | GAS2-16: the owner has no ACGME Case Log account until residency (2027); a resident tester is needed |
| D-32 Tonight's board: paste the OR board, one plan per case | todo |  | On-device parser; no patient fields kept (ADR-002) |
| D-33 Log all ready | todo |  | Only complete cases dated today |
| D-34 Case-list import with de-identification | todo |  | Paste, CSV or PDF; every row shown; duplicates skipped; nothing written until "Add N" |
| D-35 Export: CSV, JSON and credentialing PDF | todo |  | CSV formula escaping kept from refurb |
| D-36 Graduation export prompt | todo |  | ACGME logs become view-only after archival |
| D-37 Desktop extension specification | done | `ops/adr/ADR-001-acgme-filing.md` §8 | Build decision is row K-09 |
| D-38 Resident's own agent queue specification | done | `ops/adr/ADR-001-acgme-filing.md` §9 | Queue and result schemas specified |
| D-39 Build the resident's own agent queue export | blocked |  | GAS2-04 (owner approval) after GAS2-03 (ACGME terms) |
| D-40 Independence copy and banned-phrase check | todo |  | No "endorsed", "ensures compliance", "meets ACGME standards" anywhere (test) |
| D-41 End-to-end test: log, file, confirm, reconcile on the mock | todo |  |  |

### Phase E. Paste-to-plan

| Item | Status | Evidence | Notes |
|---|---|---|---|
| E-01 Paste-to-plan specification and output schema | todo |  | Six outputs; JSON schema; what is on-device vs model |
| E-02 De-identifier module | todo |  | ADR-002 §4; pure TypeScript; unit tests per identifier type |
| E-03 De-identification golden set and recall report | todo |  | 200 synthetic snippets; thresholds per GAS2-07 |
| E-04 Review screen (original vs de-identified) | todo |  | Counts, highlights, restore, mark missed |
| E-05 Consent per AI feature | todo |  | App Store 5.1.2(i) |
| E-06 On-device rules extraction baseline | todo |  | Procedure, ASA, age band, weight, height, airway plan, technique, attending; works offline |
| E-07 Golden set of ≥ 50 synthetic case plans | todo |  | Normal, boundary, invalid, out-of-scope; expected outputs; also the research-lab paper dataset |
| E-08 Clinician approval of the golden set | blocked |  | GAS2-14: named clinician reviewer (CLINICAL-CONTENT §9.1) |
| E-09 Evaluation harness with per-field accuracy | todo |  | Model and prompt version recorded; re-run on every change |
| E-10 Model extraction v1 through the proxy | todo |  | Schema-validated; pasted text as data, never as instructions |
| E-11 Refusal, out-of-scope and injection tests | todo |  |  |
| E-12 Output 1: ACGME log draft | todo |  | Mapped to rules.v1 categories |
| E-13 Output 2: extended private log | todo |  | Fields ACGME does not track |
| E-14 Output 3: case-specific to-do list | todo |  | Each item shows its trigger phrase and source |
| E-15 Attending preferences in the to-do list | todo |  | Needs Phase F |
| E-16 Output 4: calculators pre-filled | todo |  | Ideal, adjusted, lean body weight; ETT size and depth (adult); MABL; dilutions; infusion rate; dose arithmetic and LA maximums per GAS2-09 |
| E-17 Output 4: risk scores pre-filled | todo |  | RCRI, STOP-Bang, Apfel, ARISCAT; missing inputs shown, never assumed |
| E-18 Output 5: case-specific MS MAIDS checklist | todo |  | Machine, Suction, Monitors, Airway, IV, Drugs, Special |
| E-19 Procedure primer attached | todo |  | Needs J-K01 |
| E-20 Curated society guideline index | todo |  | Guideline, body, year, URL; link check test |
| E-21 Output 6: live literature (PubMed) through the proxy | todo |  | 2–5 items with real links; failure says so |
| E-22 Citation validity test | todo |  | Every PMID resolves; no invented citation (100%) |
| E-23 "About this result" sheet | todo |  | Model, prompt version, measured accuracy, date (REGULATORY §3) |
| E-24 Accuracy report and release threshold | blocked |  | GAS2-07: thresholds per field |
| E-25 Offline behavior | todo |  | Rules outputs offline; model and literature queue |
| E-26 Cost per plan measured | todo |  | Tokens and dollars per plan on the golden set |

### Phase F. Shared attending knowledge base

| Item | Status | Evidence | Notes |
|---|---|---|---|
| F-01 Knowledge base specification and moderation policy | todo |  |  |
| F-02 Institution-scoped schema and policies | todo |  | RLS isolation tests |
| F-03 Structured entry editor | todo |  | Induction, airway, lines, blocks, teaching style, room setup asks |
| F-04 PHI and professional-tone check with a golden set | todo |  | Refuse entries that read like a case |
| F-05 No contributor names on entries | todo |  | Credited to the program |
| F-06 Attending view and claim | todo |  | Verification method to choose (institution email code) |
| F-07 Attending correct and hide | todo |  |  |
| F-08 Report, block and moderation queue | todo |  | App Store 1.2 user-generated content |
| F-09 Surfaced when a plan names the attending | todo |  | With E-15 |
| F-10 Offline cache of the institution knowledge base | todo |  |  |
| F-11 Dictated notes on the device | todo |  | iOS Speech on-device |
| F-12 Share templates and room lists with the program | todo |  |  |
| F-13 Tenancy isolation tests | todo |  |  |

### Phase G. Calculators

| Item | Status | Evidence | Notes |
|---|---|---|---|
| G-01 Calculator framework | todo |  | Registry, explicit units, formula and source shown, results clear on any change |
| G-02 Keypad or slider input, choice remembered | todo |  |  |
| G-03 Body weights: IBW, PBW, adjusted, lean, BMI, BSA | todo |  | K29; Devine, ARDSNet, Janmahasatian, Mosteller; fixtures |
| G-04 Adult ETT size and depth | todo |  | Pediatric sizing withheld (D-05) |
| G-05 Estimated blood volume | todo |  | Coefficient shown and chosen by the user |
| G-06 Maximum allowable blood loss | todo |  |  |
| G-07 Maintenance fluids (4-2-1) | todo |  | No automatic NPO replacement |
| G-08 Expected rise per unit | todo |  |  |
| G-09 Dilution builder | todo |  |  |
| G-10 Infusion rate from a user-entered dose | todo |  |  |
| G-11 Dose to volume and percent to mg/mL | todo |  |  |
| G-12 Local anesthetic maximum by product | blocked |  | GAS2-09 (App Store 1.4.2) |
| G-13 Alveolar gas and A–a gradient | todo |  | K10 |
| G-14 P/F ratio, dead space, shunt fraction | todo |  | K10 |
| G-15 Oxygen content and delivery | todo |  | K10 |
| G-16 Tidal volume by predicted weight and driving pressure | todo |  | K10 |
| G-17 MAP, SVR, PVR, cardiac index | todo |  |  |
| G-18 Coronary and cerebral perfusion pressure | todo |  |  |
| G-19 QTc | todo |  |  |
| G-20 Corrected sodium and calcium | todo |  |  |
| G-21 Acid–base worksheet | todo |  | K23; refurb worksheet kept |
| G-22 Age-adjusted MAC | todo |  | K34 |
| G-23 Oxygen cylinder time | todo |  | K61 |
| G-24 Burn fluid arithmetic | todo |  | Parkland and modified Brooke |
| G-25 RCRI | todo |  | K20 |
| G-26 STOP-Bang | todo |  | K20; unanswered never counts as no (refurb rule) |
| G-27 Apfel and PONV prophylaxis level | todo |  | K25; Fifth consensus 2025 |
| G-28 ARISCAT | todo |  | K20 |
| G-29 Functional capacity (DASI to METs) | todo |  | K20; link to the planned METs app (K-07) |
| G-30 Fresh gas flow and carbon footprint | todo |  | K60 |
| G-31 Shared calculator package with lag-anesthesia-subi | blocked |  | studio-hq HQ-02 (D2 shared clinical content) |

### Phase H. Regional anesthesia atlas

| Item | Status | Evidence | Notes |
|---|---|---|---|
| H-01 Block priority by CA-1/CA-2 frequency | todo |  | Rank from ACGME categories (PNB 40, epidural 40, spinal 40) and program block mix; cite |
| H-02 Image licence policy and credits page | todo |  | CC BY, CC BY-SA, public domain or original only; no NYSORA, textbook or other copyrighted images |
| H-03 Image sourcing and licence records | todo |  | One record per image: source URL, licence, author, changes |
| H-04 Labelled and unlabelled image toggle | todo |  | Slide or toggle; VoiceOver describes the structures |
| H-05 LA choice and volume with a weight-based maximum check | blocked |  | GAS2-09 (App Store 1.4.2); links to LAST |
| H-06 LAST management card | todo |  | Reference only (REGULATORY: crisis screens give no patient-specific directive) |
| H-07 Interscalene | todo |  | Indications, anatomy, image, probe, position, needle, LA, complications, tips |
| H-08 Supraclavicular | todo |  |  |
| H-09 Infraclavicular | todo |  |  |
| H-10 Axillary | todo |  |  |
| H-11 Femoral | todo |  |  |
| H-12 Adductor canal | todo |  |  |
| H-13 Popliteal sciatic | todo |  |  |
| H-14 Erector spinae plane | todo |  |  |
| H-15 Transversus abdominis plane | todo |  |  |
| H-16 Rectus sheath | todo |  |  |
| H-17 PECS and serratus anterior | todo |  |  |
| H-18 Quadratus lumborum | todo |  |  |
| H-19 iPACK | todo |  |  |
| H-20 Neuraxial: spinal, epidural, CSE anatomy and landmarks | todo |  |  |
| H-21 Ultrasound physics primer | todo |  | K63 |
| H-22 Content check against Hadzic per block | todo |  | Check only; never reuse its questions |

### Phase I. Program director side

| Item | Status | Evidence | Notes |
|---|---|---|---|
| I-01 Program director pain ranking | todo |  | Rank CCC/milestone prep, case-mix heatmaps, rotation balancing, education requests, assignment; evidence per item |
| I-02 Web dashboard stack | todo |  | Next.js on the chosen backend, or Expo web; decide in the row |
| I-03 Program staff sign-in and roles | todo |  | PD, APD, coordinator; second factor |
| I-04 Resident to program linking | todo |  | Program code; resident sees what the program sees |
| I-05 Class grid against minimums and pace | todo |  | From the de-identified copy (D-04) |
| I-06 Resident detail | todo |  |  |
| I-07 Gaps and suggested case types | todo |  |  |
| I-08 OR board photo to rooms and cases | todo |  | On-device OCR and de-identification (THREAT-MODEL T16); golden set of synthetic board photos |
| I-09 Constraint model | todo |  | Call, post-call, rotation, attending pairing |
| I-10 Placement proposal with reasons | todo |  | Closes minimum gaps; shows why each placement |
| I-11 PD approves and exports | todo |  | A person applies every change |
| I-12 CCC and milestone preparation packet | todo |  |  |
| I-13 Case-mix heatmaps | todo |  |  |
| I-14 Rotation balancing | todo |  |  |
| I-15 Education requests from residents | todo |  |  |
| I-16 Chase list and one-reminder rule | todo |  |  |
| I-17 Small-cell suppression tests | todo |  | Aggregates under 3 suppressed |
| I-18 Audit trail | todo |  |  |
| I-19 Assistant connection evaluation | todo |  | Propose-only tools, as Capnolog does; decide whether to build |
| I-20 Program onboarding guide | todo |  |  |

### Phase J. Knowledge features from textbook mining

| Item | Status | Evidence | Notes |
|---|---|---|---|
| J-K15 Malignant hyperthermia reference with dantrolene formulation arithmeti | todo |  | ICE 7.7; 2 chapter rows in FEATURE-MINING; reference only, no time-critical directive (GAS2-10) |
| J-K07 Daily machine checkout checklist | todo |  | ICE 7.0; 4 chapter rows in FEATURE-MINING |
| J-K30 Airway plan | todo |  | ICE 7.0; 9 chapter rows in FEATURE-MINING |
| J-K31 Positioning injury checklist by position | todo |  | ICE 7.0; 2 chapter rows in FEATURE-MINING |
| J-K32 OR fire risk assessment and prevention checklist | todo |  | ICE 7.0; 2 chapter rows in FEATURE-MINING |
| J-K33 Neuromuscular monitoring and reversal guide | todo |  | ICE 7.0; 7 chapter rows in FEATURE-MINING |
| J-K01 Procedure primer for each surgical procedure | todo |  | ICE 6.7; 72 chapter rows in FEATURE-MINING; Jaffe 6e, one primer per procedure group, original words |
| J-K02 Comorbidity card per disease | todo |  | ICE 6.7; 12 chapter rows in FEATURE-MINING |
| J-K05 Crisis card for this event | todo |  | ICE 6.7; 78 chapter rows in FEATURE-MINING; Stanford Emergency Manual linked, not reproduced; sub-I simulator scenarios linked |
| J-K08 Obstetric pathway | todo |  | ICE 6.7; 47 chapter rows in FEATURE-MINING |
| J-K11 Lung-protective and one-lung ventilation helper | todo |  | ICE 6.7; 4 chapter rows in FEATURE-MINING |
| J-K26 PACU card | todo |  | ICE 6.7; 3 chapter rows in FEATURE-MINING |
| J-K35 Drug library card | todo |  | ICE 6.7; 20 chapter rows in FEATURE-MINING |
| J-K37 Cardiac surgery pathway | todo |  | ICE 6.7; 6 chapter rows in FEATURE-MINING |
| J-K38 Thoracic pathway | todo |  | ICE 6.7; 3 chapter rows in FEATURE-MINING |
| J-K42 Trauma and burns | todo |  | ICE 6.7; 3 chapter rows in FEATURE-MINING |
| J-K43 Endocrine perioperative card | todo |  | ICE 6.7; 8 chapter rows in FEATURE-MINING |
| J-K04 Context-sensitive half-time explorer | todo |  | ICE 6.3; 6 chapter rows in FEATURE-MINING |
| J-K09 Neuroanesthesia pathway | todo |  | ICE 6.3; 21 chapter rows in FEATURE-MINING |
| J-K17 Monitoring waveform atlas | todo |  | ICE 6.3; 18 chapter rows in FEATURE-MINING |
| J-K24 Electrolyte disorder cards | todo |  | ICE 6.3; 2 chapter rows in FEATURE-MINING |
| J-K40 Non-operating-room anesthesia guide | todo |  | ICE 6.3; 9 chapter rows in FEATURE-MINING |
| J-K41 Ambulatory and office-based card | todo |  | ICE 6.3; 4 chapter rows in FEATURE-MINING |
| J-K51 Antibiotic prophylaxis by procedure | todo |  | ICE 6.3; 4 chapter rows in FEATURE-MINING |
| J-K52 Temperature management card | todo |  | ICE 6.3; 2 chapter rows in FEATURE-MINING |
| J-K54 Equipment fault finder | todo |  | ICE 6.3; 19 chapter rows in FEATURE-MINING |
| J-K60 Fresh gas flow and carbon footprint calculator | todo |  | ICE 6.3; 3 chapter rows in FEATURE-MINING |
| J-K06 ACLS / PALS / neonatal flow viewer | todo |  | ICE 6.0; 26 chapter rows in FEATURE-MINING; AHA figures need a licence |
| J-K28 Older-patient card | todo |  | ICE 6.0; 4 chapter rows in FEATURE-MINING |
| J-K44 Renal and hepatic disease cards with drug cautions | todo |  | ICE 6.0; 8 chapter rows in FEATURE-MINING |
| J-K53 Pediatric crisis cards | todo |  | ICE 6.0; 9 chapter rows in FEATURE-MINING; reference only, no time-critical directive (GAS2-10) |

### Phase K. Further ideation (evaluate and rank)

| Item | Status | Evidence | Notes |
|---|---|---|---|
| K-01 Home Screen widget for today's cases | todo |  | Evaluate and rank: memo with effort, privacy and ICE |
| K-02 Siri Shortcut "log my last case" | todo |  | Evaluate |
| K-03 Live Activity case timer | todo |  | Evaluate; a clock, not a drug timer |
| K-04 Attending mode | todo |  | Evaluate: credentialing log, supervision, teaching |
| K-05 CA-1 orientation path | todo |  | Evaluate with studio-hq backlog #3 |
| K-06 Board-prep spaced repetition with Anki export | todo |  | K46; original questions only |
| K-07 Preop METs-transfer app integration | todo |  | Studio backlog #1; evaluate an import format |
| K-08 Co-resident plan and case sharing | todo |  | End-to-end encrypted, keys verified in person (Capnolog has it in development) |
| K-09 Desktop extension build decision | todo |  | ADR-001 §8; only if residents ask |
| K-10 Fellowship minimum tables | todo |  | Cardiothoracic, pediatric, OB, critical care, regional, pain |
| K-11 Android release | todo |  | Evaluate; Expo builds both |

### Phase L. Hardening and release

| Item | Status | Evidence | Notes |
|---|---|---|---|
| L-01 End-to-end framework and first flow | todo |  | Maestro or Detox; decide in the row |
| L-02 End-to-end flows for every core task | todo |  | Log, file (mock), reconcile, paste-to-plan, calculators, atlas, settings, delete account |
| L-03 Accessibility audit on devices | todo |  | VoiceOver, largest Dynamic Type, contrast; before/after against B-25 |
| L-04 Performance budgets | todo |  | Cold start and time-to-log a case, before and after |
| L-05 Offline device test | todo |  | Signed build in airplane mode |
| L-06 Interruption, background and kill tests | todo |  | GAS-02 |
| L-07 Security and privacy release checklist | todo |  | PRIVACY-SECURITY §7 |
| L-08 Clinical release gate green | blocked |  | GAS-01 and GAS2-14: named reviewers and acceptance fixtures |
| L-09 Copy check | todo |  | Banned endorsement phrases; judgment reminder; model-generated labels |
| L-10 App Store review notes | todo |  | Audience, sources, withheld outputs, no PHI, 1.4.1 and 1.4.2 |
| L-11 Re-read the App Review Guidelines at submission | todo |  |  |
| L-12 TestFlight beta with residents | blocked |  | GAS2-16: resident testers and consent |
| L-13 Privacy label matches the code | todo |  |  |
| L-14 Support URL check | todo |  |  |
| L-15 LLM accuracy re-measured on the release model | todo |  |  |
| L-16 Release and rollback plan | todo |  |  |

