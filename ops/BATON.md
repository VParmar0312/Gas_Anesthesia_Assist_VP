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
| Held by | UltraCode program, Claude Opus on the Mac, session 3 (second sitting, from 20 Dec 2026 02:44 UTC) |
| Updated | 2026-12-20 UTC (session 3 resumed) |
| Branch | claude/ultracode-s3 (from main at cc281d3) → main (fast-forward at each round boundary, D-33) |
| Last pushed commit | the round 1 simulator records (this commit); main fast-forwarded to it (D-33) |
| Last reviewed commit | 787a049: the session-end stranger reviews read every code commit in f06da50..787a049 (7ff7ecd, 2f0d98c, eda4e3d, 742d294, 1e4a446 and the third sitting's f73371f, 4b910c9, bf16c7e, 47f11fc, e54ada8, 0ba6e96, d92d201, 67d81bb; 787a049, a test only, checked both ways by the lead and not by a reviewer); findings are rows S-156 to S-160. The next stranger review starts at 787a049 |
| Starting checks | 1,913 tests, exit 0; e2e 17/17; web and iOS export OK; journeys 17 OK; flow 27/27; a11y axe 0; surface budget 0 enforced failures; contrast standard and increased 0 failures; safety net 28/28; render-check 12/12; every browser script in HANDOFF §3 exit 0; quick-lines 66 kept whole, 427 clamped; perf (quiet) Today 566 ms; END logs scratch/ultracode/s2/end4; native matrix at the pause scratch/ultracode/s2/native/after-pause (compare.md) |
| Row in hand | U3.2 (S-082) fix pass running (workflow wf_6f743f8b-52b); U3.3 (S-005, S-102) not applied, held for the next sitting with its fix lists (scratch/ultracode/s3/args/u3-3-fix2.json); session-end stranger review running |
| Next step | Program session 3, resume: (1) U3.3: rebuild from scratch/ultracode/s3/patch/u3-3.patch (first build) with the six fixes saved in scratch/ultracode/s3/args/u3-3-fix.json (two from the reviewer, four from the critic), or start from the partial rebuild u3-3-rebuild-partial.patch, then a fresh critic and reviewer (scripts scratch/ultracode/logs/gas-review-s3.js and gas-round-s3.js); (2) U3.2 S-082 from its spec (scratch/ultracode/s3/args/round1-units.json, revised in the workflow run wf_e95c906b-24c); (3) round 2 U3.4 S-058 (put the demo scene's site and attending on the mock form so a case files in the simulator; closes S-081) and U3.5 S-007; then rounds 3 and 4. Pushed and on main: rounds 0 and 1 (S-145, S-159, S-158, S-160, U3.1). Blocked: none |
| Uncommitted intentions | scratch/ultracode/s3/patch/u3-3.patch and u3-3-sheetbar.patch (second rebuild, failed review: ActionList remount loses a fold draft; four critic items), scratch/ultracode/s3/patch/u3-2.patch (fix pass running), worktrees scratch/ultracode/wt/u3-3 and wt/u3-2 |
| Owner items waiting | At the pause: build A and item 403; GAS2-S2-1 to GAS2-S2-14 (S2-14 needs an attending: which dose a drug page draws large, S-152); the asked-at-the-pause list. Earlier: GAS2-U16-1 (title caps at accessibility sizes, default a), GAS2-HQ-2 (urgent: textbook Drive IDs in a public repository, S-103), GAS2-HQ-1 (hold step 2), GAS2-Y05B-1, C-06a phone check of the code email, GAS2-D91-1 (low), GAS2-L17-1, GAS2-K31-1, GAS2-C23-2, GAS2-S030-1, GAS2-C06A-1, GAS2-ACGME-1, GAS2-PROD-2, GAS2-S007-1, written ZDR (D-67), C-19 policy publish, S-002 iPhone check. Attending rulings: ops/TESTFLIGHT-REVIEW.md items 388-390 (D-93) |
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
