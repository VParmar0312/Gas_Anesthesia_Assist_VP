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
| Held by | UltraCode program, Claude Opus on the Mac, session 4 (started 2026-12-21 13:23 UTC) |
| Updated | 2026-12-21 UTC (U4.5 committed ce573ce4; U4.4 pass 6 wf_34af193b-0e9; U4.6/U4.7 wf_beb5d013-516; side round wf_ea56010f-cc1) |
| Branch | claude/ultracode-s4 (from main 00c86e6) |
| Last pushed commit | this commit, on claude/ultracode-s4; main fast-forwarded to it (gate r2a at 39264852, green: 2,245 tests, e2e 21/21, web and iOS export, journeys 19 OK, budget 0 enforced failures, flow 42/42, axe 0, small targets 0, overnight OK, 0 raw dates; prefs-entry, favorites, note, editor, states, case-stage and header-title-fit audits exit 0; native check scratch/ultracode/s4/native/r2a: crisis list and MH, Library, wrap-up sheet, case page, Preferences on the Pro and the SE) |
| Last reviewed commit | 00c86e6: session 4 pick-up stranger review of 66c4833..00c86e6 (wf_2ecd6192-89e, each finding verified at HEAD b57dbd4): rows S-189, S-190, S-185 widened (75e0df2) |
| Starting checks | 2,109 tests, exit 0; e2e 21/21; web and iOS export OK; journeys 19 OK; flow 29/29; a11y axe 0, small targets 0; surface budget 0 enforced failures (/log 15/55 report-only); contrast standard and increased 0 failures; safety net 28/28; overnight-audit OK; date-text-check 0 raw dates; weekly-review bar check OK; screenshots 132, 0 errors; quick-lines 66 kept whole, 427 clamped; perf Today 567 ms median; npm audit 9 moderate; END logs scratch/ultracode/s3/end3/summary.txt; native matrix scratch/ultracode/s3/native/end3 (SE and Pro; the Pro Max cannot pass the passcode sheet, S-166) |
| Row in hand | None (U4.1, U4.3, U4.4, U4.5, U4.7, S-108 and the side rows S-175, S-177, S-181, S-183, S-195 done; U4.2 S-086 in progress with two critic items; U4.6 in its fifth pass, wf_80690fa1-0db; S-172 (s4-x1) in review, wf_51e9ef8d-295) |
| Next step | Program session 4: apply U4.6, U4.7 and s4-x1 when their passes pass, gate r3, native check (tool pages, /or/tools, Log), fast-forward main; then round 4 (U4.8, after U4.6 lands); then END. Blocked: none. D-115: session 4 runs until its units are done |
| Uncommitted intentions | Side round 2 wf_00f8dccb-c03 building in worktrees s4-y1 (S-086's two critic items on /or), s4-y2 (S-192, S-199, S-200: crisis screens at the largest text, CitationPanel rows), s4-y3 (S-204: Library tiles as rows at AX sizes); patches land after review, re-gated here |
| Owner items waiting | Session 3: GAS2-S3-1 to GAS2-S3-6 (each with a default), phone items 404 to 408. At the pause: build A and item 403; GAS2-S2-1 to GAS2-S2-14 (S2-14 needs an attending: which dose a drug page draws large, S-152); the asked-at-the-pause list. Earlier: GAS2-U16-1 (title caps at accessibility sizes, default a), GAS2-HQ-2 (urgent: textbook Drive IDs in a public repository, S-103), GAS2-HQ-1 (hold step 2), GAS2-Y05B-1, C-06a phone check of the code email, GAS2-D91-1 (low), GAS2-L17-1, GAS2-K31-1, GAS2-C23-2, GAS2-S030-1, GAS2-C06A-1, GAS2-ACGME-1, GAS2-PROD-2, GAS2-S007-1, written ZDR (D-67), C-19 policy publish, S-002 iPhone check. Attending rulings: ops/TESTFLIGHT-REVIEW.md items 388-390 (D-93) |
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
