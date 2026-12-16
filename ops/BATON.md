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
| Held by | Claude, run 141 (16 Dec 2026), branch claude/eloquent-fermat-pbed1y |
| Updated | 2026-12-16 UTC, run 141 |
| Branch | claude/eloquent-fermat-pbed1y → main (fast-forward only) |
| Last pushed commit | git log -1 origin/claude/eloquent-fermat-pbed1y after fetching the branch |
| Last reviewed commit | 428a616 (stranger review of abd3fc6..428a616, run 140: C-06a torn reads fixed, S-069 minor fixes) |
| Starting checks | 1,569 tests (run 141, 16 Dec), pg-migration-check 45 ok over 10 migrations; 17 mock e2e, export, 17 journeys OK, 13 audits exit 0, a11y 0. |
| Row in hand | Run 141: worktree agents on C-23 escalation (+E-10/E-12 evidence), L-10 + L-07 release docs, J-NEURAXIAL guide page, P-09 eval memo, S-030a/S-030b cited tool review. Lead: K-35b done; W-12 and Y-18 verification next. |
| Next step | Merge each agent commit after review and a full gate; one commit per row. |
| Uncommitted intentions | None |
| Owner items waiting | GAS2-C23-1 (redeploy case-build to gas-dev), GAS2-C06A-1 (phone check), GAS2-ACGME-1 (Case Log guidelines), GAS2-SMTP-1, GAS2-PROD-2, GAS2-34 throwaway-account delete test, GAS_ALLOW_EVAL_TOKEN on gas-dev, written ZDR (D-67), GAS2-S007-1, D-31 after V2 (D-73), TestFlight checks, icon art (D-64). |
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
