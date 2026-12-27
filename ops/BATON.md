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
| Held by | Claude on the Mac (UltraCode craft program), craft session C2, last fix before `main` |
| Updated | 2026-12-27 UTC, two fixes under way after the end checks of rounds 4 and 5 |
| Branch | claude/craft-c2 |
| Last pushed commit | the commit this file is in, on the branch only; `main` is still at a36de369 |
| Last reviewed commit | a36de369. 49d747dc passed its own critic, an adversarial reviewer and the lead's read; the round's whole-diff read is still to come |
| Starting checks | Last GREEN gate: 13 of 13 at b5299271 (4,470 of 4,470 tests, 208 of 208 browser tests); later commits so far are documents only. **Do not merge b5299271 on that gate:** the fault in the next row was found after it, on simulators. S-574's stopwatch test fails when the Mac is loaded: run it again on a quiet Mac. After any `npm ci`, run `pod install` before a native build. CI is red on main (S-826) |
| Row in hand | S-878 (the bar keeps old glass after a change of light and dark, Crisis about 1.5:1; only on this branch): three ways in so far, all in `expo/components/ui/useBarEdge.ts`; two fixes each left another way in, so a page's top edge now never turns hard again after a change (being built; the rule is at the end of scratch/ultracode/c2/release/stale/BRIEF.md). S-879 (severity 4, also on `main`: the open checklist editor can move and Save overwrites another line) and S-880 (three smaller states of the same cause) are being fixed in worktree scratch/ultracode/wt/c2-8. The baton of 5892b29d gave another cause for S-878 (a filled button under the bar as the phone turned dark); that was wrong |
| Next step | Patches will be scratch/ultracode/c2/release/stale/stale3.patch (not stale.patch, which failed its review) and scratch/ultracode/c2/replay/replay.patch, each with its reviews. Then: apply both, `npm run check`, one new full gate, a Release bundle on three simulators, close or note S-878 to S-880, T-C2.5, Y-11 and S-838, then HANDOFF, RUNLOG, fast-forward `main`. If this rule fails too, `NATIVE_BAR_ITEMS` false in expo/content/barItems.ts brings the solid bars back; S-879 goes to `main` either way. After C2: K1, which must close before Build A |
| Uncommitted intentions | On the Mac only: worktrees scratch/ultracode/wt/c2-8 (in use), c2-5b, c2-6 (finished), c2-7 and c2-5p (throwaway, ACGME switched off, never to be merged); Release apps and scripts in scratch/ultracode/c2/release. A Release build opens the live ACGME site on /file, whatever the mock variable says: bundle simulator builds with release/tree.sh and bundle.sh |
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
