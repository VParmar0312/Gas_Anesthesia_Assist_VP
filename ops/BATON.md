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
| Held by | UltraCode program, Claude Opus 5.6 on the Mac, same sitting (D-122): the unbuilt rows of sessions 6 and 7 |
| Updated | 2026-12-23 UTC, end of the sitting (D-122) |
| Branch | claude/ultracode-s6, cut from main at 750681c9 |
| Last pushed commit | this commit (docs only). App code: 6bac6ddd, 3,245 of 3,245 tests, e2e 70 of 70, gate 13 of 13; `main` = 6bac6ddd |
| Last reviewed commit | 750681c9 (app changes of 041809f3 and 750681c9 read by the session 6 lead, nothing to fix) |
| Starting checks | 3,245 tests; web export OK; surface budget 0 enforced failures; the rest in HANDOFF section 3 |
| Row in hand | S-353, S-354 with S-355, S-360 and S-514, each in its own git worktree under scratch/ultracode/wt (s6-353, s6-354, s7-360, s8-514), cut from 52e878b9. Nothing of them is on this branch yet |
| Next step | Land each after an independent read and the full checks, then gate and move `main`. Then S-095 (with K-36a), S-096 with S-471, S-356 (briefs in scratch/ultracode/s6/args, specs in ops/design/APPROVED-CHANGES.md), then U7.3, U8.1 proof 2 and U8.2 |
| Uncommitted intentions | None. Native looks still to do: "Not my case" in the batch, filing on ACGME's page and the held older case (phone items 429 to 435) |
| Owner items waiting | Ranked list at the top of ops/OWNER-REVIEW.md. The eight larger changes are approved (D-118, rows S-344 to S-362). GAS2-S5-7 to S5-10 are answered (D-119). Two letters wait for the owner; S5-13 to S5-16 are answered (D-121; S-460 is built in 6b); S5-6 is a small one |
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
