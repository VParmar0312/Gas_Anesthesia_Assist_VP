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
| Held by | Claude Opus 5.6 on the Mac: UltraCode session 4 END, then session 5 (D-117, sitting of 21 Dec 2026 18:31 to about 21:31 PST) |
| Updated | 2026-12-22 UTC, about 04:28 (session 5 under way) |
| Branch | claude/ultracode-s5 (from main 2218cf82, the session 4 END) |
| Last pushed commit | this commit (S-326, S-327, S-328: the log sheet after Log it, the typed lines on it, the footer above the keyboard): npm run check 2,428/2,428, seen on the iPhone 17 Pro simulator |
| Last reviewed commit | 96f2cc4d by the closing stranger review (S-225 to S-230) and completeness critic; every later unit had its own adversarial review |
| Starting checks | 2,397 tests; e2e 21/21; web and iOS export OK; journeys 19 OK; flow 43/43; a11y axe 0, small targets 0; surface budget 0 enforced failures; overnight OK; date-text 0 raw dates; details in HANDOFF section 3 |
| Row in hand | Session 5 fix units in worktrees scratch/ultracode/wt: s4-t1 (S-207), s5-a (U5.1, U5.2, S-271), s5-c (S-252 to S-254), s5-d (S-258), s5-e to s5-h (the bug bash rows S-259 to S-320; reports and causes in scratch/ultracode/s5/bash/round1.json, each row names its unit) |
| Next step | Apply each patch whose review passed from scratch/ultracode/s5/patch (t1: s4/patch) with git apply --3way --index, npm run check, simulator look, commit; then U5.5 cold start on the Release build when the Mac is quiet, a second bug-bash round, the session 5 gate, main fast-forward |
| Uncommitted intentions | None in the main tree; the unapplied patches above are the only work outside git |
| Owner items waiting | Ranked list at the top of ops/OWNER-REVIEW.md, with six larger changes to approve: GAS2-S4-6 to GAS2-S4-9, GAS2-S5-1, GAS2-S5-2; GAS2-S5-3 is on by default |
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
