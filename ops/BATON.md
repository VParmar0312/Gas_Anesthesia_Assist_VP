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
| Held by | Claude Opus 5.6 on the Mac, going on after UltraCode session 8 (owner, 23 Dec 2026: keep working for 8 hours, one session after another) |
| Updated | 2026-12-24 UTC |
| Branch | claude/ultracode-s6, cut from main at 750681c9 |
| Last pushed commit | this docs commit. App code: 43b6f6cb, on `main`, gate 13 of 13 (scratch/ultracode/s247/gate2) |
| Last reviewed commit | 43b6f6cb, read by independent agents (3f18818c too: it had brought in S-669 and S-670). 5f2eb75f is a part mend, see the two rows |
| Starting checks | 3,811 tests; e2e 161; the rest in HANDOFF section 3 |
| Row in hand | Six units in worktrees under scratch/ultracode/nx.noindex/wt (s9r-names, -weights, -filing, -large, -backup, -search), briefs in scratch/ultracode/s9r/args; nothing of them is committed |
| Next step | Land the six units, each as its own commit, S-669 and S-670 first. Then V-D52z, K-29a, K-21. S-002 needs an iPhone. Session 9 of the program (release) waits for GAS2-PROD-2 and GAS2-L17-1 |
| Uncommitted intentions | None. Not looked at on a simulator: S-353 with an older log, S-515, the held older case, S-524 (a value the page chose), VoiceOver, Reduce Motion, a phone with a home bar for S-611. Nothing was tried on the live ACGME form (S-459) |
| Owner items waiting | Ranked list at the top of ops/OWNER-REVIEW.md |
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
