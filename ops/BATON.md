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
| Updated | 2026-12-24 00:45 UTC, same sitting (D-122) |
| Branch | claude/ultracode-s6, cut from main at 750681c9 |
| Last pushed commit | this commit (docs only). App code: 4e05118b, 3,490 of 3,490 tests, tsc, lint and content 0. `main` = 94379551; the gate was last green (13 of 13) on 607a97bf (scratch/ultracode/s6/gate/s7-landed) |
| Last reviewed commit | 750681c9 (app changes of 041809f3 and 750681c9 read by the session 6 lead, nothing to fix) |
| Starting checks | 3,490 tests; the rest in HANDOFF section 3 |
| Row in hand | Being built or reviewed in worktrees under scratch/ultracode/nx.noindex/wt: s7-560 (S-560, S-523, S-561), s7-565 (S-565 to S-569), s7-572 (S-572, S-573), s7-552 (S-552, S-553, S-555 to S-559, S-580), s7-581 (S-581, S-167). Independent reads of 8a9899b7, 607a97bf and 4e05118b, and the U8.1 proofs over backups and storage stops, are running. Nothing of these is on this branch yet |
| Next step | Land each unit as its own commit after its mend is read by someone else and the full checks pass (S-572 also needs `npm run gen:case-build` and `npm run eval:deid`). Then S-578, S-582, S-583 (each waits for the unit that has its file), the simulator half of U8.1, the final gate, `main`, and the records |
| Uncommitted intentions | None. Seen on the iPhone SE simulator today, mock host only: Next on the number pad, ACGME's spelling after a finger tick, Submit all stopping at a replaced word, an imported list marked as on ACGME, a plan pasted into a sent case, an attending's preference removed and brought back. Native looks still to do: S-353 on the older log, S-514, S-515, "Not my case" in the batch, the held older case |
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
