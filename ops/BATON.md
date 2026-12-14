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
| Last reviewed commit | bb43478 (run 139 review of 7250bac, 53e4f7c, 3489a0c, bb43478; fix S-061) |
| Starting checks | 1,229 tests, 17 mock e2e, export, 17 journeys OK, zero STOP, scripts/swipe-check.js 11/11, case-stage-audit, flow-audit, prefs-entry-check 6/6, favorites-check 6/6, add-to-case-check 9/9 PASS (run 139). |
| Row in hand | Run 139: S-061, S-055, S-056 done; S-054 unit 1 committed (in progress). S-007 in progress. |
| Next step | Review is due now (commits e3bc887 S-055 and this S-054 unit, plus the next): stranger read, a11y and contrast on a tool page with a case open and the case page with Library items. Then S-054 rest (Labs, ABG, Anticoagulation pages; partial checklist copy; dose into notes) or S-059, K-34/K-35. |
| Uncommitted intentions | None |
| Owner items waiting | GAS2-34 sign-in template step (no build), GAS2-AI-1, GAS2-DICT-1, GAS2-FILE-1, GAS2-S007-1, GAS2-CL-1, GAS2-ICON-3, TestFlight checks 287–298, icon art (D-64), D-31 resident fill. Defaults in OWNER-REVIEW. |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

- Run 135 (Claude) reviewed Codex's 74ae0d7 (docs only). S-006 rebuilt Today on `features/today/todayView.ts`.
  Repeat last stays on Today below search; templates moved to Log with press-and-hold. Keep the B-20d gate on
  "No case yet". CaseCard is now named by its visible text (S-043).
- Preferences: Screen shows a gear (label "Preferences") when back is false; it passes from=pathname, and about.tsx Back returns there (content/routes.ts prefsBackTarget). Check with node scripts/prefs-entry-check.js expo/dist.
- Add to case: features/case/AddToCase.tsx on library, drug and tool pages; content/caseWorkspace.ts addLibraryRef (one source per page). Check with node scripts/add-to-case-check.js expo/dist.
- Favorites: features/today/todayView.ts todayFavorites (max 6) draws Today's strip; tool pages toggle favorites. Check with node scripts/favorites-check.js expo/dist.
- Swipe: use components/flow/SwipeRow.tsx (PanResponder). Never import ReanimatedSwipeable or react-native-reanimated: B-06i stubs them and the screen goes blank. Check with node scripts/swipe-check.js expo/dist.
- Surface budgets count the 5 tab-bar buttons (GAS2-S006-1). Do not change the counting or raise a budget.
- S-002 needs an iPhone. S-004 and S-005 remain open for device checks and owner choices.
- No live tests from cloud. Use only synthetic data. No production access or build upload.
