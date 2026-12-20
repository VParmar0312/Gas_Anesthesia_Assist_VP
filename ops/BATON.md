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
| Held by | UltraCode program, Claude Opus on the Mac, session 3 (third sitting, from 20 Dec 2026 22:07 UTC) |
| Updated | 2026-12-20 UTC (session 3, third sitting) |
| Branch | claude/ultracode-s3 → main (fast-forwarded with this commit, D-33) |
| Last pushed commit | the session 3 end records (this commit), on main |
| Last reviewed commit | 1b6852a: the session 3 stranger review (workflow wf_70b6e4ba-d08, two lenses and a verifier) read the code commits 9f1cc91, 968f7ab, db99397, 1b6852a; findings: S-161 confirmed, S-162 item 4, S-165. f54d797 (overnight-audit step) checked by the lead by its run (exit 0). The next stranger review starts at 1b6852a |
| Starting checks | 1,939 tests, exit 0; e2e 17/17; web and iOS export OK; journeys 17 OK; flow 27/27; a11y axe 0, small targets 0; surface budget 0 enforced failures; contrast standard and increased 0 failures; safety net 28/28; overnight-audit 5 OK (after f54d797); screenshots 132, 0 errors; quick-lines 66 kept whole, 427 clamped; perf Plan 570 ms median; npm audit 9 moderate; END logs scratch/ultracode/s3/end/summary.txt; native matrix scratch/ultracode/s3/native/end (compare.md: SE and Pro no regression, Pro Max not captured, S-166) |
| Row in hand | U3.2 (S-082) applied in this commit, gate and simulator check next; then U3.3 fix pass and U3.4 |
| Next step | Program session 3, continue: (1) apply U3.2 from scratch/ultracode/s3/patch/u3-2-final.patch with the one overnight-audit fix in ops/audits/ultracode-s3-held.md, gate (gate-s3.sh now runs overnight-audit), simulator check of the paste control and the day row; (2) U3.3 third fix pass from the held list (ActionList remount and four critic items), fresh critic and reviewer, then apply u3-3.patch and u3-3-sheetbar.patch; (3) round 2: U3.4 S-058 (with the demo names on the mock form; closes S-081; folds S-164) and U3.5 S-007, specs in scratch/ultracode/s3/args/round2-units.json; then U3.6 to U3.8. Pushed and on main: S-145, S-158, S-159, S-160, U3.1 (S-081 in progress), the overnight-audit step. Blocked: none |
| Uncommitted intentions | None in git. On this Mac only: scratch/ultracode/s3/patch/u3-2-final.patch, u3-3.patch, u3-3-sheetbar.patch; scratch/ultracode/s3/args/{u3-3-fix2.json, round2-units.json}; the fix lists are copied into ops/audits/ultracode-s3-held.md |
| Owner items waiting | Session 3: GAS2-S3-1 (Start a case within 9 controls, default a), GAS2-S3-2 (no filing of a case dated after today, default a), GAS2-S3-3 (glass tab bar at the largest text, default accept), phone item 404. At the pause: build A and item 403; GAS2-S2-1 to GAS2-S2-14 (S2-14 needs an attending: which dose a drug page draws large, S-152); the asked-at-the-pause list. Earlier: GAS2-U16-1 (title caps at accessibility sizes, default a), GAS2-HQ-2 (urgent: textbook Drive IDs in a public repository, S-103), GAS2-HQ-1 (hold step 2), GAS2-Y05B-1, C-06a phone check of the code email, GAS2-D91-1 (low), GAS2-L17-1, GAS2-K31-1, GAS2-C23-2, GAS2-S030-1, GAS2-C06A-1, GAS2-ACGME-1, GAS2-PROD-2, GAS2-S007-1, written ZDR (D-67), C-19 policy publish, S-002 iPhone check. Attending rulings: ops/TESTFLIGHT-REVIEW.md items 388-390 (D-93) |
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
