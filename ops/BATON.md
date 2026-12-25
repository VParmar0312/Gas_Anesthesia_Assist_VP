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
| Held by | UltraCode craft program (`ops/prompts/CRAFT-PROGRAM.md`, D-123), Claude on the Mac, session c0b (spikes), in progress |
| Updated | 2026-12-25 UTC (the owner's 24 Dec, evening) |
| Branch | claude/craft-c0b, cut from main at 88ffa40e |
| Last pushed commit | this commit: T-S1, T-S3, T-S4, T-S8, T-S12 done (`ops/spikes/c0b/S1.md`, `S3.md`, `S4.md`, `S8.md`, `S12.md`), finding rows S-834 to S-839. Before it: efabcf39 (T-S2, T-S11), 4c074cb2 (T-S7), d57b3efc (T-S13), ea7efe7a (T-C0b.0, T-S5, T-S6, T-S10), 43263c6d (T-C0b.hex), 7c557530 (S-827) |
| Last reviewed commit | 88ffa40e: a stranger reader read 2de3187d and 88ffa40e at the start of c0b (8 findings; fixed in this commit as S-827, one left as row S-828) |
| Starting checks | Gate `bash scripts/gate.sh . <out dir>`: GREEN 13 of 13 at 88ffa40e (4,163 tests, e2e 208, journeys 19 OK); `python3 -B scripts/test_testflight.py` 27 OK; `finish_line.py` 409 open 2.0 rows; the rest in HANDOFF section 3. CI is red on main (S-826) |
| Row in hand | T-S9 (passed on iOS 26.2; one iOS 27.2 run in progress, then the record), T-C0b.base (one retake and the close), then the session end |
| Next step | Craft session c0b, twelve of thirteen spike rows closed. Verdicts: S1 go with conditions (engine switch as planned; the phone decides), S2 go with conditions, S3 sheets go with conditions and keyboard-controller no-go for Build A (C3.6 keeps `useKeyboardReveal`), S4 zoom no-go (system push stays) and S4b go with conditions, S5 glass in light only, S6 go, S7 go with conditions, S8 go with conditions (share-in off until a Release build lands from a killed app), S10 go, S11 go with conditions, S12 go (Swift needed), S13 no-go (lists keep paging, S-831). Each record is `ops/spikes/c0b/<id>.md`: the lead's reading, the result, the checker's notes. Left: T-S9's iOS 27.2 run and record; one baseline retake and T-C0b.base; owner items GAS2-C0B-1 (lists) and GAS2-C0B-2 (which baseline the 1.2 MB limit means) into `ops/OWNER-REVIEW.md`; the session end. Local only: the candidate apps under `scratch/ultracode/c0b/b/`, worktrees `wt/c0b-B` and `wt/c0b-B2`, Metro on 8082. No iOS 18 simulator runtime is installed: every iOS 18 step stays open. The owner still makes Build 0 from `main` (his phone only: S-821) |
| Uncommitted intentions | None in the repository. Three throwaway worktrees under `scratch/ultracode/wt/` (c0b-A, c0b-B, c0b-B2; removed at the session end). `expo/ios` was regenerated at HEAD (git-ignored). The stash stays (D-101) |
| Owner items waiting | Ranked list at the top of ops/OWNER-REVIEW.md: Build 0, GAS2-C0A-1 (the Expo sign-in on the Mac), Maestro |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row; `ops/prompts/CRAFT-PROGRAM.md` (its checksum is in D-123) |

## Hand-over note

- Craft C0a (24 Dec 2026): **builds and their runtime strings.** No build holds `expo-updates` yet. Build 0 (the owner
  makes it from `main` after C0a) will be runtime `2.0.0-n0`; nothing is ever published for it. C1.0 raises the string
  for Build A. The rule: `expo/tests/runtime-version.test.ts` (append an entry, never edit one).
- Craft C0a: an update is prepared only with `python3 scripts/testflight.py update` on `main`; no session runs an
  `eas update` command (rules block item 25). The gate is `scripts/gate.sh <checkout> <out dir> [engine]`; one gate
  per out dir. `scripts/offline-crisis-check.js expo/dist` taps at a person's pace: Gas ignores a second tap that
  follows a first within a moment.
- Craft C0a: updates are on only when `EAS_BUILD_PROFILE` is `testflight` or `development` (an EAS build). A build or
  export made on the Mac has them off, the development variant included.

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
