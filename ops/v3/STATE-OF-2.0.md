# State of Gas 2.0 (generated for 3.0 planning)

**Generated:** 2026-12-13 from commit `9826ada` by `python3 scripts/state_brief.py`. Do not edit by hand; regenerate before each planning session.

**Read with:** `AGENTS.md` (rules), `ops/PLAN.md` (2.0 goals and build order), `ops/DECISIONS.md` (full text of
the decisions listed below), `ops/OWNER-REVIEW.md` (open owner questions), `ops/PARITY.md` (competitors).

## 1. Size of the app today

| Measure | Count | How counted |
|---|---|---|
| Route files | 49 | `.tsx` files under `expo/app/` |
| Content modules | 131 | `.ts`/`.json` under `expo/content/` |
| Test files | 183 | `expo/tests/*.test.ts` |
| Test cases (static count) | 1094 | `test(` or `it(` at line start; `npm test` reports the run count |
| Supabase migrations | 5 | `supabase/migrations/*.sql` |
| Edge functions | 1 | `supabase/functions/*` |

## 2. Ledger by phase

| Phase | Done | Total | In progress | Blocked | To do |
|---|---|---|---|---|---|
| A. Adopt the studio kit | 7 | 7 | 0 | 0 | 0 |
| 0. Plan (research and specification) | 8 | 8 | 0 | 0 | 0 |
| S. 2.0 finish line: the redesign in build packets (D-59) | 1 | 18 | 1 | 0 | 16 |
| B. Baseline, design system and UI/UX | 74 | 94 | 1 | 4 | 15 |
| C. Accounts, sync and backend | 12 | 41 | 1 | 1 | 27 |
| D. Case log and ACGME filing | 68 | 75 | 1 | 1 | 5 |
| E. Paste-to-plan | 51 | 70 | 2 | 4 | 13 |
| F. Shared attending knowledge base | 0 | 14 | 0 | 0 | 14 |
| G. Calculators | 44 | 46 | 0 | 1 | 1 |
| H. Regional anesthesia atlas | 43 | 53 | 0 | 1 | 9 |
| I. Program director side | 0 | 20 | 0 | 0 | 20 |
| J. Knowledge features from textbook mining | 19 | 42 | 0 | 1 | 22 |
| M. Case setup reference (Jaffe first) | 74 | 77 | 1 | 0 | 2 |
| N. Guideline watch and content updates | 0 | 14 | 0 | 0 | 14 |
| V. Verification of v1 content against the textbooks | 106 | 115 | 0 | 0 | 9 |
| W. Case workspace: one case from the first detail to filed | 43 | 49 | 3 | 0 | 3 |
| Y. Design audit and overhaul | 35 | 50 | 1 | 0 | 14 |
| Z. Final comprehensive review (Claude Fable) | 4 | 9 | 0 | 0 | 5 |
| P. Plugin-assisted audits (Claude Code plugins) | 2 | 9 | 3 | 1 | 3 |
| R. Continuous improvement loop | 1 | 4 | 0 | 0 | 3 |
| X. Multi-model workflow and 3.0 planning | 14 | 15 | 0 | 0 | 1 |
| K. Further ideation (evaluate and rank) | 1 | 30 | 0 | 0 | 29 |
| L. Hardening and release | 17 | 37 | 2 | 2 | 16 |

All: 624 of 897 rows done.

## 3. Blocked rows and why

- **B-03b Build and submit from CI on a release tag** (B): [D-59: Moved to 2.x] GitHub Actions with an `EXPO_TOKEN` secret the owner adds; non-interactive build with auto-submit Waits for the EAS project (B-03a) and an EXPO_TOKEN secret the owner adds in GitHub B-03a done 6 Dec…
- **B-03d Move the app and accounts to the company** (B): [D-59: Cut: parked by D-27] D-27: not now; only when the owner decides to form a company. Plan kept in ADR-004 §4: Apple organization enrolment, app transfer before Sign in with Apple launches, Expo and GitHub organizat…
- **B-19a Units setting (kg / lb, cm / in)** (B): [D-59: Cut: one unit system is a safety choice; stays blocked by design] Split from B-19 (118th run). Gas is metric only: every dose is per kg and every v1 calculator takes kg and cm (D-12 keeps v1 inputs as they are).…
- **B-29b Siri: verify the Apple platform facts in the memo** (B): [D-59: Moved to 3.0-1] App Intents and App Shortcuts (iOS 16+), the per-app shortcut limit, phrase rules, App Groups, what Siri processes on device versus on Apple servers; developer.apple.com and Apple's Siri privacy p…
- **C-30 Scripted Edge Function deploys with a scoped Supabase token** (C): [D-59: Cut: convenience; stays blocked] Run 96: the connector deploy resends every file's text through the session (about 25 KB per deploy). A scoped personal access token for gas-dev only, saved through the credential…
- **D-17 National averages beside minimums** (D): [D-59: Moved to 2.x] GAS2-13: the ACGME national Case Log report for anesthesiology (source and access)
- **E-06q Show conditional mentions on the case ("mentioned if needed: LMA") with o…** (E): [D-59: 2.0 finish line, rescoped: an optional "know" item on the case, packet 004] D-19 (2026-12-08, 81st): E-06p leaves a conditional mention out of the ACGME fields; the resident still has to remember it if it happene…
- **E-06a2 Dictated pre-chart, model half: Claude structures the de-identified sect…** (E): [D-59: Moved to 3.0-1] Needs phase C's proxy (C-24 Anthropic organization, owner 7 Dec 2026) and a golden set with measured accuracy before release (D-09)
- **E-08 Clinician approval of the golden set** (E): [D-59: 2.0 finish line] GAS2-14: named clinician reviewer (CLINICAL-CONTENT §9.1)
- **E-17a ARISCAT pre-filled from the case** (E): [D-59: Cut: no source for the weights; stays blocked] Split from E-17 (116th run): Gas has no ARISCAT tool until G-28 finds a source for the point weights; then add it to content/caseRisk.ts (age, SpO2, respiratory infe…
- **G-31 Shared calculator package with lag-anesthesia-subi** (G): [D-59: Cut: a studio decision (HQ-02), not Gas work] studio-hq HQ-02 (D2 shared clinical content)
- **H-39 Unlabeled ultrasound images for blocks where the atlas gives only labeled…** (H): [D-59: Moved to 3.0-1: atlas in the case, packet 019] Needed for the H-04 slider on those blocks; ask the owner for unlabeled frames (GAS2-27) or own scans (H-35) D-41 (3 Dec 2026, 38th): owner is sourcing unlabeled fra…
- **J-K33a Case setup reversal lines vs Barash 9e depth-based neostigmine guidance** (J): [D-59: Moved to 2.x: content corrections under D-52] Found in J-K33 (119th run): caseChecklists.ts:2846 and caseSetupBodies.ts 3578, 3595, 3680, 3697 give neostigmine 0.07 mg/kg (Jaffe; inside the US label range); Baras…
- **P-01 Plugins available in Gas sessions** (P): [D-59: 2.0 finish line, rescoped: no separate plan session; each packet names its skill] Owner step HQ-11 (studio-hq OWNER-QUEUE): add the `vparmar-studio` marketplace and the directory plugins on claude.ai. Check at se…
- **L-08 Record named reviewers** (L): [D-59: 2.0 finish line] D-12: not a display gate; D-25: the owner records the names before launch; blocked until the launch checklist
- **L-13 Privacy label matches the code** (L): [D-59: 2.0 finish line] Inventory from the code done (email, user ID, AI usage record leave the phone; no analytics, ads, crash SDKs or push tokens). Blocked on GAS2-37: the current label is only visible in App Store Co…

## 4. In-progress rows

- **S-002 Flowline foundation: roles, tokens, flags, core components, surface budge…** (S): Packet 002-flowline-foundation.md. Built: roles, orDim, flags, nine components on /catalogue (axe 0, small targets 0, contrast 0 failures), scripts/surface-bud…
- **B-15 Component library** (B): [D-59: 2.0 finish line, rescoped: the Flowline components, packet 002] Buttons, rows, chips, steppers, numeric keypad, segmented control, cards, banners, sheet…
- **C-24 Anthropic organization set-up: dev and prod workspaces, spend limits, zero…** (C): [D-59: 2.0 finish line: verify against the code first; close with evidence where already built] GAS2-20, in progress on the owner's side after GAS2-15: the own…
- **D-31 Live-form verification by a consenting resident** (D): [D-59: 2.0 finish line] D-17: after the first TestFlight build Run 100: the phone now learns the entry and list paths itself (learnedSite.ts) after a read-only…
- **E-31 Model tier per output** (E): [D-59: 2.0 finish line] ADR-005 §3: each output run on Haiku 5.5, Sonnet 5.5 and Opus 5.5 at low and medium effort; the cheapest that meets the GAS2-07 thresho…
- **E-33 AI case builder: any input (paste, dictation, pre-chart, plan form) become…** (E): [D-59: 2.0 finish line] D-53 (owner, 9 Dec 2026); design `ops/design/AI-CASE-BUILDER.md`; sub-rows E-33a–E-33e
- **M-18 Gas's view on each checklist difference (D-52): adopted view, reason and i…** (M): [D-59: 2.0 finish line] Owner, 8 Dec 2026 (91st run, D-52): where the textbooks differ, research contemporary literature, adopt the textbook view it supports (…
- **W-08 Dictation into the case** (W): [D-59: 2.0 finish line, merged: Capture, packet 003] "Say the whole plan" while reading the chart: on-device speech → de-identify → fields (rules now; Claude a…
- **W-11 ACGME sign-in: persistent on-device session plus iOS Password AutoFill wit…** (W): [D-59: 2.0 finish line] D-50 (owner, 7 Dec 2026): as automatic as possible, Gas never sees the password; verify AutoFill in the WKWebView on a device; GAS2-30;…
- **W-14 Readability pass: Tool view first on every content page, measured** (W): [D-59: 2.0 finish line, merged: three-tier pattern, packet 008] Key points, bullets of two lines or less, number chips; a check flags Tool-view blocks over 40…
- **Y-11b Bottom sheet for create and edit (Start a case, quick log)** (Y): [D-59: 2.0 finish line] Run 130 uses a shared Modal with two explicit heights to protect unsaved edits. Check keyboard, scrolling, VoiceOver and dismissal on i…
- **P-02 Plugin audit plan session** (P): [D-59: 2.0 finish line, rescoped: no separate plan session; each packet names its skill] Run `ops/prompts/PLUGIN-AUDIT.md` once P-01 is done. Plan only (studio…
- **P-04 React Native performance baseline and audit** (P): [D-59: 2.0 finish line] Callstack react-native-best-practices and react-navigation. Measure first (JS bundle size from `npx expo export`, cold start on the dev…
- **P-07 Security review** (P): [D-59: 2.0 finish line] Security Guidance plugin plus a manual pass over the de-identifier (E-02, E-03), the ACGME web view and read-back (D-13, D-50), local s…
- **L-24 Siri App Group entries expire** (L): [D-59: 2.0 finish line] P-07, severity low: raw spoken text waits in the App Group file until Gas next opens, with no limit. Add an expiry (for example 7 days)…
- **L-25 Proxy: global daily spend ceiling and sign-up rate limit** (L): [D-59: 2.0 finish line] P-07, severity medium: anyone can make an email-code account and call the proxy with the public anon key; C-22 meters per user only. Ad…

## 5. Not started, by phase (titles only)

- **S. 2.0 finish line: the redesign in build packets (D-59)** (16): S-003 One Capture sheet for every input; S-004 Case page on a view-model: stages, sections, provenance, tool r…; S-005 Ask-to-finish logging: question sheet and confirmation card; S-006 Today: capture bar, hero case card, filing strip, pace; S-007 Log tab: To finish, count line and toast, Progress, tally, day…; S-008 Library pages on the three-tier pattern; S-009 v1 screens in the new shell; one entry per concept; S-010 Welcome demo, onboarding questions, feedback button, saved sites; S-013 Largest text and device layout pass; S-014 Device smoke tests (6 Maestro flows) and interruption checks; S-020 Surface budgets as a release check; S-021 Fresh held-out evaluation set, 30 synthetic notes per quarter; S-022 An age token always yields an age band before it is removed; S-023 Verify sign-in state on a TestFlight build; S-024 Drop procedure-only questions from a pain case; S-025 Run typed attending and site on the case page through the ident…
- **B. Baseline, design system and UI/UX** (15): B-06j Web first content slower on SDK 58 than on SDK 55; B-09 Dynamic Type to the largest accessibility size; B-11 One-handed reach and 48-point targets; B-23 Support and privacy pages current; B-29 Voice control; B-29c Siri: Expo native module and config plugin for App Intents; B-29d Siri: "Log a case in Gas" by free speech (D-39); B-29e Siri: "Log the same as my last case" and "log the same block ag…; B-29f Siri: "Open … in Gas" for tools, drugs, case setups and blocks; B-29g Siri: case-count questions; B-29h Siri: privacy guard and documents; B-29i Siri: spoken-phrase golden set and device test; B-29j Siri: in-app "Use Gas with Siri" help and Shortcuts tips; B-30c Voice search: on a phone, check that keyboard dictation fills t…; B-32 "Recently updated" badges and change view
- **C. Accounts, sync and backend** (27): C-03 Schema migrations; C-04 Row-level security and policy tests; C-05 Sign in with Apple (native); C-06a Recheck Supabase session coordination before SDK v3; C-06a Real-inbox sign-in on a phone with the gas-dev code template; C-32 Custom SMTP for Auth email before testers; C-07 Google sign-in; C-08 In-app account deletion, end to end; C-09 Encrypted local store and migration; C-10 Sync engine; C-11 End-to-end encrypted vault for the private log; C-12 De-identified copy sync, on by default; C-13 Offline-first verification; C-14 LLM proxy; C-15 Proxy never logs request bodies; C-17 Field-map health signal and daily alert; C-18 Analytics and crash reports, opt-in; C-19 Privacy policy rewritten to match the code; C-20 Backend security review; C-21 Separate environments and server backups; C-22 Per-user AI budget meter and enforcement; C-22c Live check of the metered path: a signed-in synthetic resident…; C-23 Server-side model router; C-25 Prompt caching for the shared instructions and content context; C-26 Account identity independent of the Apple team; C-28 How the AI appears: no model names in everyday screens, a consis…; C-31 Remove the dev evaluation token path before any release build ca…
- **D. Case log and ACGME filing** (5): D-02a Confirm how the ACGME counts a combined spinal-epidural; D-09a Surgeon and room lists for the private log; D-22b ACGME start page and sign-in hosts checked on a device; D-28a Connect the reconciliation view to a resident-selected list; D-34b Case-list import from a PDF
- **E. Paste-to-plan** (13): E-06g Read caudal as the ACGME technique the program uses; E-06a Dictated pre-charting; E-06c Heads-up from the institution; E-10 Model extraction v1 through the proxy; E-12 Output 1: ACGME log draft; E-13 Output 2: extended private log; E-15 Attending preferences in the to-do list; E-20 Curated society guideline index; E-21 Output 6: live literature (PubMed) through the proxy; E-22 Citation validity test; E-23a Measure field agreement on the exact deployed case builder and…; E-29 Plan improvement suggestions, only when appropriate; E-32 Grounding on the Gas content database
- **F. Shared attending knowledge base** (14): F-01 Knowledge base specification and moderation policy; F-02 Institution-scoped schema and policies; F-03 Structured entry editor; F-04 PHI and professional-tone check with a golden set; F-05 No contributor names on entries; F-06 Attending view and claim; F-07 Attending correct and hide; F-08 Report, block and moderation queue; F-09 Surfaced when a plan names the attending; F-09a Plans update attending profiles; F-10 Offline cache of the institution knowledge base; F-11 Dictated notes on the device; F-12 Share templates and room lists with the program; F-13 Tenancy isolation tests
- **G. Calculators** (1): G-39b ROTEM (EXTEM, INTEM, FIBTEM) and kaolin or rapid TEG thresholds
- **H. Regional anesthesia atlas** (9): H-01 Block priority by CA-1/CA-2 frequency; H-28 Innervation maps: cutaneous, motor and bone, combinable; H-28d Bone (osteotome) coverage and drawn innervation maps; H-30 Ergonomics: patient, screen and operator positions; H-31 Several example images per block; H-32 Perioperative ultrasound: airway, gastric antrum, vascular acces…; H-35 Original image production pipeline; H-03b Still images for the 8 blocks without any (axillary, femoral, p…; H-37 Ultrasound cine clips per block (atlas GIFs, each credited to it…
- **I. Program director side** (20): I-01 Program director pain ranking; I-02 Web dashboard stack; I-03 Program staff sign-in and roles; I-04 Resident to program linking; I-05 Class grid against minimums and pace; I-06 Resident detail; I-07 Gaps and suggested case types; I-08 OR board photo to rooms and cases; I-09 Constraint model; I-10 Placement proposal with reasons; I-11 PD approves and exports; I-12 CCC and milestone preparation packet; I-13 Case-mix heatmaps; I-14 Rotation balancing; I-15 Education requests from residents; I-16 Chase list and one-reminder rule; I-17 Small-cell suppression tests; I-18 Audit trail; I-19 Assistant connection evaluation; I-20 Program onboarding guide
- **J. Knowledge features from textbook mining** (22): J-K30c Check the airway plan page against the current DAS intubation…; J-K02 Comorbidity card per disease; J-K05 Crisis card for this event; J-K08 Obstetric pathway; J-K11 Lung-protective and one-lung ventilation helper; J-K35 Drug library card; J-K37 Cardiac surgery pathway; J-K38 Thoracic pathway; J-K42 Trauma and burns; J-K43 Endocrine perioperative card; J-K04 Context-sensitive half-time explorer; J-K09 Neuroanesthesia pathway; J-K17 Monitoring waveform atlas; J-K40 Non-operating-room anesthesia guide; J-K41 Ambulatory and office-based card; J-K54 Equipment fault finder; J-K06 ACLS / PALS / neonatal flow viewer; J-K28 Older-patient card; J-K44 Renal and hepatic disease cards with drug cautions; J-K53 Pediatric crisis cards; J-NEURAXIAL Neuraxial and antithrombotic timing guide; J-FEEDBACK In-app feedback button
- **M. Case setup reference (Jaffe first)** (2): M-09 Owner feedback pass on a TestFlight build from `main`; M-12 Concise "key points" for each setup section
- **N. Guideline watch and content updates** (14): N-01 Guideline registry; N-02 Guideline-watch agent (development side); N-03 Content versioning and change log per entry; N-04 Over-the-air content updates; N-05 In-app "recently updated" badge and change view; N-06 Update notifications; N-07 Monthly guideline review report; N-08 Evidence-strength scale; N-09 Evidence level on every entry and change; N-10 Agent budget cap and run accounting; N-11 Watch sources: society registry and PubMed queries; N-12 Triage and analysis pipeline; N-13 Major-guideline fast lane with one-tap approval; N-14 Feedback and usage watch
- **V. Verification of v1 content against the textbooks** (9): V-D52 Resolve the content rulings in TESTFLIGHT-REVIEW under D-52; V-D52d Item 120: local anesthetic maximums, drip ranges, MAC-BAR and…; V-D52e Item 119 remainder: fasting-deficit replacement schedule and t…; V-D52f Items 109–115, 117–118: the remaining 'please judge' points in…; V-D52g Items 130 and 134: epidural bupivacaine strength (hip) and the…; V-D52h GAS2-C2 pediatric succinylcholine and GAS2-C4 anticoagulation…; V-D52i Item 108: how a caudal is logged (ACGME case log guidance); V-D52j Item 116 remainder: protamine 'max 50 mg over 10 min' wording…; V-D52m Item 122 remainder, part 2: PEEP in massive PE, bronchospasm e…
- **W. Case workspace: one case from the first detail to filed** (3): W-08a One-tap on-device speech on the case ("Say the whole plan"); W-12 ACGME-listed program search and saved hospitals; W-03e Carotid endarterectomy: one ACGME category everywhere in Gas
- **Y. Design audit and overhaul** (14): Y-02a Largest Dynamic Type pass on a device or simulator (AX5); Y-05a Bring Tool-view blocks to the line target at phone width; Y-11 Native feel: tab bar, large titles, sheets, swipe and press-and-…; Y-11a Native tab bar (Liquid Glass on iOS 26); Y-11c Swipe actions on Log history rows (Repeat, Delete with Undo); Y-11d Large titles on stack screens; Y-11e Liquid Glass materials (iOS 26); Y-14 Usability sessions with 3–5 residents; Y-17 Tour animations: production pipeline and first clips; Y-18 Welcome tour screens; Y-19 First-use tips on key screens; Y-20 Workflow guides in Library; Y-21 Measure the tour; Y-22 Keep the tour current
- **Z. Final comprehensive review (Claude Fable)** (5): Z-02a Check "Start a case from this plan" when age band, site, attend…; Z-02c First detail with "Dr X" not in the staff list loses the attend…; Z-02d Largest Dynamic Type: an action above the fold on Today, Plan,…; Z-02e First launch at iPhone SE: the fourth choice ("All of it") sits…; Z-04 Follow-through
- **P. Plugin-assisted audits (Claude Code plugins)** (3): P-05 Native Siri design check before B-29c; P-06 Widgets and Live Activity evaluation; P-09 LLM evaluation harness review
- **R. Continuous improvement loop** (3): R-2026-12 Monthly loop: research, feedback and new ideas; R-2027-01 Monthly loop; R-2027-02 Monthly loop
- **X. Multi-model workflow and 3.0 planning** (1): X-13 Same lockfile, two audit counts: cloud 9 moderate, Mac 43
- **K. Further ideation (evaluate and rank)** (29): K-01 Home Screen widget for today's cases; K-03 Live Activity case timer; K-04 Attending mode; K-05 CA-1 orientation path; K-06 Board-prep spaced repetition with Anki export; K-07 Preop METs-transfer app integration; K-08 Co-resident plan and case sharing; K-09 Desktop extension build decision; K-10 Fellowship minimum tables; K-11 Android release; K-12 Apple Watch quick log and timers; K-13 iPad layout; K-14 Case videos for blocks; K-15 Pricing and packaging memo; K-16 MELD and PELD calculators (evaluate); K-17 Emergency procedure cards on the OR tab (evaluate); K-18 Laryngospasm and hyperkalemia crisis cards for 2.0; K-19 Post-case debrief by voice: "what actually happened" corrects th…; K-20 PACU handoff card from the case record (evaluate); K-21 "Text my attending" plan draft from the case (evaluate); K-22 Learner tie-in: three high-yield facts for the case from Gas's o…; K-23 Day wrap-up: one request for all of today's cases at end-of-day…; K-24 Attending digest at the top of the case (evaluate); K-25 Questions your attending may ask, answered from Gas's pages (eva…; K-26 Voice in the room: "tick antibiotics", "note: 2 of midazolam" (e…; K-27 Ask your case log in plain words (evaluate); K-28 Scan the OR board with the camera (evaluate); K-29 Gas Wrapped: a weekly and monthly one-page recap to share (desig…; K-30 EAS Update for JavaScript-only fixes between store builds (evalu…
- **L. Hardening and release** (16): L-01 End-to-end framework and first flow; L-02 End-to-end flows for every core task; L-03 Accessibility audit on devices; L-04 Performance budgets; L-05 Offline device test; L-06 Interruption, background and kill tests; L-07 Security and privacy release checklist; L-10 App Store review notes; L-11 Re-read the App Review Guidelines at submission; L-12 TestFlight beta with residents and faculty; L-14 Support URL check; L-15 LLM accuracy re-measured on the release model; L-17 App Store listing record for id6759681611; L-23 Private log in device backups until C-09; L-25b Supabase Auth: sign-up and email rate limits on gas-dev and gas…; L-27 Point the production build at gas-prod before App Store release

## 6. Owner decisions (never re-ask; full text in `ops/DECISIONS.md`)

| ID | Date | Decision (first words) |
|---|---|---|
| D-01 | 2026-11-28 | ACGME filing either pre-fills ACGME's own Case Log form, or lets the resident's own computer-use agent file from the app's data. Never vendor access… |
| D-02 | 2026-11-28 | Superseded on 2026-11-29 by D-13. Credentials go only to ACGME, typed by the resident on ACGME's page in an in-app web view; staying signed in uses o… |
| D-03 | 2026-11-28 | The whole overhaul is free for now, for residents and programs; only the program side might be paid later. Build the best features; no paywalls. Keep… |
| D-04 | 2026-11-28 | The program side runs on a de-identified copy of case data that syncs by default |
| D-05 | 2026-11-28 | Do not regress App Store Guideline 1.4.1 (physical harm) or the support-URL review outcome, or FDA clinical decision support guidance |
| D-06 | 2026-11-28 | Superseded on 2026-11-29 by D-12. The clinical-review gates in `expo/docs/CLINICAL_REVIEW.md` stay in force: unreviewed pediatric sizing and dosing o… |
| D-07 | 2026-11-28 | Before any network call, run on-device de-identification (HIPAA Safe Harbor 18 identifiers; dates reduced to what ACGME needs; age as ACGME's age cat… |
| D-08 | 2026-11-28 | Sign in with Apple is offered on iOS whenever any third-party sign-in is offered |
| D-09 | 2026-11-28 | Paste-to-plan needs a golden set of at least 50 synthetic case plans with expected outputs and per-field accuracy reported before release; never inve… |
| D-10 | 2026-11-28 | Regional atlas images only from openly licensed sources (CC BY, CC BY-SA, public domain) or original illustrations, licence recorded per image with a… |
| D-11 | 2026-11-29 | Gas 2.0 builds on the refurbishment codebase (`backup/pre-appstore-rollback`, app in `expo/`), carrying the App Store identity |
| D-12 | 2026-11-29 | Nothing in the App Store app is withheld or gated: pediatric ETT, LMA and blade sizing, weight-based pediatric doses, the 67 drugs and every other ou… |
| D-13 | 2026-11-29 | ACGME filing: the resident signs in to ACGME once in an in-app ACGME tab that stays open in the background; Gas fills the form and, when the resident… |
| D-14 | 2026-11-29 | Dose calculators and dosing recommendations are built without limits, with every formula shown |
| D-15 | 2026-11-29 | Backend: Supabase |
| D-16 | 2026-11-29 | Claude is the primary AI provider (on the backend): plan and dictation structuring, to-do lists, attending-profile updates, form filling data |
| D-17 | 2026-11-29 | Resident testers and faculty come after a working TestFlight build; build the best working app first |
| D-18 | 2026-11-29 | 2.0 focus: overhaul of UI, functionality and features; seamless ACGME logging; a regional anesthesia section (labelled ultrasound, positioning, the b… |
| D-19 | 2026-11-29 | The ledger is a continuous loop: new ideas, research, textbook findings, owner feedback and user feedback become rows as they arise |
| D-20 | 2026-11-29 | The TestFlight build is the demo build: complete and usable, not a reduced version |
| D-21 | 2026-11-29 | AI spending: $5–15 per user per month for the resident-facing Claude features; $100 per month (for now) for the guideline-watch agent |
| D-22 | 2026-11-29 | Resident-facing Claude features: fold the resident's plan into the ACGME log; generate an in-app to-do and preparation page (calculators, values, too… |
| D-23 | 2026-11-29 | Guideline-watch agent: monitor the major anesthesia practice guidelines, recommendations and research thoroughly; change in-app information for major… |
| D-24 | 2026-11-29 | Business model (intent, not built yet): at least $50 per user seat and $200–1,000 for the institutional seat and data; may become freemium later; eve… |
| D-25 | 2026-11-29 | All resident and physician names (content verification, reviewers) are finalised by the owner before launch; until then sessions build the best app a… |
| D-26 | 2026-11-29 | Build and release move off Rork to a permanent, scalable set-up that a future team can share and that allows the technology to grow; the owner is wil… |
| D-27 | 2026-11-30 | The owner stays the sole account holder (individual Apple developer account, his own accounts on Expo, GitHub, Supabase and Anthropic) for the forese… |
| D-28 | 2026-11-30 | Superseded on 2026-11-30 by D-30. Pediatric succinylcholine (GAS2-C2): the v1 rule "2 mg/kg when weight < 2 kg" moves to an age cut-off; the cut-off… |
| D-29 | 2026-11-30 | Anticoagulation table (GAS2-C3): re-read the ASRA 5th edition (PDF in the studio Drive, GAS2-22) and update the table to what it says; every change l… |
| D-30 | 2026-11-30 | Supersedes D-28. Pediatric succinylcholine keeps the v1.0.0 rule (2 mg/kg when weight < 2 kg, otherwise 1.5 mg/kg) until a pediatric anesthesiologist… |
| D-31 | 2026-11-30 | The anticoagulation table goes on the list for attending review; before then it must be complete and production ready against the ASRA 5th edition (e… |
| D-32 | 2026-11-30 | Clinical content checks and finalisation happen with attendings through the TestFlight build, after the build is complete. Until then sessions keep e… |
| D-33 | 2026-12-01 | Merge the session branch work into `main` (GAS2-23), checking that branches do not conflict and the app keeps working; sessions then start from `main` |
| D-34 | 2026-12-01 | Rows that need sources outside this environment (G-34 CDC 2022 opioid table, G-27a Fifth PONV consensus) may run in any session that can reach them;… |
| D-35 | 2026-12-01 | Priority is high-quality, well-designed, innovative functional features. Verify values against the studio textbooks or other high-quality anesthesia… |
| D-36 | 2026-12-01 | GAS2-15 (EAS) and GAS2-20 (Anthropic Console) come later this week from the owner; sessions keep building and report only what is blocked by them. Th… |
| D-37 | 2026-12-01 | GAS2-24 resolved: the research environment was renamed so a session can select it, the source hosts were added, and sessions for source rows start in… |
| D-38 | 2026-12-01 | The Fifth PONV consensus (Gan et al., full report, Appendix 1) is in the studio Drive and is the source for G-27a and V-calc Apfel PONV |
| D-39 | 2026-12-03 | Siri takes free-text case descriptions (GAS2-26, choice b). The resident says, for example, "I'm doing a combined spinal-epidural on a 30-year-old wo… |
| D-40 | 2026-12-03 | The regional atlas uses images from The POCUS Atlas (thepocusatlas.com), whose site licence is CC BY-NC 4.0 (checked on its /legal page, 3 Dec 2026).… |
| D-41 | 2026-12-03 | GAS2-27 (1): labeled-only ultrasound frames are fine for now on the blocks without an unlabeled frame; the owner will source unlabeled frames this we… |
| D-42 | 2026-12-06 | GAS2-15 answered: the EAS migration is complete and works; the owner tested the app on his phone. GAS2-20 (Anthropic organization and integration) is… |
| D-43 | 2026-12-06 | Textbook library reorganized into four collections (Anesthesia Introductions, Anesthesia Specialties, Anesthesia Supplements and Depth, Guidelines/Pa… |
| D-44 | 2026-12-06 | Owner feedback: procedure checklists were generic. Case checklists must be case-specific and drawn from the textbooks read together, not generic prom… |
| D-45 | 2026-12-06 | The owner will review TestFlight builds and send feedback; the build to test is `main` of the Gas repo, and the app shows the commit it was built fro… |
| D-46 | 2026-12-06 | Testing cadence and feedback: web preview or the dev build after sessions, TestFlight about every 1–2 weeks or when a final message recommends it; fe… |
| D-47 | 2026-12-07 | The owner built a Drive "Knowledge Base" (topic router, 692-file manifest, figure and table labels, per-book indexes) for agents to route textbook re… |
| D-48 | 2026-12-07 | Gas serves two uses equally: a resident's tool (any one detail — case name, attending, plan text, dictation, board line, checklist — builds one case… |
| D-49 | 2026-12-07 | GAS2-29 answered: keep ACGME filing as frictionless as possible. Two paths, both one tap: File now right after a case is logged, and a weekly reminde… |
| D-50 | 2026-12-07 | GAS2-30 answered: sign-in to ACGME should be as automatic as possible with Face ID, provided it stays within Apple's rules, Gas never sees the passwo… |
| D-51 | 2026-12-07 | The owner wants Claude to work in the background: users see nudges, cleaned dictations and plans turned into checklists, not a model. Built as: no mo… |
| D-52 | 2026-12-08 | Content disagreements no longer wait for an attending. For each content item (textbook differences, drug and value rulings), a session researches hig… |
| D-53 | 2026-12-09 | The owner set up the Anthropic organization with a `gas-dev` workspace (ID wrkspc_01KuXnm9JnEimuxbVPN7i31u), a $20 spend limit and $20 of credit, to… |
| D-54 | 2026-12-09 | (a) C-29: the Anthropic key pasted in chat on 9 Dec is revoked and deleted from the organization. (b) C-30: keep deploying the Edge Function through… |
| D-55 | 2026-12-09 | The middle tab can take the resident straight to their generated case. The case page is where the resident works the case: room setup, intraoperative… |
| D-56 | 2026-12-09 | (a) GAS2-33: the middle tab keeps the name "OR" for now. (b) C-24: the owner has emailed Anthropic to request zero data retention for the organizatio… |
| D-57 | 2026-12-09 | (a) C-24/C-16: Anthropic has confirmed zero data retention for the organization. (b) TestFlight is a good-faith copy of the release: every built feat… |
| D-58 | 2026-12-11 | Alternate Claude and Codex at limits, one writer at a time. Finish the 2.0 roadmap in stages. Prefer original illustration and purposeful motion. Pri… |
| D-59 | 2026-12-13 | The 2.0 finish line and the row dispositions of `ops/v3/fable/08-V2-ROADMAP-REFACTOR.md` are approved: 2.0 ships after the flow (build packets 001–01… |
