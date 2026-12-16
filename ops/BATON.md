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
| Held by | Claude, run 145 (16 Dec 2026, owner away, unattended loop) |
| Updated | 2026-12-16 UTC, run 145 |
| Branch | claude/kind-davinci-8p5ff2 → main (fast-forward only) |
| Last pushed commit | the S-004 item-chips commit after 52aaec0 (Y-05a unit 1) |
| Last reviewed commit | 3eb1898 (read at run 143's pickup). Run 143's own commits (9a632e6 onward) and all of run 144's still want a fresh read |
| Starting checks | 1,674 tests, exit 0 (tsc clean, eslint 0 warnings, content structure valid); export OK; 17 of 17 mock e2e; 17 journeys OK, 0 STOP; node scripts/item-tools-check.js expo/dist 21/21; line audit checklist items over 3 lines 1,841; studio rules v2 in sync |
| Row in hand | S-004 (in progress: item chips done this run; control budget, held-out accuracy and phone check remain). Y-05a waits on GAS2-Y05A-1 |
| Next step | Third commit reached: review 52aaec0 and this commit as a stranger (diff, screens, a11y, contrast), then HANDOFF and RUNLOG; then the next row that needs no owner, phone, build or clinician |
| Uncommitted intentions | None |
| Owner items waiting | GAS2-L11-1 (new: App Review 5.2.2 and ACGME), GAS2-L17-1 (new: 2.0 listing draft), GAS2-VD52-4 (calcium chloride arrest dose), GAS2-SMTP-1 (sender not saved on gas-dev, checked run 144; guide Step 0 rewritten), GAS2-C23-3 (new: redeploy case-build for the E-03f de-identifier fix), GAS2-VD52-3 (pre-arrest epinephrine in the high-spinal step), GAS2-K31-1 (four help-page hosts), GAS2-C23-2 (escalation cost), GAS2-S030-1 (four tool-row choices), GAS2-C06A-1, GAS2-ACGME-1, GAS2-SMTP-1, GAS2-PROD-2, GAS2-34 delete test, GAS_ALLOW_EVAL_TOKEN on gas-dev, written ZDR (D-67), C-19 policy publish, L-07b with a TestFlight build, S-002 iPhone check |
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
