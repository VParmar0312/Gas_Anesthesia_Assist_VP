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
| Held by | Nobody. Session c3 of the UltraCode craft program (Claude on the Mac) is closed; the next is K1, on the owner's word |
| Updated | 2026-12-31, 08:20 EST, at the end of session c3 |
| Branch | claude/craft-c3 (all of C3 and K1.R). Work not in it: claude/craft-k1 (K1 units 1 and 2, joined, not passed; two tests red by the join), claude/craft-k2 (K2, built early) |
| Last pushed commit | the commit this file is in, on the branch; `main` is at e7eed67e; the commits after it are papers only |
| Last reviewed commit | c05be962. Each unit of C3 was read by one or two who did not build it (ops/audits/craft-c3/decisions.md) |
| Starting checks | ops/HANDOFF.md §3. 4,925 of 4,925 unit tests and 208 of 208 browser tests at e7eed67e (gate r19) |
| Row in hand | T-K1.1 (ages and weights) and the surname rows of T-K1.2 to T-K1.5: both built on claude/craft-k1. What stops them is in ops/audits/craft-k1/numbers-open.md and names-open.md; the measuring kit is beside them in kit/ |
| Next step | K1: (1) mend the two lists, one unit at a time, and have each read by somebody who did not build it, with lines of their own; (2) S-834 and S-891 if the owner has answered (GAS2-C0B-4, S-891); (3) S-903, a long paste that freezes; (4) S-821 on a Release build; (5) simulator, gates, main; (6) the `build-a` tag (T-C3.P) and Build A by the owner. K2 goes to main after K1 (D-123) |
| Uncommitted intentions | none. The seven worktrees of C2 and the Release apps in scratch/ultracode/c2/release wait for the owner's yes or no (item 18 of ops/OWNER-LIST.md). A Release build opens the live ACGME site on /file, whatever the mock variable says: build simulator Release apps only from a worktree with `acgmeHostMode` off, and let no simulator driver tap by a loose name |
| Owner items waiting | `ops/OWNER-LIST.md`, ranked, with a reply to paste. Choices and defaults: ops/OWNER-REVIEW.md |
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
- Swipe: use components/flow/SwipeRow.tsx. Reanimated, Worklets and gesture-handler are imported in components/motion/ only (C3.1); which engine runs is GAS_MOTION_ENGINE. Check with node scripts/swipe-check.js expo/dist.
- Surface budgets count the 5 tab-bar buttons (GAS2-S006-1). Do not change the counting or raise a budget.
- S-002 needs an iPhone. S-004 and S-005 remain open for device checks and owner choices.
- No live tests from cloud. Use only synthetic data. No production access or build upload.
