# Gas 2.0 finish and 3.0 master plan: plan by Claude Code (Fable), 13 Dec 2026

Status: taken in (run 133 intake commit; T1 and T2 approved by D-59, T3–T7 are proposals in ROADMAP.md)
Read before writing: STATE-OF-2.0.md at commit 54ebc58, DECISIONS through D-58

Full reasoning: `ops/v3/fable/00-EXECUTIVE.md` (one screen), `01`–`09` in the same folder, and one build packet per
unit of work in `ops/v3/fable/BUILD-PACKETS/` (`INDEX.md` gives the order). The row dispositions for the 258 open 2.0
rows are in `ops/v3/fable/08-V2-ROADMAP-REFACTOR.md`; this file proposes them, it does not make them.

## Themes (each one a candidate ledger phase)

### T1. Finish 2.0 on one case flow (the redesign)
- Problem: a resident with a case tomorrow meets four capture screens, an 88-control case page and a log step that
  never asks for what is missing; a typed attending is lost without a Save tap (Z-02b, reproduced twice in run 132:
  `ops/review-pack/FLOWS.md`). The owner's feedback is "cluttered" (`ops/review-pack/FEEDBACK.md`).
- Outcome: pasted note → case page in 3 taps (now 6); prepared case → logged in 2 taps + 1 per missing field, 0
  characters, 0 fields owed (now 13 taps, 27 characters, 2 owed); every tab root and the case page ≤ 7 controls and
  ≤ 40 words above the fold at 375×667 (now up to 13 and 133), enforced by a script.
- Items (packets 001–010, 013, 014):
  1. Auto-save typed case fields (test + Planner journey 13 → 11 taps).
  2. Build the Flowline foundation: roles, OR-dim palette, flags, core components, surface-budget script (catalogue
     and token tests).
  3. Merge paste, pre-chart, board and new-case into one Capture sheet (journeys; de-identification evals unchanged).
  4. Rebuild the case page on a pure view-model: stages, collapsible sections, provenance, ranked tool row, depth
     (200-item placement fixture ≥ 90%).
  5. Add ask-to-finish logging: `logQuestions`, question sheet, confirmation card with the count line (invariant
     tests; started in run 133 if `expo/content/logQuestions.ts` exists).
  6. Recompose Today (budget script).
  7. Recompose Log: To finish queue, count line, toast, Progress, tally, day wrap-up.
  8. Move Library pages to glance / working / deep dive without changing a clinical string (content hash test).
  9. Put the v1 screens in the new shell (`appstore-parity.test.ts` unchanged).
  10. Welcome demo, onboarding questions, feedback button, saved sites.
  11. Largest-text and device layout pass (owner's iPhone).
  12. Device smoke flows and interruption checks (Maestro, 6 flows).
- Depends on: owner approval of the dispositions in `08` (question 1). Uses approved scope only (Phases Y, W, E, D, B;
  D-48, D-55, D-58).
- Conflicts with: none. D-12 holds (presentation only for v1 screens); D-51 holds (purple means Suggested only).
- Size: L (about 22 sessions). Risk: privacy (D-07, the Capture merge touches the review step), ACGME (D-13, the log
  card sits next to filing; the filing protocol is not changed).

### T2. Trust and release for 2.0
- Problem: 2.0 cannot reach residents until the filer is proven on the live site, the build is on TestFlight and the
  App Store record is updated (`ops/v3/STATE-OF-2.0.md`, blocked rows; GAS2-34, GAS2-35).
- Outcome: one supervised live filing with read-back; a TestFlight build testers install; App Store submission with
  the privacy label and screenshots from the redesigned screens.
- Items: the KEEP rows of Phases D, R and L listed in `08` §3 Stage 3 (existing rows, no new ones).
- Depends on: owner actions already queued (Apple, ACGME sign-in on the device). T1 for screenshots.
- Conflicts with: none.
- Size: M. Risk: ACGME (D-13, D-49), App Store (D-05).

### T3. One identity for a case (repository, envelope, model task registry)
- Problem: a case lives in three storage keys written separately; a crash between writes can leave a logged case with
  no workspace or a receipt with no case (`07` A1–A3). Model tasks share no guard (`07` A7).
- Outcome: 50-case replay with a failure after every write: 0 duplicate logs, 0 detached tasks, 0 lost ticks. One
  client runs every model task and refuses a prompt version with no eval record.
- Items (packets 011, 012, 024): add `CaseRepository`; add envelope fields; add the consistency check; add
  `services/llm/` registry; move case-build to schema v2 (placed, provenanced items); emit content packs.
- Depends on: T1 shipped. Schema v2 release depends on a measured eval (question 5).
- Conflicts with: none. Matches `ops/v3/ROADMAP.md` theme 1 (identity first).
- Size: M–L (6 sessions). Risk: ACGME (receipts), privacy.

### T4. Resident depth: attending card, patient-aware arithmetic, deficit guidance, hand-offs
- Problem: after logging works, the next reasons to open Gas daily are the attending's preferences, the dose for this
  patient and what to chase for minimums (`06` F03, F05, F08, F11, F15; Capnolog matrix rows 10–13 in `02`).
- Outcome: a preference saved after case 1 appears on case 2; each deficit names rotations that fill it; a plan
  message and a read-aloud handoff outline come from the case in 1 tap.
- Items (packets 015–018).
- Depends on: T1. Packet 016 needs a clinician review of the weight-basis map before its flag turns on.
- Conflicts with: none; 016 is written to stay inside D-05 and D-14 (reference arithmetic, source one tap away,
  nothing on crisis pages).
- Size: M (6 sessions). Risk: clinical (016), privacy (attending names stay on the device).

### T5. Accounts, encrypted store and sync
- Problem: the log is on one phone with no account, no encryption at rest beyond the OS and no second device (C rows).
- Outcome: restore 1,000 synthetic cases twice with identical hashes; two devices converge; conflicts on ACGME fields
  are shown, never auto-resolved; zero cross-user reads in policy tests.
- Items (packets 025, 026): the Phase C rows kept in `08`.
- Depends on: T3; question 2 (tester sign-in) and question 6 (native dependencies).
- Conflicts with: none (D-04, D-08, D-15 followed).
- Size: L. Risk: privacy, ACGME record integrity.

### T6. 3.0-1: Gas outside the app and the atlas in the case
- Problem: the case is only reachable by opening the app; the block atlas is not reachable from the case (D-58 first
  priority; `ops/v3/ROADMAP.md` theme 2).
- Outcome: case → scan in 2 taps with return to the same place; a Lock Screen widget and evening brief; text shared
  from another app or a board photo lands in Capture; a Live Activity with a clock and the next item; one-tap
  on-device dictation.
- Items (packets 019–023).
- Depends on: T3; P-06 evaluation; question 6.
- Conflicts with: none. Widgets and Live Activity payloads carry no patient fact (D-07) and no directive (D-05).
- Size: L (9 sessions). Risk: App Store (extensions), privacy.

### T7. 3.0-2 to 3.0-4 (learning, program features, platform)
- Contents and order: `ops/v3/fable/09-MASTER-PLAN.md` §3.4–3.6. No packets yet: each phase opens with a planning
  session (studio rule §8). Largest items: question bank and spaced review from logged cases, program dashboard on the
  de-identified copy (D-04), iPad and Watch surfaces.
- Size: L. Risk: clinical review capacity (D-25), D-17 (national averages) still blocked.

## Findings to turn into rows at intake

- A pain case that carries an open ASA question stays "owed": `openRequiredAsks` counts it and `answerAsk` refuses
  ASA on a pain case (`expo/content/caseWorkspace.ts`). No path that creates the state was found. Row: drop
  procedure-only asks from a pain case, with a test.
- `expo/content/logQuestions.ts` and `roles()` / `orDim` in `expo/constants/theme.ts` exist from run 133 (tests
  `log-questions.test.ts`, `roles.test.ts`); packets 005 and 002 extend them.

- Packet 001 is done (Z-02b, run 133). On the case page a typed attending or site is saved as typed, without the
  de-identifier (as before the change). Row: run typed ACGME text fields through the identifier check, as
  `answerLogQuestion` does.

## Not doing, and why

- Numeric confidence on ACGME fields: replaced by agreement classes A–E (`05` §6.2); a number invites over-trust.
- Automatic ACGME submission or retry: D-13, D-49.
- Any paid tier, ads or gated v1 content: D-03, D-12.
- Storing the pasted note, audio or board photo: D-07.
- A chat assistant tab: the model stays behind structured tasks (D-51, D-53); a free chat cannot hold D-05.
- Intra-operative record keeping, alarms or redose prompts: D-05 and `ops/REGULATORY.md`.
- The 14 CUT rows and 147 MOVE rows in `08`, each with its reason there.

## Questions for the owner (each with choices and the default if nobody decides)

1. Approve the 2.0 finish line and the row dispositions in `08` (KEEP 72, RESCOPE 10, MERGE 15, MOVE 147, CUT 14)?
   (a) approve as written; (b) approve with changes; (c) keep the current phase order. Default: (a), the intake
   applies `08`; nothing is deleted, moved rows keep their ids. Packets 001 and 002 need no disposition change and can
   start before the answer.
2. Tester sign-in for TestFlight: (a) email code now, Sign in with Apple when any third-party sign-in ships; (b) wait
   for Apple. Default: (a).
3. Usage counts for ranking tools and sections: (a) kept on the phone only; (b) also in the de-identified copy.
   Default: (a).
4. Colour meaning (teal action, red crisis only, purple Suggested only): (a) adopt; (b) keep current tones.
   Default: (a), since it tightens D-51 and changes no content.
5. A capped live eval ($2) on gas-dev for case-build schema v2: (a) yes when packet 012 is ready; (b) not yet.
   Default: (b).
6. Native dependencies (widget extension, speech module, encrypted database): (a) evaluate per packet with a written
   proposal; (b) none before 2.0 ships. Default: (a), and nothing is added without the proposal being answered.

The same six questions, with more detail on each choice, are in `ops/v3/fable/09-MASTER-PLAN.md` §7; where the two differ, `09` is the fuller text.
