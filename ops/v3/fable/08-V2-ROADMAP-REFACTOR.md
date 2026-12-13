# 08 · Refactoring the V2 roadmap (proposal)

**Approved by the owner on 13 Dec 2026 (D-59) and applied to the ledger by the intake the same day** (E-32 was placed in
2.x with packet 012 rather than counted as a 2.0 merge). The text below is as proposed.

**Row:** Z-03, Pass 8. **This is a proposal.** It does not edit `ops/LEDGER.md`; the intake session
(`ops/prompts/V3-INTAKE.md`) applies it after the owner approves (09, question 1).
**Source of the row list:** `ops/LEDGER.md` on 13 Dec 2026 at 9e19313, read by a script that lists every row whose
status is `todo`, `in progress` or `blocked`: **258 open rows** (879 total, 621 done; the prompt's 254 predates the
five Z-02 finding rows). I read row titles, not every row's notes; where a disposition depends on notes I did not
read, it says "verify at intake".
**Sizes** are in sessions: S = 1, M = 2, L = 3 (one session ≈ one agent run of the size the studio has been using).

## 1. Why refactor

The remaining rows are organised by *when they were thought of* (22 phases). A resident experiences three things:
does the case flow feel effortless, does filing work on my phone, can I trust it. The open rows that serve those
three are a minority; the rest are V3 or housekeeping. Finishing 2.0 "in order" would spend most of the effort on
rows a resident will not notice, while the ten biggest problems (01 §7) have no rows at all.

## 2. Dispositions

**KEEP** finish for 2.0 as written · **RESCOPE** finish for 2.0, changed as stated · **MERGE** absorbed into a build
packet (the row closes when the packet does) · **MOVE** to 2.x or a V3 phase (09) · **CUT** not planned; reason given.

| Phase (open) | KEEP | RESCOPE | MERGE | MOVE | CUT |
|---|---|---|---|---|---|
| **B** design and UI (20) | B-09 largest Dynamic Type (with packet 013); B-23 support and privacy pages | B-15 component library → the Flowline components (packet 002) | B-11 one-handed reach → sticky action and budgets (002) | **V3-1:** B-29, B-29b–j (10 Siri and voice rows), B-30c. **V3-3:** B-32 updated badges. **2.x:** B-03b CI builds | B-03d company move (parked by D-27); B-06j web first-content speed (the web is a preview, not a product); B-19a pound and inch input (stays blocked by design: one unit system is a safety choice) |
| **C** accounts and backend (29) | The rows the AI path and tester sign-in already depend on: C-06a (both), C-32, C-08 (in-app account deletion is required if testers can create accounts), C-14, C-15, C-19, C-20, C-21, C-22, C-22c, C-23, C-24, C-25, C-28, C-31. Several look built (the proxy is deployed): close with evidence or finish; verify at intake | — | — | **2.x (sync foundation):** C-03, C-04, C-05, C-09, C-10, C-11, C-12, C-13, C-26, C-17, C-18 | C-07 Google sign-in (email code + Apple are enough); C-30 scripted deploys (convenience; stays blocked) |
| **D** log and filing (7) | D-22b, D-31 (device verification of filing), D-02a (CSE counting, feeds the count line) | — | — | **2.x:** D-28a reconciliation, D-34b PDF import, D-09a surgeon and room lists, D-17 national averages (owner source) | — |
| **E** paste-to-plan (19) | E-33 case builder (finish through packet 004), E-23a (score the deployed prompt), E-31 model tier, E-06g caudal mapping, E-08 clinician approval (owner item) | E-06q conditional mentions → an optional "know" item on the case (packet 004) instead of a blocked field question | E-06a dictated pre-charting → Capture (003); E-10 model extraction and E-12 ACGME draft → already delivered by E-33 and packet 005; E-32 grounding → schema v2 (012) | **2.x:** E-13 extended private log, E-15 attending preferences in the to-do (F05). **V3-1:** E-06a2 model half of dictation. **V3-2:** E-21 literature, E-22 citation test, E-29 plan improvement. **V3-3:** E-06c institution heads-up, E-20 guideline index | E-17a ARISCAT pre-fill (no source for the weights; stays blocked) |
| **F** attending knowledge base (14) | — | — | — | **2.x (private, local):** F-09, F-09a, F-11 as the Attending card (06 F05). **V3-3:** the other 11 (shared, moderated) | — |
| **G** calculators (2) | — | — | — | **V3-2:** G-39b ROTEM/TEG thresholds (needs a source) | G-31 shared package (a studio decision, HQ-02; not Gas work) |
| **H** regional atlas (10) | — | — | — | **V3-1 (atlas in the case):** all 10 (H-01, H-03b, H-28, H-28d, H-30, H-31, H-32, H-35, H-37, H-39) | — |
| **I** program side (20) | — | — | — | **V3-4:** all 20 | — |
| **J** knowledge features (23) | J-FEEDBACK in-app feedback button; J-NEURAXIAL (in the owner's 2.0 brief, D-18): present the existing ASRA-5 anticoagulation table as the timing guide on the three-tier page | — | — | **2.x (content corrections):** J-K30c, J-K33a (resolve under D-52 as a Corrections proposal). **V3-2:** the 19 cards and pathways (comorbidity cards first; they hang off note chips) | — |
| **M** case setups (3) | M-09 owner feedback pass; M-18 checklist differences (time-box: finish what literature settles, list the rest for the attending panel) | M-12 key points → generated tier-1/tier-2 from structure everywhere, curated first for the 34 curated setups (packet 008) | — | — | — |
| **N** guideline watch (14) | — | — | — | **V3-3:** all 14. (The `EvidenceBadge` component ships in 2.0; tagging content with levels is N-08/N-09) | — |
| **V** v1 verification (9) | All 9 D-52 rulings (V-D52, d–j, m): 2 sessions, each change a cited Corrections row; D-30 stands | — | — | — | — |
| **W** case workspace (6) | W-11 ACGME sign-in on device; W-03e CEA category | W-12 program search → saved sites and a typed program at onboarding now; the ACGME program list when a source exists | W-08 dictation into the case → Capture (003); W-14 readability → three-tier pattern (008) | **V3-1:** W-08a one-tap on-device speech (needs a speech module: dependency proposal) | — |
| **Y** design overhaul (15) | Y-02a AX5 on a device (013); Y-11b bottom sheet (finish; Capture and Log sheet use it); Y-14 usability sessions | Y-05a line target → three-tier pattern (008); Y-18 welcome tour screens → the welcome demo (010) using the Y-16 scenes | Y-11 native feel → packets 002–008; Y-11c swipe actions → 007; Y-21 measure the tour → Y-14 | **2.x:** Y-11a native tab bar, Y-11e Liquid Glass (both after a device look), Y-17 tour animations, Y-20 workflow guides, Y-22 keep the tour current | Y-11d large titles (the compact header in 04 §3 replaces them; large titles are part of the header tax, 01 R9); Y-19 first-use tips (a screen that needs a tip gets redesigned or an empty state) |
| **Z** final review (7) | Z-03 (this run), Z-04 follow-through (the intake) | — | Z-02a, Z-02c → 003; Z-02b → 001; Z-02d → 013; Z-02e → 010 | — | — |
| **P** plugin audits (7) | P-04 performance baseline (with the device measurement), P-07 security review, P-09 eval harness review (with E-23a) | P-01, P-02: no separate plan session; each packet names the skill to use (Expo, React Native, Supabase, security) | — | **V3-1:** P-05 Siri design check, P-06 widgets and Live Activity evaluation | — |
| **R** monthly loop (3) | All 3 (process, not part of the finish line) | — | — | — | — |
| **X** (1) | X-13 two audit counts (needs the Mac) | — | — | — | — |
| **K** ideation (29) | K-23 day wrap-up → 2.0 (06 F09) | — | — | Evaluated in 06 and placed there: **2.x** K-20, K-21, K-24, K-29, K-30, K-10; **V3-1** K-01, K-03, K-19, K-28, K-12, K-26; **V3-2** K-05, K-06, K-16, K-17, K-18, K-22, K-25, K-27; **V3-3** K-08; **later** K-04, K-15 | K-07 METs import, K-09 desktop extension, K-11 Android, K-13 iPad, K-14 block videos (06 §3: prove the resident loop first; videos need licences) |
| **L** hardening and release (20) | 18 rows: L-03 to L-08, L-10 to L-15, L-17, L-23, L-24, L-25, L-25b, L-27 | L-01, L-02 end-to-end → a 6-flow Maestro smoke on the Mac, not every task (packet 014) | — | — | — |

**Totals (258):** KEEP 72 · RESCOPE 10 · MERGE 15 · MOVE 147 · CUT 14.

## 3. The 2.0 finish line

2.0 ships when the three stages below are done. It contains the 97 kept, rescoped and merged rows, delivered through
14 build packets (09, `BUILD-PACKETS/`) plus owner and release rows. Everything else waits.

### Stage 1 · The flow (the redesign starts here, where it is cheap)

| Order | Packet | Closes / absorbs | Fixes (01 §7) | Size |
|---|---|---|---|---|
| 1 | 001 Auto-save typed case fields | Z-02b | #1 | S |
| 2 | 002 Flowline foundation: roles, OR-dim tokens, flags, `Rail`, `NumberChip`, `ProvenanceTag`, `ChecklistSection`, `TodoItem`, `ToolChip`, `CaseCard`, `EvidenceBadge`, surface-budget audit | B-15, B-11, Y-11 | #6, #9 | M |
| 3 | 003 One Capture sheet | E-06a, W-08, Z-02a, Z-02c, Y-11b | #4, #5 | M |
| 4 | 004 Case page on a view-model: stages, sections, provenance, tool row, depth | E-33 wiring, E-06q, W-14 (part) | #3 | L |
| 5 | 005 Ask-to-finish: `logQuestions`, `QuestionSheet`, `LogConfirmCard` | E-12 | #2 | M |
| 6 | 006 Today: capture bar, hero case card, filing strip, pace | — | #7 | S |
| 7 | 007 Log tab: To finish queue, count line and toast, Progress segment, tally, day wrap-up | Y-11c, K-23 | #8 | M |
| 8 | 008 Library pages on the three-tier pattern (drug, setup, block, card) | M-12, Y-05a, W-14, J-NEURAXIAL | #9 | M |
| 9 | 009 v1 screens in the new shell; one entry per concept | Y-13 follow-up | #10 | M |
| 10 | 010 Welcome demo, onboarding questions, feedback button, saved sites | Y-18, Z-02e, J-FEEDBACK, W-12 | onboarding | S |

**18 sessions.** After packet 005 the owner has the signature flow on a build; that is the first milestone to show.

### Stage 2 · It works on a phone

| Order | Work | Rows | Who | Size |
|---|---|---|---|---|
| 11 | 013 Largest text and device layout pass | Y-02a, B-09, Z-02d, L-03 | agent + owner's iPhone | S |
| 12 | 014 Maestro smoke (6 flows) and offline, interruption and kill tests | L-01, L-02, L-05, L-06, X-13 | agent on the owner's Mac | M |
| 13 | Filing on the real ACGME site once, read-only then one case | D-31, D-22b, W-11 | a consenting resident (owner arranges) | owner |
| 14 | Performance baseline on device and budgets | P-04, L-04 | agent + Mac | S |

**4 sessions + owner time.** Nothing here can be closed from the cloud (D-13).

### Stage 3 · It can be trusted and released

| Order | Work | Rows | Size |
|---|---|---|---|
| 15 | Score the deployed case builder; pick the tier; eval harness review | E-23a, E-31, P-09, L-15 | M (needs the owner's go-ahead for a capped live evaluation, D-53) |
| 16 | Sign-in for testers, account deletion, limits, production workspace | C-06a ×2, C-32, C-08, C-22c, C-31, L-25, L-25b, L-27, C-21, C-24 | L |
| 17 | Close-out of the AI backend rows with evidence | C-14, C-15, C-22, C-23, C-25, C-28, C-20 | S |
| 18 | Content rulings and counting | V-D52 (9 rows), D-02a, E-06g, W-03e, M-18 | M |
| 19 | Privacy and store: policy, label, support URL, review notes, listing record, guideline re-read, security checklist, backups note, Siri expiry | C-19, L-13, B-23, L-14, L-10, L-17, L-11, L-07, P-07, L-23, L-24 | M |
| 20 | Testers and usability | L-12, Y-14, M-09 | owner + S |
| 21 | Named reviewers and clinician approval before launch | L-08, E-08 | owner |

**10 sessions + owner time.**

**Estimate for 2.0: about 32 agent sessions** (18 + 4 + 10), plus the owner's device, tester and reviewer steps. At
the studio's recent pace that is one to two weeks of agent time; the calendar is set by Stage 2 and the testers, not
by code. The estimate is mine and unmeasured; packet sizes are the unit to correct after the first three.

### What 2.0 deliberately does not include

Sync and the encrypted vault, the shared attending knowledge base, the program side, the guideline watch, native
Siri and widgets, new knowledge cards, more atlas content, and every "evaluate" idea. Each has a place in 09.

## 4. Build order rule for the remaining phases

`ops/PLAN.md` §5 lists phases in the order they were conceived. Proposed replacement (for the intake to write):

1. Stage 1 packets in order (001–010). Two models may alternate; one holds the baton (D-58).
2. Stage 3 rows that need no device (15, 17, 18, 19) can run between packets when a model is waiting on the owner.
3. Stage 2 as soon as packet 005 is on a TestFlight build.
4. 2.x foundation, then V3 phases, per 09.

## 5. New rows the intake should create (none exist today)

| Proposed row | From |
|---|---|
| One row per packet 001–014 (title = packet title, evidence = the packet's acceptance tests) | this document |
| Surface budgets per screen as a release check | 03 §4.4 |
| Fresh held-out eval set, 30 per quarter | 05 §8.1 |
| Age token always yields an age band before removal (test) | 05 §2.3 |
| Verify sign-in state on a TestFlight build (A12) | 07 |
| Corrections proposals: none from this run. I changed no clinical value and found no value I can show to be wrong with a source opened in this session | — |

## 6. Risks of this refactor

| Risk | Answer |
|---|---|
| Moving 147 rows looks like dropping work | Nothing is deleted; each row keeps its id and gains a target phase. 21 phases of "todo" become 5 V3 phases with outcomes |
| The redesign destabilises a tested app | Packets are strangler steps: old screen stays until the new one passes its journeys; 1,067 tests and the audits stay green per commit |
| C rows marked KEEP may already be done | Intake verifies each against the code and closes with evidence rather than rebuilding |
| Owner asked for the animated tour (Y-16) | Kept: the demo ships in 2.0 using the scenes; the animation pipeline follows in 2.x so clips are recorded from final screens (the reason PLAN §5 13a already gives) |
