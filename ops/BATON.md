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
| Held by | UltraCode craft program (`ops/prompts/CRAFT-PROGRAM.md`, D-123), Claude on the Mac, session c0a |
| Updated | 2026-12-25 UTC (the owner's 24 Dec) |
| Branch | claude/craft-c0a, cut from origin/main at 9226b725 |
| Last pushed commit | this commit: Phase T (139 rows), the left-out ideas in the plan inbox, retags (C0a step 2). Before it 98821d24 (step 1). App code is still f718a0eb |
| Last reviewed commit | f718a0eb (unchanged; this session has changed no app code yet) |
| Starting checks | On the Mac with the owner's uncommitted `expo-updates` installed: 4,143 tests, e2e 208, journeys 19 OK, `ledger.py check` 0, `test_testflight.py` 12 OK |
| Row in hand | T-C0a.3: the update change made safe (`expo-updates` kept, runtime `2.0.0-n0`, updates off in the store profile, `scripts/testflight.py update`, the offline crisis script) |
| Next step | Craft session c0a, resume at step 3. Pushed: steps 1 and 2. Then 4 (decisions from D-124, program §4 and §5, `--text`), 5 (triage of the 287 open 2.0 rows that existed before Phase T; agents' results are in `scratch/ultracode/c0a/work/`), 6 (worktrees, `scripts/gate.sh`), 7 (Maestro: not installed on this Mac) |
| Uncommitted intentions | `expo/app.json`, `expo/package.json` and `expo/package-lock.json` hold the owner's `expo-updates` change; step 3 commits it made safe (D-123, plan §1). Never stash it, never `git add -A` before step 3. 28 old worktrees and one stash (equal to HEAD, D-101) are expected; step 6 backs up and removes the worktrees |
| Owner items waiting | Ranked list at the top of ops/OWNER-REVIEW.md; Build 0 from `main` after this session |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row; `ops/prompts/CRAFT-PROGRAM.md` (its checksum is in D-123) |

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
