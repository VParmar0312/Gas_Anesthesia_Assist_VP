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
| Held by | UltraCode program, Claude Opus on the Mac, session 2 (on the owner's "keep going until the plan is done") |
| Updated | 2026-12-18 22:18 UTC (session 2, third sitting: one hour on the owner's word) |
| Branch | claude/ultracode-s1 → main (fast-forward at each round boundary, D-33) |
| Last pushed commit | S-136 (bf16c7e) after NATIVE_SHEET on (4b910c9) |
| Last reviewed commit | f06da50 (session 2 stranger review of b881235..f06da50; f06da50..HEAD is U2.2b, S-117 and records, each reviewed as a unit) |
| Starting checks | 1,851 tests, exit 0; e2e 17/17; web and iOS export OK; 17 journeys OK; flow 27/27; a11y axe 0; surface budget 0 enforced failures; contrast 0 failures standard and increased; safety net 20/20; header-crisis-check OK; dynamic-type-check 9/9; overnight-audit OK; eval:deid and eval:board unchanged; npm audit 9 moderate; END logs in scratch/ultracode/s2/end |
| Row in hand | Building in scratch/ultracode/wt: u2-3b (S-077), s139 (S-139, S-124), s116 (S-116, in review), s128 (S-128, in review), s135 (S-135 part, S-125), s134 (S-134 part) |
| Next step | Program session 2, resume: apply each unit above that passes review (patches in scratch/ultracode/s2/patch/<key>.patch), gate, native check, main; then rebuild U2.8 (S-080) after U2.3b; then the checkpoint package (program §7) and the pause (build A). Pushed: U2.1, U2.4, U2.5, U1.6c, U2.6b, U2.7b, S-114, S-117, S-129, U2.2b with NATIVE_SHEET on, S-136. Blocked: U2.8 (S-080) |
| Uncommitted intentions | None in the tree. Patches in scratch/ultracode/s2/patch: u2-3.final.patch and u2-3b.patch (S-077), s139, s116, s128, s135, s134 (as each builder finishes), u2-8.patch (blocked) |
| Owner items waiting | GAS2-U16-1 (title caps at accessibility sizes, default a), GAS2-HQ-2 (urgent: textbook Drive IDs in a public repository, S-103), GAS2-HQ-1 (hold step 2), GAS2-Y05B-1, C-06a phone check of the code email, GAS2-D91-1 (low), GAS2-L17-1, GAS2-K31-1, GAS2-C23-2, GAS2-S030-1, GAS2-C06A-1, GAS2-ACGME-1, GAS2-PROD-2, GAS2-S007-1, written ZDR (D-67), C-19 policy publish, S-002 iPhone check. Attending rulings: ops/TESTFLIGHT-REVIEW.md items 388-390 (D-93) |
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
