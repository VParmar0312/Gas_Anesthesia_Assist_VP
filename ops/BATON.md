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
| Last pushed commit | this commit: T-S9 and T-C0b.base done, owner list for C0b, lessons. Before it: 9733d112 (T-S1, T-S3, T-S4, T-S8, T-S12), efabcf39 (T-S2, T-S11), 4c074cb2 (T-S7), d57b3efc (T-S13), ea7efe7a (T-C0b.0, T-S5, T-S6, T-S10), 43263c6d (T-C0b.hex), 7c557530 (S-827) |
| Last reviewed commit | 88ffa40e: a stranger reader read 2de3187d and 88ffa40e at the start of c0b (8 findings; fixed in this commit as S-827, one left as row S-828) |
| Starting checks | Gate `bash scripts/gate.sh . <out dir>`: GREEN 13 of 13 at 88ffa40e (4,163 tests, e2e 208, journeys 19 OK); `python3 -B scripts/test_testflight.py` 27 OK; `finish_line.py` 409 open 2.0 rows; the rest in HANDOFF section 3. CI is red on main (S-826) |
| Row in hand | None: every C0b row (T-C0b.0, T-C0b.hex, T-C0b.base, T-S1 to T-S13) is done. The session end is in progress (end review, handoff, merge to main) |
| Next step | Craft session c0b: all thirteen spikes have a verdict in their rows and a record `ops/spikes/c0b/<id>.md` (the lead's reading, the result, the checker's notes). Go: S6, S10, S12 (Swift needed). Go with conditions: S1, S2, S3 sheets, S4b, S5 (glass in light only), S7, S8, S9, S11. No-go: S13 (lists keep paging, S-831), S4 zoom (system push stays), the keyboard library inside sheets (C3.6 keeps `useKeyboardReveal`). **Native baseline at HEAD: `scratch/ultracode/c0b/native/baseline/` (312 pictures, on this Mac only) with its index `ops/spikes/c0b/BASELINE-INDEX.md`; retake recipe `ops/spikes/c0b/native-matrix-c0b.sh` and `BASELINE-TAPS.md`; every later native matrix is compared against it.** Owner choices: GAS2-C0B-1 (lists) and GAS2-C0B-2 (the 1.2 MB baseline) in `ops/OWNER-REVIEW.md`. The three simulators hold the HEAD development client again. No iOS 18 simulator runtime is installed: every iOS 18 step of every spike is open. The owner still makes Build 0 from `main` (his phone only: S-821). Next session: C1 (program section 13 prompt), after the owner's answers or on their defaults |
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
