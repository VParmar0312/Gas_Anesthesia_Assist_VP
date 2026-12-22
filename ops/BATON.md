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
| Held by | Claude Opus 5.6 on the Mac: UltraCode session 4 END, then session 5 (D-117, sitting of 21 Dec 2026 18:31 to about 21:31 PST) |
| Updated | 2026-12-22 UTC (session 4 END under way) |
| Branch | claude/ultracode-s4 (from main 00c86e6) |
| Last pushed commit | this commit, on claude/ultracode-s4 (npm run check 2,383/2,383); main still at df7d5988 until the closing gate is green |
| Last reviewed commit | 96f2cc4d: closing stranger review of the session 4 commits not yet read (wf_9f5c4909-978, 14 findings, all verified: S-225 to S-230) and a completeness critic (S-232 to S-234, item 416; S-092 back to in progress) |
| Starting checks | 2,109 tests, exit 0; e2e 21/21; web and iOS export OK; journeys 19 OK; flow 29/29; a11y axe 0, small targets 0; surface budget 0 enforced failures (/log 15/55 report-only); contrast standard and increased 0 failures; safety net 28/28; overnight-audit OK; date-text-check 0 raw dates; weekly-review bar check OK; screenshots 132, 0 errors; quick-lines 66 kept whole, 427 clamped; perf Today 567 ms median; npm audit 9 moderate; END logs scratch/ultracode/s3/end3/summary.txt; native matrix scratch/ultracode/s3/native/end3 (SE and Pro; the Pro Max cannot pass the passcode sheet, S-166) |
| Row in hand | S-207, S-217, S-218, S-221, S-223, S-231 being rebuilt or reviewed in worktrees scratch/ultracode/wt/s4-t1, s4-w1, s4-g4; S-234 (two native states left: Apfel answered, a value chip) |
| Next step | Apply each passed patch from scratch/ultracode/s4/patch (git apply --3way --index), npm run check, commit; then gate-s4.sh, the affected END checks, the native matrix (order corrected), HANDOFF, RUNLOG, main; then session 5 on claude/ultracode-s5 |
| Uncommitted intentions | Smoke flow drafts in scratch/ultracode/s5/draft (U5.3); each walked on the simulator so far: capture, log, crisis, filing on the mock |
| Owner items waiting | Ranked list at the top of ops/OWNER-REVIEW.md (end of session 4), with four larger changes to approve: GAS2-S4-6 to GAS2-S4-9 |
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
