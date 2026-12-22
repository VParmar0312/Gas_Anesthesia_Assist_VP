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
| Held by | Claude Opus 5.6 on the Mac, session 5, second sitting (owner, 21 Dec 2026: continue with the rest of session 5) |
| Updated | 2026-12-22 UTC, about 14:00 |
| Branch | claude/ultracode-s5 (main is still at a6a2cd3d: it moves forward only after the closing gate) |
| Last pushed commit | this commit; before it 95ab2a9e (s5-p) and 20d6e95e (s5-q); 2,631/2,631 tests |
| Last reviewed commit | every unit had an adversarial review. Changed by the lead after the last review and not read by a second reader: 154cdf07 (whole-word name masking), 20d6e95e (TYPED_BLOCK, ownOperation in content/acgme/board.ts) and 95ab2a9e (startFromTemplate asks): review these first |
| Starting checks | 2,631 tests; web export OK; surface budget 0 enforced failures; the rest in HANDOFF section 3 |
| Row in hand | s5-s, double taps in the OR and crisis pages (S-409 to S-418), workflow wf_663d414b-b95: built, in review. Patch scratch/ultracode/s5/patch/s5-s.patch applies on this commit with --3way. All other units of session 5 are applied |
| Next step | Apply s5-s when its review passes; time to log on a Release build (U5.5, L-04, P-04); native matrix; closing gate; records; fast-forward main. Then session 6a: order in the program section 7, plans in ops/design/APPROVED-CHANGES.md |
| Uncommitted intentions | None in the main tree. The worktree scratch/ultracode/wt/s5-s holds the unapplied work: do not delete it |
| Owner items waiting | Ranked list at the top of ops/OWNER-REVIEW.md. The eight larger changes are approved (D-118, rows S-344 to S-362). GAS2-S5-7 to S5-10 are answered (D-119). Two letters wait for the owner; S5-6 is a small one |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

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
