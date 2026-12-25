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
| Held by | Nobody: craft session C0b (spikes) ended on 25 Dec 2026 and is merged to `main`. The next holder runs craft session C1 (`ops/prompts/CRAFT-PROGRAM.md` section 13 prompt) |
| Updated | 2026-12-25 UTC, C0b session end |
| Branch | main (fast-forwarded from claude/craft-c0b at the session end) |
| Last pushed commit | this commit: the C0b session end (end-review fixes, rows S-840 to S-846, owner questions GAS2-C0B-3 to 6, spike code and protocols kept under `ops/spikes/c0b/`, one new test in `scripts/test_testflight.py`). Before it: fc15ef4c (T-S9, T-C0b.base), 9733d112 (T-S1, T-S3, T-S4, T-S8, T-S12), efabcf39 (T-S2, T-S11), 4c074cb2 (T-S7), d57b3efc (T-S13), ea7efe7a (T-C0b.0, T-S5, T-S6, T-S10), 43263c6d (T-C0b.hex), 7c557530 (S-827) |
| Last reviewed commit | fc15ef4c plus the session-end edits before they were committed: three stranger readers at the C0b end (commits, records against the ledger, completeness), each finding checked by a second reader: 43 findings, 1 refuted, the rest fixed in this commit or made rows S-840 to S-846. The session-end commit itself has not been read by a second reader |
| Starting checks | Gate `bash scripts/gate.sh . <out dir>`: GREEN 13 of 13 at 9733d112 plus documentation edits (4,163 tests, e2e 208, journeys 19 OK); `python3 -B scripts/test_testflight.py` 28 OK; `finish_line.py` 411 open 2.0 rows; the rest in HANDOFF section 3. CI is red on main (S-826) |
| Row in hand | None. C0b closed T-C0b.0, T-C0b.hex, T-C0b.base and T-S1 to T-S13 |
| Next step | Craft session C1. Before its builders start, read: `ops/OWNER-REVIEW.md` top section (GAS2-C0B-1 to GAS2-C0B-6, each with a default), S-843 (Build A's install list), S-831 (lists), S-844 (launch readout). Spike verdicts: go S10, S12; go with conditions S1, S2, S3 sheets, S4b, S5, S6, S7, S8, S9, S11; no-go S13 (`VirtualList`), S4 (card zoom), the keyboard library in sheets. Records `ops/spikes/c0b/<id>.md`; protocols `ops/spikes/c0b/protocols/`; code kept from the deleted worktrees `ops/spikes/c0b/code/` (reference only). **Native baseline at HEAD: `scratch/ultracode/c0b/native/baseline/` (312 pictures, on this Mac only), index `ops/spikes/c0b/BASELINE-INDEX.md`, recipe `ops/spikes/c0b/native-matrix-c0b.sh` and `BASELINE-TAPS.md`.** No iOS 18 simulator runtime is installed: every iOS 18 step is open (S-840). The owner still makes Build 0 from `main` (his phone only: S-821) |
| Uncommitted intentions | None. The three C0b worktrees and the candidate apps are deleted; the simulators hold the HEAD development client; `expo/ios` was regenerated at HEAD (git-ignored). The stash stays (D-101) |
| Owner items waiting | Top of ops/OWNER-REVIEW.md: the C0b list (GAS2-C0B-1 lists, GAS2-C0B-2 the 1.2 MB baseline, GAS2-C0B-3 to 6, the iOS 18 runtime, phone checks), then the C0a list (Build 0, GAS2-C0A-1, Maestro) |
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
