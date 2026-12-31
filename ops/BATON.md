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
| Held by | UltraCode craft program, Claude on the Mac, session c3 (resumed on 29 Dec 2026 on the owner's word) |
| Updated | 2026-12-31 UTC, before gate r16 |
| Branch | claude/craft-c3 (from main at b9b9ba1a) |
| Last pushed commit | the commit this file is in, on the branch; `main` is at 180d067a |
| Last reviewed commit | b9b9ba1a. 6159e7f2 (C3.R) was read by its own reviewer except its last fix (account.tsx, screenshots.js, text-match.js); the read of the whole round is still owed |
| Starting checks | `npm run check` 4,528 of 4,528 with C3.R and the papercuts, in New York time and in UTC (scratch/ultracode/c3/logs/apply-p2.log, test-utc.log). The gate of round 1 is the next step |
| Row in hand | main is at 180d067a (C3.0 to C3.5, C3.6a, C3.6b, S-896, S-897). On claude/craft-c3 since: C3.6c, S-898, S-900 (expo-router carries one patch, expo/scripts/patch-router.js, by postinstall), S-901, C3.6d and bf008e8d (a check). C3.6c to S-901 passed the simulator (r12 to r14). Once both gates r16 and the simulator run r16 (C3.6d) pass, main moves to the gated commit. Being built from there: c3-7a (S-899, a press on Crisis lost while a sheet slides) and c3-7 (T-C3.7); rulings in scratch/ultracode/c3/rulings-c3-7a.md and rulings-c3-7.md |
| Next step | (1) main to the gated commit; rows S-898, S-900, S-901, S-161, S-801, K-23a, T-C3.6. (2) c3-7a, c3-7: each two gates and a simulator run, then main. (3) T-C3.D, T-C3.P, the session end, and for the owner the ranked list with the part on sessions side by side (S-890; first collection in scratch/ultracode/c3/refresh.json; add S-895, S-899). K1 must close before Build A |
| Uncommitted intentions | none. The seven worktrees of C2 and the Release apps in scratch/ultracode/c2/release: the owner was asked on 27 Dec whether to delete them at the end of C3 and has not answered. A Release build opens the live ACGME site on /file, whatever the mock variable says: build simulator Release apps only from a worktree with `acgmeHostMode` off, and let no simulator driver tap by a loose name: on 30 Dec `Log` matched `Log and file now` and opened the filing screen (off mode, copy list only) |
| Owner items waiting | One ranked ledger row: S-865. Choices and defaults: top of ops/OWNER-REVIEW.md |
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
