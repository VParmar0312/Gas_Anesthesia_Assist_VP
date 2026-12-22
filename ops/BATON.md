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
| Held by | Nobody: UltraCode session 4 paused by the owner on 21 Dec 2026 (app restart; the next session uses a new model). Last holder: Claude Opus on the Mac, session 4 |
| Updated | 2026-12-21 UTC (session 4 paused before its END steps) |
| Branch | claude/ultracode-s4 (from main 00c86e6) |
| Last pushed commit | this commit, on claude/ultracode-s4; main fast-forwarded to it (gate r3b at 8835e386, green: 2,361 tests, e2e green, web and iOS export, journeys 19 OK, budget 0 enforced failures, flow 42/42, axe 0, 0 raw dates; prefs-entry, favorites, note, editor, states, case-stage, header-title-fit, item-tools 40/40, add-to-case and shared-values (0 writes of a value) exit 0; s4-f3-check 11 OK; native check scratch/ultracode/s4/native/r3b) |
| Last reviewed commit | 61e478aa: session 4 stranger review of 00c86e6..61e478aa (wf_4d5a2710-89a, four areas, each finding verified at HEAD; completeness critic): rows S-208 to S-223, S-086 accessory note corrected, S-089 and S-090 back to in progress (§4.5), phone items 409 to 414, GAS2-S4-5 |
| Starting checks | 2,109 tests, exit 0; e2e 21/21; web and iOS export OK; journeys 19 OK; flow 29/29; a11y axe 0, small targets 0; surface budget 0 enforced failures (/log 15/55 report-only); contrast standard and increased 0 failures; safety net 28/28; overnight-audit OK; date-text-check 0 raw dates; weekly-review bar check OK; screenshots 132, 0 errors; quick-lines 66 kept whole, 427 clamped; perf Today 567 ms median; npm audit 9 moderate; END logs scratch/ultracode/s3/end3/summary.txt; native matrix scratch/ultracode/s3/native/end3 (SE and Pro; the Pro Max cannot pass the passcode sheet, S-166) |
| Row in hand | S-207 (in progress, unreviewed partial work in scratch/ultracode/wt/s4-t1 and scratch/ultracode/s4/patch/s4-t1-partial.patch). Session 4 units U4.1 to U4.8 all built and on main; S-089 and S-090 in progress (§4.5) until S-199 (owner) and S-207 close; S-216 in part |
| Next step | (1) Finish S-207: rebuild it from scratch/ultracode/s4/args (spec in the ledger row) or finish the partial worktree, then critic and adversarial review, apply, npm run check. (2) Session 4 END (program §4.8), not started: run zsh scratch/ultracode/logs/end-checks-s4.sh (written, not run); start Metro (cd expo && npm run sim:metro) and run zsh scratch/ultracode/logs/native-matrix-s4.sh scratch/ultracode/s4/native/end, compare with scratch/ultracode/s3/native/end3; update HANDOFF §2 and §3 (new scripts: header-title-fit-check, crisis-large-text-check, shared-values-check, s4-f3-check; date-text-check now covers /log), RUNLOG, OWNER-REVIEW; remove worktrees; checkout main; python3 scripts/testflight.py check. (3) Then session 5 (D-116) on claude/ultracode-s5 from main. Blocked: none |
| Uncommitted intentions | None in the repository. Outside it (git-ignored scratch, this Mac only): the S-207 partial worktree, and the two END scripts above |
| Owner items waiting | Session 4: GAS2-S4-1 to GAS2-S4-5 (each with a default), phone items 409 to 414. Session 3: GAS2-S3-1 to GAS2-S3-6 (each with a default), phone items 404 to 408. At the pause: build A and item 403; GAS2-S2-1 to GAS2-S2-14 (S2-14 needs an attending: which dose a drug page draws large, S-152); the asked-at-the-pause list. Earlier: GAS2-U16-1 (title caps at accessibility sizes, default a), GAS2-HQ-2 (urgent: textbook Drive IDs in a public repository, S-103), GAS2-HQ-1 (hold step 2), GAS2-Y05B-1, C-06a phone check of the code email, GAS2-D91-1 (low), GAS2-L17-1, GAS2-K31-1, GAS2-C23-2, GAS2-S030-1, GAS2-C06A-1, GAS2-ACGME-1, GAS2-PROD-2, GAS2-S007-1, written ZDR (D-67), C-19 policy publish, S-002 iPhone check. Attending rulings: ops/TESTFLIGHT-REVIEW.md items 388-390 (D-93) |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

- Run 144 (Claude): a v1 drug value is corrected in `content/drugChecks.ts` (`corrections`, plus `doseSources` and the
  drug's name in the expected list of `tests/drug-checks.test.ts`), never in `content/appstore/drugs.v1.ts`, which the
  parity test pins verbatim. Diff the catalog JSON before touching the content hash: a drug with a refurbished twin
  renders through `features/DrugDetail.tsx` (outside the hash), one without also gets an `rx-` page (inside it).
- Run 144: FDA labels for the sweep are read with `curl` on `dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=…`
  then `/spls/{setid}.xml`, stripped to text with a small stdlib script. Filter titles for INJECTION; some drugs have
  no current US label (pancuronium). Do not put a full date in library text: `eval:deid` pins the false-positive count.
- Run 144: `expo/utils/deidentify.ts` is copied into `supabase/functions/_shared/` by `npm run gen:case-build`. Change
  the app copy and test E-33c fails until it is regenerated, and the function wants a redeploy (GAS2-C23-3).
- Run 144: the `eval:deid` false-positive pin is 60 spans, not 82 (E-03f removed 22). Read what a flagged span is
  before accepting the pin: those 22 were the word "dobutamine", which a pasted plan was losing.
- Run 135 (Claude) reviewed Codex's 74ae0d7 (docs only). S-006 rebuilt Today on `features/today/todayView.ts`.
  Repeat last stays on Today below search; templates moved to Log with press-and-hold. Keep the B-20d gate on
  "No case yet". CaseCard is now named by its visible text (S-043).
- Preferences: Screen shows a gear (label "Preferences") when back is false; it passes from=pathname, and about.tsx Back returns there (content/routes.ts prefsBackTarget). Check with node scripts/prefs-entry-check.js expo/dist.
- Add to case: features/case/AddToCase.tsx on library, drug and tool pages; content/caseWorkspace.ts addLibraryRef (one source per page). Check with node scripts/add-to-case-check.js expo/dist.
- Favorites: features/today/todayView.ts todayFavorites (max 6) draws Today's strip; library, drug and tool pages toggle favorites with the header star (features/FavoriteIcon.tsx). Check with node scripts/favorites-check.js expo/dist.
- Note: the header icon (features/EntryNote.tsx NoteIcon) opens EntryNoteCard's editor through openEntryNote(entryId). Check with node scripts/note-check.js expo/dist.
- Swipe: use components/flow/SwipeRow.tsx (PanResponder). Never import ReanimatedSwipeable or react-native-reanimated: B-06i stubs them and the screen goes blank. Check with node scripts/swipe-check.js expo/dist.
- Surface budgets count the 5 tab-bar buttons (GAS2-S006-1). Do not change the counting or raise a budget.
- S-002 needs an iPhone. S-004 and S-005 remain open for device checks and owner choices.
- No live tests from cloud. Use only synthetic data. No production access or build upload.
