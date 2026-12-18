# Plan: Gas 2.0

**Written:** 28 November 2026; **updated** 29 November 2026 after the owner's decisions D-11–D-20. **Status:** agreed
direction; building started (B-01, B-02, B-04, B-26 done). The plan says what and why; `ops/LEDGER.md` says what is left. When they disagree, fix
the plan or add rows; never build off-ledger.

## 1. Problem and audience

Anesthesia residents must log every case in the ACGME Case Log System, whose own app rates 1.2 of 5 (87 ratings) for
sign-in friction and slow entry (`ops/PARITY.md` §8). Residents re-type cases, lose track of minimums, and prepare
tomorrow's cases from scattered notes. Capnolog has set a high bar (in-app filing, reconciliation, plan tonight / log
tomorrow, rotation-aware logging, program console), free for residents. Gas 2.0 must reach that bar and go beyond it
with what Gas is built for: sourced clinical tools and a paste-to-plan flow that turns the plan a resident texts their
attending into a filed log, a checklist, pre-filled calculators and real literature. Audience: CA-1 to CA-3 residents
first, students on rotation, then attendings and program directors.

## 2. Goals and non-goals

| Goals (measurable) | Non-goals (and why) |
|---|---|
| Log a routine case in ≤ 2 taps and ≤ 10 s (measured in L-04) | Server-side ACGME access of any kind (D-01) |
| File a case on ACGME with every field read back; `filed` only when ACGME shows it (D-25) | Auto-submit (D-02) |
| Minimums exactly as the 2026 PR, with pace; 0 non-ACGME rows | A paywall (D-03) |
| Paste-to-plan meets the GAS2-07 thresholds on ≥ 50 synthetic plans before release | Any PHI stored or sent (D-07) |
| Every clinical number has a source on screen and a unit test (Phase V adds the textbook citations) | Hiding or gating anything the v1.0.0 app shows (D-12) |
| Every clinical feature works offline | A reduced TestFlight build (D-20) |
| VoiceOver, largest Dynamic Type and gloved hands usable on every screen | Copying any textbook, NYSORA or AHA figure (D-10) |

## 3. Constraints

- Studio standards: `ops/standards/CLINICAL-CONTENT.md`, `PRIVACY-SECURITY.md`, `WRITING-STYLE.md`.
- Owner decisions D-01–D-10 (`ops/DECISIONS.md`).
- ACGME terms (`ops/ACGME-RULES.md` §1); App Store 1.4.1, 1.4.2, 4.8, 5.1.x and FDA CDS criteria (`ops/REGULATORY.md`).
- Stack: Expo SDK 58, React Native 0.88.2, expo-router 58, TypeScript. New native modules only where needed:
  `react-native-webview` (filing), `expo-secure-store` and an encrypted SQLite (storage), `expo-local-authentication`
  (lock), iOS Speech and Vision through Expo modules (on-device voice and OCR).
- The owner starts residency in 2027 and has no ACGME account until then: live-form verification needs resident testers
  (GAS2-16).

## 4. Phases

Every table is in `ops/LEDGER.md` in full. Exit checks are what makes a phase done.

| Phase | Outcome | Unit of work (one row) | Exit check |
|---|---|---|---|
| A | Studio kit adopted | One ops file | `ledger.py check` passes (done) |
| 0 | Research and specification | One document | All eight documents exist (done) |
| B | Baseline chosen; design system; IA for a resident's day; accessible shell | One screen, token set or setup step | `npm run check` green in CI; screenshots at SE, 15, 15 Pro Max in light and dark reviewed |
| C | Accounts, encrypted local store, sync, E2EE vault, LLM proxy | One table, policy, flow or endpoint | RLS tests pass; airplane-mode test passes; deletion tested end to end |
| D | Case log and ACGME filing at parity, then beyond | One flow or rule | E2E on the mock ACGME pages; filing safety tests; live-form check by a resident |
| E | Paste-to-plan | One output or test set | Golden-set accuracy at or above the GAS2-07 thresholds |
| F | Institution attending knowledge base | One flow or rule | Tenancy and moderation tests |
| G | Calculators | One calculator | Hand-checked fixture and cited source per formula |
| H | Regional atlas | One block | Licence record per image; content checked |
| I | Program director web dashboard | One view or tool | Suppression and RLS tests; PD walkthrough |
| J | Knowledge features from mining (31, ICE ≥ 6.0) plus the neuraxial timing guide and feedback button | One feature | Sourced; tested where numeric |
| M | Case setup reference, Jaffe first (Vargo and beyond) | One Jaffe section or setup topic | Every setup cites Jaffe 6e and current guidelines |
| N | Guideline watch: dev-side agent, content versions, "recently updated" badges | One mechanism | A changed guideline produces a reviewed change visible in the app |
| V | Verification of every v1 drug, calculator and protocol against the textbooks | One drug, calculator or protocol | Citation added; any change logged in Corrections |
| R | Monthly improvement loop (D-19) | One month | Findings became rows |
| K | Ideation, evaluated and ranked | One memo | Each idea ranked with ICE and a build/no-build line |
| L | Hardening and release | One check | Release gate green with named reviewers; TestFlight feedback logged |
| W | Case workspace: one case from the first detail to filed (D-48) | One flow or screen | A case started from any one input reaches a filed ACGME entry on the mock pages; Tool-view readability check passes |
| Y | Design audit and overhaul | One audit part or screen | Severity 3–4 findings fixed; flows within the IA §4 budgets; accessibility audit passes |
| Z | Final comprehensive review (Claude Fable) | One pass or follow-through step | `ops/review/FINAL-REVIEW.md` written; every finding a row |

## 5. Recommended build order

**From 17 Dec 2026 (D-100) the order of work is the UltraCode program, `ops/prompts/ULTRACODE-PROGRAM.md` (9 sessions;
`ops/BATON.md` names the next).** Its units and rows are in the ledger (Phase S from S-070); the order below is kept as
history and for rows the program does not name.

**From 13 Dec 2026 (D-59) this order replaces the phase order below for all remaining work.** Source:
`ops/v3/fable/08-V2-ROADMAP-REFACTOR.md` §3–4; rows: ledger Phase S; placement of every other open row: its `[D-59: …]` tag
(`python3 scripts/finish_line.py --list`).

1. **Stage 1, the flow:** Phase S packets in order, S-002 → S-003 → S-004 → S-005 → S-006 → S-007 → S-008 → S-009 → S-010
   (packet files in `ops/v3/fable/BUILD-PACKETS/`). Two models may alternate; one holds the baton (D-58). S-008 and S-009 need
   only S-002 and may be taken by a second model's turn out of order.
1a. **Added to Stage 1 by the owner (run 135):** the calendar feed without new modules, K-31 → K-32 → K-33 → K-34 → K-35
   (packet 027, D-62), and the new icon, K-38 → K-39 → K-40 (packet 028, D-65; K-39 waits on the owner's generated art).
   The workday-gap line of K-36 is pulled into 2.0 as row K-36a and the end-of-shift reminder is the new program unit
   U7.4 (D-95); the rest of the feed (K-36, K-37, K-41 background refresh) stays 3.0-1 (D-62, D-63).
2. **Between packets, when waiting on the owner:** 2.0 rows that need no device (case-builder score E-23a with GAS2-FR5, the C
   close-out rows, V-D52 rulings, S-020 to S-025).
3. **Stage 2, it works on a phone,** as soon as S-005 is on a TestFlight build: S-013, S-014, one supervised live filing (D-31,
   D-22b, W-11), device performance (P-04, L-04).
4. **Stage 3, trust and release:** tester sign-in and deletion, production workspace, TestFlight beta, App Store rows (L).
5. **Then 2.x and 3.0** in the order of `ops/v3/ROADMAP.md`, each theme after its own approval. The rows the UltraCode
   program pulls forward (Y-11a, K-29, F-09, F-09a, K-20, K-21, K-24, P-06, P-09e and the child rows K-36a, K-29a,
   K-23a, P-09a1) are 2.0 work under D-95 and no longer wait here.

Rows tagged "Moved to …" or "Cut" are not built before the finish line without a new decision. The older order is kept below
as history.

**Current release track (D-58).** Use [the two-week TestFlight sequence](design/RELEASE-2.md) for device tests, visual direction, screenshot copy and release triage. Run 121 delivered the first Plan and logging changes. Continue the existing phases below alongside device feedback. The [3.0 inbox](v3/PLAN-INBOX/) keeps proposals separate until intake and approval.

1. **B**: baseline (done), v1 content carried in (done), CI, tokens, IA, glove mode, voice, shell.
1a. **Siri case capture, TypeScript core (D-39), next:** E-06 on-device parser → B-29k Siri inbox (import,
   de-identify, parse) → B-29l review queue (Yes = Submit in Gas) → B-29m spoken-case golden set. Built before the
   remaining M rows because it is the owner's chosen logging workflow and needs no Apple build. The native Siri part
   (B-29b–B-29j) follows B-03c and EAS (GAS2-15). Design: `ops/design/SIRI.md`.
2. **D** local parts (case model, rules, progress, templates, rotation, import, export): useful with no backend.
3. **D** filing (web view, fill, read-back, confirm, batch, reconciliation) on mock pages; live check when a resident
   tester is available.
4. **G** calculators (E needs them).
5. **C** (after GAS2-06): accounts, encrypted store, sync, proxy.
6. **E** paste-to-plan (needs C's proxy and G's calculators); the de-identifier (E-02, E-03) can start earlier, since
   D-34 import uses it.
7. **F**, then **H**, then **J** in ICE order.
8. **I** program side (needs C and the de-identified copy).
9. **M** case setups and **H** regional atlas in parallel with **V** verification (one drug or Jaffe section per commit).
10. **N** guideline watch once the content bundle exists (needs C).
11. **K** memos alongside, **R** monthly, **L** continuously; first TestFlight build as soon as B, D (local), G and the
    v1 content are re-skinned (EAS set-up: owner runs `ops/guides/BUILD-MIGRATION.md`, GAS2-15).

12. **W** case workspace (D-48, owner feedback 7 Dec 2026), next after the current M-08 checklist in progress: the
    on-device rows first (W-02 → W-03 → W-05 → W-09 → W-07 → W-08 → W-15 → W-14 → W-13), the Claude half as soon as
    GAS2-20 and the phase C proxy exist, filing rows (W-10, W-11) after GAS2-29 and GAS2-30. Design:
    `ops/design/CASE-WORKSPACE.md`.

13. **Y** design audit and overhaul once the W screens exist (`ops/design/DESIGN-AUDIT.md`), then **Z** the final
    review (`ops/prompts/FINAL-REVIEW.md`: pack prepared the day before by an ordinary session), then **L**.

13a. **Welcome tour (Y-16–Y-22, owner request 12 Dec 2026):** Y-16 (design memo and storyboard) can start now as a
    plan session; the owner reviews it. Y-17–Y-20 follow Y-11 (native feel) and the owner's first TestFlight pass
    (M-09), because the clips are recorded from the real screens and would be redone if those screens still change;
    they come before Z, so the final review sees the tour. Y-21 is measured in the Y-14 usability sessions; Y-22 keeps
    the tour current with every later release.

15. **K-29 Gas Wrapped** (owner, 9 Dec 2026): a weekly and monthly shareable recap of logged work, as a reward for
    logging. A design memo first, after the W filing rows (W-10, W-11) so the counts it shows are the filed ones;
    shares Residency Wrapped's design where it can.

14. **P** plugin-assisted audits (owner request, 7 Dec 2026): one plan session with `ops/prompts/PLUGIN-AUDIT.md` as
    soon as the plugins are on the owner's account (P-01, studio-hq HQ-11); its rows join the phases above in this
    order.

## 6. Risks and open questions

| Risk or question | Effect | Mitigation or owner item |
|---|---|---|
| Wrong baseline chosen or both trees drift | Rework; lost safety work | GAS2-01 first |
| Store build ships ungated pediatric outputs and wrong minimums | Patient harm risk; review risk; trust | GAS2-02 |
| ACGME objects to in-app filling | Core feature lost | GAS2-03; copy-fields fallback always works (ADR-001 §7) |
| ACGME changes its form | Filing breaks | Structure check, daily signal, versioned map |
| App Store 1.4.2 on dose features | Rejection | GAS2-09 option a |
| De-identifier misses an identifier | PHI leaves the device | Recall threshold, resident review, server recheck |
| A resident speaks a patient identifier into Siri | PHI processed by Apple outside Gas | D-39 allows free text: Gas never sends the raw text, de-identifies on import, keeps no raw text, help text asks for no identifiers (`ops/design/SIRI.md` §3, B-29h) |
| LLM cost grows with use | Running cost | Cost per plan measured (E-26); ceiling $15 per user per month enforced (D-21, C-22) |
| No resident testers before 2027 | Filing unverified on the live form | GAS2-16 |
| No clinical reviewers | No release | D-25: names recorded before launch (L-08) |
| Capnolog keeps moving (it ships often) | Parity target moves | Re-read its changelog at the start of D and L |

## 7. Changelog

- 2026-12-12 (118th run): owner request for a high-quality first-run tour with animations → Phase Y rows Y-16–Y-22;
  build order item 13a.

- 2026-12-07 (73rd run): GAS2-29 and GAS2-30 answered (D-49, D-50); Phases Y (design audit, 14 rows) and Z (final
  review, 4 rows) added at the owner's request.

- 2026-12-07 (72nd run): owner feedback with 32 Capnolog screens → Phase W (case workspace, 15 rows), D-48, owner
  questions GAS2-29 (unattended filing) and GAS2-30 (ACGME password).

- 2026-11-29 (second session): owner decisions D-21–D-26 (AI budgets and scope, evidence scale, pricing intent,
  names before launch, EAS); ADR-004 and ADR-005; IA in `ops/design/IA.md`; ledger 505 rows.
- 2026-11-29: owner decisions D-11–D-20; baseline switched to the refurbishment; all v1.0.0 content carried in; new
  phases M, N, V, R; ledger 478 rows.
- 2026-11-28: Phase 0 written: parity matrix, ACGME rules, ADR-001/002/003, threat model, regulatory memo, feature
  mining (studio-hq), this plan and the full ledger (272 rows).
- 2026-12-13 (run 133): §5 build order replaced by the D-59 finish line; Phase S added to the ledger.
