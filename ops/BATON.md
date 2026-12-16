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
| Held by | Nobody: run 143 (Claude, 16 Dec 2026) ended; the next model picks up from main |
| Updated | 2026-12-16 UTC, run 143 |
| Branch | claude/gallant-turing-am44sl → main (fast-forward only) |
| Last pushed commit | git log -1 origin/claude/gallant-turing-am44sl after fetching the branch (L-27a TestFlight helper fix after run 143) |
| Last reviewed commit | 3eb1898 (run 143 read it at pickup); 9a632e6 and the records commit are run 143's own and still want a fresh read |
| Starting checks | 1,637 tests (run 143, after L-32); export OK; contrast and a11y audits 0 failures on the drug screens. 17 of 17 mock e2e; journeys not rerun (no flow changed). |
| Row in hand | None. V-D52f, f1, f3 and j in progress (remaining items in each row's notes); V-D52s, t, u todo. |
| Next step | In the research environment: V-D52u (read the DailyMed label for each of the 44 drugs still "Checked against" and add doseSources or a Corrections row), then V-D52t and V-D52s. V-D52j waits on GAS2-VD52-2. 2.x rows stay off-limits (D-59). |
| Uncommitted intentions | None |
| Owner items waiting | GAS2-D86-1 (attending review of TESTFLIGHT 355), GAS2-VD52-2 (AHA Part 9 PDF), GAS2-R12-1 (Progress counts unfileable cases), GAS2-K31-1 (four help-page hosts), GAS2-C23-1 (redeploy case-build to gas-dev; now also carries C-23 escalation), GAS2-C23-2 (escalation cost), GAS2-S030-1 (four tool-row choices), GAS2-C06A-1, GAS2-ACGME-1, GAS2-SMTP-1, GAS2-PROD-2, GAS2-34 delete test, GAS_ALLOW_EVAL_TOKEN on gas-dev, written ZDR (D-67), C-19 policy publish, L-07b with a TestFlight build |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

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
