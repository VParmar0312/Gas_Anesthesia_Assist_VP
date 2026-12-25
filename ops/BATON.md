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
| Held by | UltraCode craft program, Claude on the Mac, session c1 (started 25 Dec 2026 18:07 UTC on the owner's word: Start and complete session C1) |
| Updated | 2026-12-25 UTC, C1.0 committed |
| Branch | claude/craft-c1 (from main ad6bcd67) |
| Last pushed commit | this commit: C1.0 (native set A, runtime 2.0.0-n1, gas-system). Before it: 31ea7544 (C1.R), ad6bcd67 (C0b end) |
| Last reviewed commit | fc15ef4c plus the session-end edits before they were committed: three stranger readers at the C0b end (commits, records against the ledger, completeness), each finding checked by a second reader: 43 findings, 1 refuted, the rest fixed in this commit or made rows S-840 to S-846. The session-end commit itself has not been read by a second reader |
| Starting checks | Gate `bash scripts/gate.sh . <out dir>`: GREEN 13 of 13 on C1.R plus C1.0 (scratch/ultracode/c1/gate/r2: tests 4,165, e2e 208, journeys 19 OK); e2e can fail once under load (filing-stuck, a navigation race) and passes alone; `python3 -B scripts/test_testflight.py` 28 OK. CI is red on main (S-826) |
| Row in hand | T-C1.0: committed; left: the native matrix on the new binary and the whole-diff read before main moves |
| Next step | Craft session c1, resume at round 3 (C1.1). Pushed: rounds 1 and 2 (gated together, green; main not yet moved: the whole-diff read and the native matrix come first). Then R4 C1.2 then C1.3, R5 C1.4. Scout briefs: scratch/ultracode/c1/scout/<unit>.json. The simulators hold the C1.0 development client (runtime 2.0.0-n1); expo/ios is regenerated (git-ignored). K1 has not run: its rows, S-821 among them, are still todo |
| Uncommitted intentions | None |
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
