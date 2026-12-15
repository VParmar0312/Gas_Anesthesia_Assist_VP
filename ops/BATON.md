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
| Updated | 2026-12-15 UTC, run 139 |
| Branch | claude/eloquent-fermat-pbed1y → main (fast-forward only) |
| Last pushed commit | git log -1 origin/claude/eloquent-fermat-pbed1y after fetching the branch |
| Last reviewed commit | aa9fcf7 (run 139: read-only stranger review of ebc097c..aa9fcf7; findings are rows K-53, C-31a, S-046 fixes) |
| Starting checks | 1,348 tests, 17 mock e2e, export, 17 journeys OK, zero STOP, scripts/swipe-check.js 11/11, case-stage-audit, flow-audit, prefs-entry-check 6/6, favorites-check 6/6, add-to-case-check 26/26, note-check 7/7, section-state-check 7/7 PASS (run 139). |
| Row in hand | Run 139: S-008 in progress (units 1 content hash, 2 header star, 3 note icon and block images first, 4 tier report, 5 drug dose first, 6 Quick sections closed after the first). S-054 unit 3 (dose to notes, checklist in part) committed; S-054, S-007 in progress. S-009 unit 3: one Tools list (Discovery TOOL_TILE_IDS); unit 4: v1 page frame (features/V1Frame.tsx); unit 5: tabular values on v1. S-009 done. S-054 unit 5: ABG values to case notes; unit 6: Add from the Library on the case page. S-054 done. S-008 unit 7: section state per page type; unit 8: numbers marked in bullets (rule 3); S-008 blocked on GAS2-S008-1. S-010 unit 1: feedback row; unit 2: depth follows the training year; unit 3: main site at onboarding; unit 4: welcome sample on a clean phone (content/welcomeDemo.ts, features/welcome/WelcomeDemo.tsx); unit 5: Feedback header item on development and preview builds (content/feedback.ts feedbackInHeader). K-33 and K-34 done: Connect your schedule on Log → Rotations (services/scheduleFeedCore.ts; link in the Keychain only; pull to refresh). K-35 units 1-2: Today day line, Plan tomorrow line, the day's service orders templates, the day's site when it matches a logged site; K-35 blocked on GAS2-CAL-3 only. S-021 done (fresh 2026 Q4 set, scored once); S-020 blocked on GAS2-S020-1. S-063 and S-064 done (rules-2026-12-15c). S-029 done: a stopped journey exits 1 and is named in the last line. S-027 done: asked-about, discussed, offered or questioned techniques fill no ACGME field (rules-2026-12-15d; review fixes 15e). S-045 done: Today's hero Next line is the first item to do (content/caseSections.ts nextAction), two lines on the card. S-042 done: Capture names an unreadable case, board or log store before the first write. S-032 done: line-audit opens closed sections first and names what it cannot find. E-06g done: caudal read as Epidural (rules-2026-12-15f). Subagents (owner allowed 15 Dec): K-42 done (built in a worktree, merged here). Calendar review rows K-48 to K-52; K-51 done (worktree, merged); K-48, K-49, K-50 done. K-52 done (redirect onto http refused). Z-02e done: one first-run card at a time, Skip beside the question. S-028 done (worktree agent, merged here): all 915 curated items carry section and kind; held-out 94%/92%. C-31 done, C-28 in progress (privacy policy waits on C-19). S-046 done (checklists you own; S-046a follow-up). S-041 improved 21→18 controls and blocked on GAS2-S041-1. S-034 done (per-row staff choice on a board; S-034a follow-up). Stranger review of ebc097c..aa9fcf7 done: S-046 fixes sent to the S-047/S-048 agent; K-53, C-31a rows. K-53 in progress (manual redirects; phone check TestFlight 328). S-034a done; S-034b row. S-047 and S-048 done (checklist versions; edit on the case), S-046 review fixes in. S-034b done; S-034c row. C-14 done (worktree agent, merged here): per-resident daily request cap 60 in ai_hold (migration 20261215100000, not applied) and a 40,000-byte body limit; deploy is GAS2-C14-1. S-034c done (worktree agent): strip offers only where the board reader agrees, 13,882 -> 0 unsafe offers over 189,504 synthetic texts; S-034d row. |
| Next step | Run 139 ended at a checkpoint the owner asked for (substantial build, owner items open). Next rows needing no owner, phone or build: S-034c (single strip agreement), S-046a (owned-list entry points, /my-checklists budget), C-31a (eval path under the daily ceiling, 2.x). Then python3 scripts/finish_line.py --list. Worktree agents: hard-link node_modules (cp -al), never symlink; keep the gate script outside the shared scratchpad; re-gate each merged commit in the main tree. |
| Uncommitted intentions | None |
| Owner items waiting | GAS2-S020-1 (S-020 against D-61), GAS2-CAL-3 (attending names from the calendar), GAS2-FB-1 (which builds show the Feedback header item), GAS2-PROD-1 (production build points at gas-dev), GAS2-ZDR-1 (zero data retention confirmed?), GAS2-C31-1 (eval switch on gas-dev at next deploy), GAS2-C28-1 (consent re-ask), GAS2-C14-1 (apply request-cap migration and redeploy case-build on gas-dev), GAS2-S041-1 (OR crisis chips vs the 10-control budget), GAS2-34 sign-in template step (no build), GAS2-S008-1 (160 px target), GAS2-AI-1, GAS2-DICT-1, GAS2-FILE-1, GAS2-S007-1, GAS2-CL-1, GAS2-ICON-3, TestFlight checks 287–331, icon art (D-64), D-31 resident fill. Defaults in OWNER-REVIEW. |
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
