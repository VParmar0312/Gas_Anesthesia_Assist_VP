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
| Held by | UltraCode program, Claude Opus 5.6 on the Mac, same sitting (D-122): the ends of sessions 6 and 7, then session 8 proofs |
| Updated | 2026-12-23 23:35 UTC, same sitting (D-122) |
| Branch | claude/ultracode-s6, cut from main at 750681c9 |
| Last pushed commit | this commit (docs only). App code: 94379551, 3,375 of 3,375 tests, e2e 90 of 90, gate 13 of 13 (scratch/ultracode/s6/gate/reads-356). `main` = 94379551 |
| Last reviewed commit | 750681c9 (app changes of 041809f3 and 750681c9 read by the session 6 lead, nothing to fix) |
| Starting checks | 3,375 tests; e2e 90; web export OK; surface budget 0 enforced failures; the rest in HANDOFF section 3 |
| Row in hand | S-529 with S-522 and S-524 (scratch/ultracode/wt/s7-529, being mended after review); U7.3 attending preferences and S-516 with S-517, S-518, S-537 (scratch/ultracode/nx.noindex/wt/s7-u73 and s7-516, being mended); S-546, S-535 to S-541, and S-542 with S-544, S-545, S-547, S-530 (same folder: s7-546, s7-534, s7-542, in review). Nothing of these is on this branch yet |
| Next step | Land each unit as its own commit after its mend is read by someone else and the full checks pass (S-546 also needs `npm run --silent eval:accuracy > ../ops/evals/accuracy.md`). Then the small rows in scratch/ultracode/s6/args/S-552.md, U8.1 proof 2, the final gate and the records |
| Uncommitted intentions | None. Seen on the iPhone SE simulator today: the new Progress screen, its year picture, Clear and Undo of the ACGME totals, the largest text; Gas killed mid-write in the S-356 launch step. Native looks still to do: S-353, S-360, S-514, S-515, "Not my case" in the batch, filing on ACGME's page and the held older case (phone items 429 to 439) |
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
