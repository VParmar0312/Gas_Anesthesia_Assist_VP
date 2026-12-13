# Baton: the run in hand

**Read this first after a model switch** (`ops/guides/MULTI-MODEL.md`). One screen, overwritten (not appended) before
every push. It says what the last model was doing at the moment it stopped, so the next model continues instead of
re-reading the 400-line handoff. The handoff (`ops/HANDOFF.md`) stays the full record; this file is only the live edge.

Rules (AGENTS.md Part 1, "Two models in turn"):
- Update it in the same commit as the work it describes, before `git push`. If a session ends without warning, the
  last pushed baton is still true up to the last pushed commit.
- Never put a secret, a patient detail or chat text here. Plain facts: rows, files, commits, next step.
- "Last reviewed commit" moves only after the incoming model has read the diff since it (X-05).

| Field | Value |
|---|---|
| Held by | Nobody (run 133 stopped after the S-005 commit) |
| Updated | 2026-12-13 UTC, end of run 133 |
| Branch | main (run 133 worked on claude/determined-maxwell-mh8via and fast-forwarded main) |
| Last pushed commit | Fetch, then git log -1 origin/main (run 133's finish commit is the head of main). |
| Last reviewed commit | 9e19313 (run 133 reviewed up to here; the next model reviews 9e19313..HEAD: ops/v3/fable/ documents, expo/content/logQuestions.ts, roles and orDim in expo/constants/theme.ts, packet 001 in features/CaseWorkspace.tsx and components/ui Field, expo/components/flow, content/flags.ts, scripts/surface-budget.js, review-pack.js --metrics-only, six test files) |
| Starting checks | 1132/1132 tests, 17/17 mock e2e, web export builds. /catalogue: axe 0, small targets 0, contrast 0 under 4.5:1. node scripts/surface-budget.js expo/dist: 2 within budget, 11 over, 0 enforced (report-only). |
| Row in hand | S-004 (in progress): placement rules, sections, compact top, depth control and tool row are done |
| Next step | S-004: the stage switch (Prep · In room · Log; packet 004, spec 05 §4) and remembered dismissals; then decide with the owner whether the 7-control budget or the 4-chip tool row gives way (now 8 controls, 57 words, 0 primary above the fold; "/case/{id}" stays out of ENFORCED). Tool row: expo/content/caseTools.ts, expo/features/CaseTools.tsx; agreement 77% / 81% on 8 cases, below target (S-030). Depth: Preferences.caseDepth, unset = Full; `defaultDepth` deliberately not wired (GAS2-S004-1). |
| Uncommitted intentions | None |
| Owner items waiting | Signed build checks 281–283 and skipped 246–280. Confirm gas-dev prompt case-build-2026-12-12d. J-K33a, X-10, Y-16 and X-14 keep their defaults. |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

- S-004 step 2: `expo/features/CaseSections.tsx` replaces the per-phase panels in `CaseBody`. Tickability is
  `hasCheckbox` (only authored Watch-for items lose the box), NOT `kindFor`; progress everywhere goes through
  `checklistProgress` (Today, Plan, the prep line, the heading). `acceptCaseItem` clears a suggestion's marker;
  Dismiss removes the item and does not yet remember the dismissal (spec 05 §4.5). When reading journey output,
  grep for STOP as well as OK: `scripts/review-journeys.js` exits 0 when a journey stops.
- S-004 step 1: `sectionFor`, `kindFor`, `tierFor`, `groupBySection`, `atDepth`, `defaultDepth` in
  `expo/content/caseSections.ts` (pure; the packet named `features/case/`, but pure logic lives in `content/` here).
  Ten sections, not the spec's eight (05 §4.3 note). The new optional `CaseItem` fields of spec §4.2 are NOT added to
  the stored type yet; the functions accept them if present. `defaultDepth(year)` assumes year 1 = CA-1; nobody has
  checked what `yearInProgram` 1–4 means against the ACGME form. Do not tune the word rules on the held-out items.
- "Just log it" (paste screen): `plannedForLog` in `expo/content/acgme/planToCase.ts` makes the draft even when the
  note lacks a field; the case opens at `/case/<id>?log=1`, which opens the log sheet (`logNow` on `CaseBody`). It
  does not call `buildInBackground`. `AsyncButton` has a `subtle` option now. Haptic event `answerChosen` (light).
- S-005: `expo/features/LogFlow.tsx` (sheet), `expo/content/logFlow.ts` (pure steps and rows, 9 tests),
  `expo/components/flow/QuestionCard.tsx` and `LogConfirmCard.tsx` (in `/catalogue`). `FinishCase` in
  `features/CaseWorkspace.tsx` only opens the sheet; the case page no longer calls `saveToLog` there (a test enforces
  it). The sheet keeps the layout it opened with (form for 4 or more questions, else cards). `typedPatch`, `owedAfter`
  and `typedValue` in `content/typedFields.ts` are unused by screens now. The Planner journey in
  `scripts/review-journeys.js` answers through the sheet: 15 taps, 27 characters, 0 fields owed.
- Intake done (Z-04, D-59): every open row outside Phase S starts its notes with `[D-59: …]`. Do not build a row
  tagged "Moved to" or "Cut" before the finish line. GAS2-FR2–6 are answered: the defaults stand (D-60).
- Packet 002 built: `expo/components/flow/` (9 components, `model.ts`), `expo/content/flags.ts` (read by nothing
  yet), `scripts/surface-budget.js` (add a route to ENFORCED when its packet lands). Icons are lucide, through
  `components/ui/icons.ts`; the SF Symbol names in 04 §2.6 do not apply. Not built from the packet: the static
  one-primary-button report (buttons live in feature files, so a per-route count would mislead; measure it on the
  rendered screen in packet 004 instead).
- Run 133, continued: packet 001 built (Z-02b done). The case page's typed attending and site save on blur, on
  Return and before logging. Check on an iPhone: type an attending, tap "Case done · log it" directly.
- Run 133 (Claude Fable): Z-03. Read `ops/v3/fable/00-EXECUTIVE.md` first (one screen). The ledger rows of other
  phases were not changed; `ops/v3/fable/08-V2-ROADMAP-REFACTOR.md` is a proposal the owner must approve (09 §7 q1).
  Built two unused-by-screens pieces: `expo/content/logQuestions.ts` (packet 005 logic) and `roles()` / `orDim` in
  `expo/constants/theme.ts` (packet 002 start); extend them, do not duplicate. Mockups HTML was cut.
- Run 132 (Claude): review pack only, no product code. Pack numbers are as of 9b54c7a; if main moves before Z-03,
  re-run `node scripts/review-pack.js` and `node scripts/review-journeys.js --json` against a fresh web export.
- See [run 131](audits/run-131.md), [130](audits/run-130.md) and [129](audits/run-129.md). No clinical changes,
  production access, live portal use, dependency changes or build upload in 131.
- ad7a424 records the reviewed tap before page dispatch. 8562ff0 checks the list on restart even if no reply
  arrived. 09d9cde keeps conflicting evidence pending. f312824 exercises the accessible Confirm action and
  Weekly review. Only read-back can mark a case filed. Never retry a pending submission automatically.
- For offline work, use the synthetic browser and store fixtures. Verify lost replies and competing taps there.
  D-28a tracks the missing reconciliation path. Verify real columns and recoverable import before connecting it.
  The current receipt protects one device. Test old backups and multiple devices under C-10.
- Preserve midnight dates, editor drafts, cover and focus on Crisis return. Check native keyboards, Face ID,
  VoiceOver and modal dismissal on a small iPhone. Atlas rights and visual review remain manual.
- [Preparation](evals/accuracy.md) still has four low scores and two evidence gaps. X-13 needs the Mac.
  Keep L-27 and faculty review open. Keep the [welcome study](design/welcome-study.html) and
  [five V3 proposals](v3/ROADMAP.md) outside the shipped app pending approval. Do not redo J-K01 or E-19.
