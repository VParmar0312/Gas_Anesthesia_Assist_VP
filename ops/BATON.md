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
| Held by | Nobody: Claude Opus 5.6 on the Mac stopped at the end of the owner's three hours (D-117), session 5 not finished |
| Updated | 2026-12-22 UTC, about 07:00 |
| Branch | claude/ultracode-s5 (main fast-forwarded to it after the green gate) |
| Last pushed commit | this commit; the last code commit is d352c25f (typed and pasted cases): then 369b62dc (S-339): 2,488/2,488, gate 13/13 |
| Last reviewed commit | every session 5 unit had an adversarial review; d352c25f's last change (removeMoreNames runs after the old rules) was checked by the lead with the reviewer's 10,000-line comparison, not by a second reader: review it first |
| Starting checks | 2,488 tests; e2e 21/21; web and iOS export OK; the rest in HANDOFF section 3 |
| Row in hand | Session 5 rest. Three patches built, NOT applied. **s5-g** (scratch/ultracode/s5/patch/s5-g.patch; S-263, S-268, S-270, S-299 to S-312): open finding, the new CSV splitRows can move part of a patient name from a dropped column into the procedure (fall back to the old quote toggling within that line; skip a row that cannot be read); conflicts with d352c25f and 779a9be4 in caseImport.ts, logQuestions.ts, CaseList.tsx, LogLists.tsx, logListsModel.ts. **s5-h** (S-272 to S-280, S-313 to S-320): critic asked for tight answer and Only this pairs, the airway exam options as a column from AX1, an ellipsis on a cut deleted line; then an adversarial review and an iPhone look at S-313, S-314, S-315. **s4-t1** (scratch/ultracode/s4/patch; S-207): tall answers hidden behind the marker at the largest text, last source line unreachable; then a second review |
| Next step | S-338 first (a name typed after the age is not removed, D-07; held-out set before the rule, with the three forms named in S-346) together with S-341; then s5-g, s5-h, s4-t1, one after another; S-342; S-363 and S-365; then U5.5 on a quiet Mac, a second bug-bash round, the native matrix and the session 5 gate. Session 6a follows: order in the program section 7, plans in ops/design/APPROVED-CHANGES.md |
| Uncommitted intentions | None in the main tree. The worktrees scratch/ultracode/wt/s5-g, s5-h and s4-t1 hold the unapplied work: do not delete them; copies as patches in scratch/ultracode/s5/patch/wip |
| Owner items waiting | Ranked list at the top of ops/OWNER-REVIEW.md. The eight larger changes are approved (D-118, rows S-344 to S-362). New: GAS2-S5-7 to S5-10 and two letters the owner sends; S5-6 is a small one |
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
