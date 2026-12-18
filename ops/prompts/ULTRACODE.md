# UltraCode run prompt (18 Dec 2026)

Paste everything below the line into a new Claude Code session on this repository (research environment, studio-hq attached). Written by run 145 from three independent drafts, a judge and a repo check (15 fixes). Update it when decisions or the build order change.

---

ultracode

Gas 2.0, VParmar0312/Gas_Anesthesia_Assist_VP (app in expo/; studio-hq attached). Focus (D-92): a working app that logs a case and files it on the ACGME Case Log with the least resident effort. Close verified 2.0 rows, sharpen weak ones, make the main screens clearly better. Build only "2.0 finish line" rows (D-59); 3.0 ideas go to ops/v3/PLAN-INBOX/. Business, legal and store items get one line in ops/CONSIDERATIONS.md, never a row. Attending rulings go to "Final attending review" in ops/TESTFLIGHT-REVIEW.md (D-93).

1. Start (lead). Do AGENTS.md "Start of every session" in full, feedback issues included. Read ops/BATON.md. This run batches milestones (ops/guides/SESSION-WORKFLOW.md); keep each unit to 8 commits or fewer. Run `python3 scripts/pickup.py` and `python3 scripts/finish_line.py --list`. Keep your context small (agent briefs ≤ 15 lines). A stranger agent reviews the commits since BATON's "Last reviewed commit", plus runs 143 and 144; each finding becomes a row.

2. Plan (read-only agents).
- Skip rows waiting only on an iPhone, Mac or live service: S-002, S-005, S-058, S-013, S-014, S-023, C-06a, W-11 and L-01 to L-06. From the other rows' latest "Left:" notes, pick 6–10 units in D-59 order (ops/PLAN.md §5). Likely:
  - S-006 and S-007: fold words toward 40 and controls toward 7. /today joins ENFORCED only once it is within budget (D-77).
  - S-004: the control budget; record the SE overage (D-75).
  - M-12: duration and blood loss, on a fresh blind set.
  - K-23, mocked, with a golden set and a measured accuracy.
  - K-53; B-11 bottom-third placement.
  - Y-05b setups: research environment only, chapters by Drive file ID, one setup per commit, no textbook text committed.

  Each row's packet in ops/v3/fable/BUILD-PACKETS/ is its spec; every unit gets a measurable close test.
- Design baseline (root, after the web export; keep the output): `scripts/screenshots.js expo/dist --out <scratch> --sizes se,15,promax --schemes light,dark`; a11y-audit.js, flow-audit.js, surface-budget.js; contrast-audit.js with label `standard`, then `increased` with `PREFS='{"contrast":"increased"}'`; line-audit.js (blocks from `npm run readability -- --json`). A design critic judges it against ops/v3/fable/04-DESIGN-SYSTEM.md and ops/design/DESIGN-AUDIT.md, ranking findings by the taps and reading they cost a filing resident. Significant findings become new 2.0 S or Y rows.
- Units get disjoint files; those sharing a screen or expo/tests/content-hash.test.ts run in sequence. Write the batch into ops/BATON.md.

3. Build. One agent per unit, in its own worktree (node_modules via `cp -al`), briefed with the row, the packet, its files and these rules. Failing test or measured baseline first; logging, filing and Progress measured with `node scripts/review-journeys.js expo/dist --json <file>`. Every filing change gets a mock-ACGME e2e case (expo/tests/mock-acgme/). Agents return a diff and evidence; only the lead commits or edits LEDGER and BATON (D-58, D-85).

4. Verify. A fresh reviewer tries to break each diff: `filed` without read-back (D-13), Progress counting unfileable cases (D-88), PHI, unsourced clinical edits, weakened tests, accessibility or budget regressions, unsupported claims.

The lead applies the diff in the main tree and runs the gate:
- from expo/: `npm run check`, `npm run test:e2e` and `npx expo export --platform web`;
- from the root: `node scripts/review-journeys.js expo/dist` with no STOP, plus the unit's check scripts.

Then: one commit per unit, ops/BATON.md updated in it; evidence and before/after numbers in the ledger row (`python3 scripts/ledger.py done` only when done); push and fast-forward main (D-33).

Hard limits:
- Clinical values and checklist wording change only with a source read this session and a Corrections row; never cite from memory (mark [UNSOURCED]).
- Synthetic data only. No live proxy or model call; no Supabase deploy, migration or Auth/email change; nothing touches gas-prod or apps.acgme.org.
- Never change the bundle ID, or v1 content outside Corrections.
- A new dependency or native app.json change goes to ops/OWNER-REVIEW.md with a default; build the safe default.
- No react-native-reanimated (components/flow/SwipeRow.tsx).
- Never raise a surface budget or change its counting (D-61). Keep D-60's colours and D-74's single Crisis chip.
- Never weaken, skip or delete a test. No PR, no force-push, never rewrite main.
- Hand labels: convention written first, one convention for every set, a blind held-out set.
- Device-only checks (VoiceOver, haptics, AX5) go on the owner's phone list, never marked done.

5. Stop and close. Stop starting units when the batch is done, only owner, device or clinician work remains, or a unit fails its gate twice (revert it; mark it blocked with the error).

A completeness critic reopens any "done" its evidence does not prove. Then do AGENTS.md "End of every session" in full, including studio-hq PORTFOLIO.md and OWNER-QUEUE.md. The final message follows AGENTS.md §3 step 7, plus the before/after design numbers and whether a new TestFlight build is needed, with screens to check (D-45).