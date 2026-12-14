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
| Held by | Claude, run 139 (14 Dec 2026), branch claude/eloquent-fermat-pbed1y |
| Updated | 2026-12-14 UTC, run 139 |
| Branch | claude/eloquent-fermat-pbed1y → main (fast-forward only) |
| Last pushed commit | git log -1 origin/claude/eloquent-fermat-pbed1y after fetching the branch |
| Last reviewed commit | S-008 unit 2 commit (run 139 review of 32eaf51, 4acac99, unit 2) |
| Starting checks | 1,252 tests, 17 mock e2e, export, 17 journeys OK, zero STOP, scripts/swipe-check.js 11/11, case-stage-audit, flow-audit, prefs-entry-check 6/6, favorites-check 6/6, add-to-case-check 10/10, note-check 6/6 PASS (run 139). |
| Row in hand | Run 139: S-008 in progress (units 1 content hash, 2 header star, 3 note icon and block images first, 4 tier report, 5 drug dose first). S-054, S-007 in progress. |
| Next step | Review due now (15fb794, unit 5 commit, the next). Then S-008: tier-2 presentation (sections collapsed except the first; 03 §5 rule 1) measured with npm run readability tiers; owner question on the ≤ 160 px target (not reachable under a title, alias and badge). tests/content-hash.test.ts must stay green. |
| Uncommitted intentions | None |
| Owner items waiting | GAS2-34 sign-in template step (no build), GAS2-AI-1, GAS2-DICT-1, GAS2-FILE-1, GAS2-S007-1, GAS2-CL-1, GAS2-ICON-3, TestFlight checks 287–302, icon art (D-64), D-31 resident fill. Defaults in OWNER-REVIEW. |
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
