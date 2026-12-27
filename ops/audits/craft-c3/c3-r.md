# Scout brief: C3.R (T-C3.R), round 1, fixes and papercuts

Read at HEAD **b5299271** on `claude/craft-c2`, tree clean. Read only: no test, build, browser, simulator or npm command was run.
Every claim below comes from reading files. "Not measured" means it needs a run. Line numbers are b5299271's; the other session
was still closing C2, so re-find them if HEAD moved. Paths are repo-relative.

## 0. The short answer

- 26 of the 31 rows S-847 to S-877 are open; no row above S-877 exists. Only two are severity 3: **S-877** (fix here) and
  **S-865** (the owner's list, nothing to build). No severity 4 in the range. (S-821, severity 4, is older: K1, before Build A.)
- Build ten small fixes, one builder, one worktree, in this order: 1 S-874 (the reason for the unit), 2 S-877, 3 to 5 the notices
  and Today's captions, 6 to 10 the guards and scripts.
- **S-873, S-875 and S-876 are not for this unit**, except one word of S-875.
- **No papercut list from the C2 END matrix exists.** T-C3.R's text asks for one. `ops/audits/` has only `papercuts-c1-end.md`
  and `papercuts-c2r.md`. The lead must have it made; new visible items replace fixes 9 and 10 first (the cap is ten).
- Owner notes: none unbuilt in `ops/FEEDBACK.md`, BATON, HANDOFF or the top of OWNER-REVIEW. **GitHub `feedback` issues were
  not checked** (network). The lead runs the command in AGENTS.md "Owner feedback inbox" before this unit starts.

## (a) What to build, in order

### 1. S-874: a crash of the tabs' layout on an ordinary start shows nothing
Longest of the ten: the code is small, but proof needs a probe export, so expect more than 30 minutes in all.

**Mechanism, by reading (matches the row's inference; not run):** `/` -> `expo/app/index.tsx` redirects to `/today` -> the tabs'
layout throws -> the root net catches and unmounts the navigator -> its state is cleared, the path falls back to `/` ->
`shouldReset` sees a changed path and clears the net -> redirect again -> loop.

**Change.**
- `expo/features/safetyNetModel.ts` (after `shouldReset`, :121-128): add a pure rule, e.g.
  `startAgain(tabsFailed: boolean, nextKey: string)` = tabsFailed and `nextKey` is `/` (use `plainPath`, :29). Reason to write
  there: `/` leads only into the tabs, so clearing there can only crash again.
- `expo/features/SafetyNet.tsx`, `Boundary` (:59-88): a private field `tabsFailed` (NOT in `NetState`; `CLEAR` and `caughtState`
  are pinned by deepEqual).
  - `componentDidCatch`: after the existing `if (__DEV__)` line, `this.tabsFailed = this.props.tabLayer`.
  - `componentDidUpdate`: `if (startAgain(this.tabsFailed, this.props.resetKey)) return;` before the pinned `shouldReset` line.
  - `render`: pass `tabLayer={this.tabsFailed || this.props.tabLayer}` and `rootCrisis={this.tabsFailed || this.props.rootCrisis}`.
    **Needed:** at `/` the segments are empty, so without it the fallback would turn into the ordinary Crisis chip, which opens the
    failing tabs, and a recovery button that does the same.
  - Any real clear (`retry`, or a reset to a new path) sets `tabsFailed = false`.
- Keep: a root-stack page that fails (tool-tab: `/tool/x` -> `/` -> Today) still clears; `tabLayer` is false there.
- Order case: if the throw is caught while the key is still `/`, the change to `/today` clears once, it throws again with
  `tabLayer` true, and the next fall to `/` is held. Test both orders.
- Correct the header comment (:6-16) and the script's list of checks.

**Tests.** `expo/tests/safety-net.test.ts`: the rule's table; then the real `Boundary` driven as `splash-launch.test.ts:269-306`
does (`new net.type()`, set props/state, call the lifecycle methods, count `setState`). Must fail on the old code.
`scripts/safety-net-check.js`, beside the block at :317-334: `open("tabs-layout", "/")`, then the same four assertions (fallback on
top and still there after `staysAway`'s settle time; recovery in place; root wording; root Crisis opens "Malignant Hyperthermia").

**Lead's run:** `cd expo && EXPO_PUBLIC_GAS_CRASH_PROBE=1 npx expo export --platform web --output-dir <dir>`, then
`node scripts/safety-net-check.js <dir> --port 0`, on old and new code. Baseline 28 of 28 (c2/end-r3/safety-net.log). An ordinary
export makes the first crash check fail; that is not a regression.

### 2. S-877: hold the In room line until a tab has appeared
`expo/components/shell/NativeShellTabs.ios.tsx`. `useFirstLayout` (:70-75) holds colours and badge; the accessory (:97) is not held.
- Least pin churn: keep :70-75, :81-84 and `{room ? (` unchanged, and make the title wait. `useFirstLayout`'s `t` and `ready`
  do not say "drawn", so one pinned line must change. Recommended: the hook also returns `drawn`
  (`return { appear, drawn, t: ..., ready: ... }`), and `const title = useRoomCaseTitle();` becomes
  `const title = useRoomCaseTitle(drawn);`, whose first line after the hooks returns `undefined` when not drawn. No hook may be
  skipped. `const room = shown ? title : undefined;` and `{room ? (` stay true.
- Table procedure: `tests/shell.test.ts:99` (return line) and `:100` (destructure).
- Risk to look at: the line now arrives after the first layout; whether that itself makes iOS remeasure is **not known**. The
  lead must run the row's close test (20 slowed starts, a case today, Plan first, lock off; `scratch/ultracode/c2/release/s166`).
  If labels are whole on the OLD code, the row's own wording says the hold is not needed: then close it on that evidence instead.

### 3. S-872, failures in the grey tone -> `error` (words unchanged)
**One notice may not take both props:** `colour-meaning.test.ts:638` fails any `<Notice>` with `error` and `caution`, and `:637-639`
counts `error={x}` as an error of its file. So draw two elements: `failed ? <Notice error>{said}</Notice> : <Notice ...>{said}</Notice>`.
The confirmation then stays in its own list and the file's `error` count rises by one.
| Where | Change |
|---|---|
| `expo/features/case/AddToCase.tsx:193-215` | keep with `said` whether it failed: :195 (case gone) and :202 (save refused) are failures, "Added", "Already on" are not |
| `expo/features/attending/MessageAttending.tsx:23,40,63` | the note gains `failed?`, set at :40; a failed note draws `<Notice error>`, every other keeps `<Notice caution={note.lost}>` |
| `expo/app/account.tsx:56,86,186,240` | only :240 (a refused new code) is a failure; "Signed in." (:227) and the delete result (:163) stay notes |
| `expo/features/FilingReminder.tsx:322,335,341,359` | refused write (:335) -> its own `<Notice error>`. Permission off (:322) and "on but can't reach you" (:341) -> caution: the resident must act in Settings. :342 stays a note |

### 4. S-872, things to check -> `caution` (words unchanged)
| Where | Change |
|---|---|
| `expo/features/preferences/useRestoreBackup.ts:66,109,116,124` + `expo/app/(tabs)/today/about.tsx:740` | caution when `toCheck` or the :109 line was said. `setMessage` takes a string only: pass the flag beside it, do not search the text |
| `expo/features/log/WrapUp.tsx:105-112,378` | caution when `held` is not 0 (`held` is already in scope) |
| `expo/app/my-checklists/index.tsx:68` | also caution when items were skipped (over 200) |

Fixes 3 and 4 both change the notice lists in `colour-meaning.test.ts` and close S-872 whole. The lead updates
`ops/audits/craft-c2/notice-tones.md` rows 21, 32, 33, 57, 78, 105, 111, 138. The row places S-872 in C6.1: taking it here is a
choice (question 2).

### 5. Papercut 8 of papercuts-c2r.md: Today's two chart captions on different lines
`expo/features/today/TodayCharts.tsx:117-123`. Still in the code: C2.7 did not touch this file. `RING` is 36 (:24), `BARS_HIGH` 28
(:62): that is the 8 pt. Add `minHeight: RING` to `ChartRow`'s style. Before and after pictures of `/today`, se and promax,
default and largest. No pin found on the style.

### 6. S-870 (18): states-audit.js misses an endless loading shape
`scripts/states-audit.js`: ROUTES (:25-32) gains one `/attending/<id>`; after the 500 ms wait (:74) push an error when
`[role=progressbar]:not([aria-valuenow])` is still there. The `aria-valuenow` part matters: `components/ui/clinical.tsx:413` is a
real progress bar with a value; the two loading shapes (`ScreenSkeleton.tsx:35`, `Skeleton.tsx:36`) have none.
Which routes it then flags is not measured. The third part (inventory test misses a new muted empty line) stays open.

### 7. S-868 (7): the assert guard outside the gate
`expo/package.json:12-13` (`test`, `test:e2e`): load `tests/helpers/assertGuard.cjs`. Then `npm run check`, CI and the e2e step have
it. Use an absolute path (`$PWD/...`), because tests that start a child process elsewhere inherit NODE_OPTIONS and a relative
`--require` would fail there. Loading twice is safe (`MARK`, assertGuard.cjs:24). Leave gate.sh as it is.
Runtime: `app.json:76` is a hand-set string, so a script change does not change it. **package.json is lead-only** (plan section 8).

### 8. S-868 (2): font-weights misses two ways of writing a weight
`expo/tests/font-weights.test.ts:48-54` (`WRITTEN`) misses `style.fontWeight = "500"` (the lookbehind excludes a dot) and a key joined
from two strings. Add patterns and two made-up files to the table at :161-181, expected list at :185. An assignment is one `=`, not
`==`/`===`; `const w = style.fontWeight` must stay a read (`fine-ways.tsx` proves it).

### 9. S-868 (6) and (8): two scripts that miss faults
- `scripts/line-audit.js:113`: `k.includes(key)` lets "5 mg" count as inside "15 mg". Require that no digit, letter, point or
  comma touches the match.
- `scripts/screenshots.js:160`: drop `r.top > window.innerHeight` for the broken-word check (keep it at :136 for cut text);
  `:163`: split at `/[ \t\n]+/`, not `\s+`, so a no-break space keeps its words together.
- Both will report more than before. screenshots.js prints and does not fail on it; new hits become rows, not work here.

### 10. S-875 (19), the one word
`expo/app/catalogue.tsx:123`: "colours and corners" -> "colors and corners". No pin found. (Item 20, "Favorite", is already right.)

## Every row S-847 to S-877

Done: S-854, S-858, S-861, S-863, S-864.

| Row | Sev | Verdict | Why |
|---|---|---|---|
| S-874 | 2 | **here, fix 1** | placed C3.R, before Build A |
| S-877 | 3 | **here, fix 2** | placed C5.2, but T-C3.R's close test covers every sev 3 found since |
| S-872 | 2 | **here, fixes 3, 4** | small, words unchanged; row says C6.1 |
| S-868 | 1 | **partly here** (2, 6, 7, 8) | 1, 3, 4, 9, 10, 11 later or accepted; 5 is dose highlighting, C8.3 with clinical care |
| S-870 | 2 | **partly here** (18, two of three parts) | 12: question 5. 5, 9, 10, 11, 14 were placed in C2.7: not confirmed done. Rest C5.2, C6.1, C8.3, C9, owner |
| S-875 | 2 | **one word here** (19) | 17 (a tick redraws FlowBar with no travel) is C3.3's; rest C5.1, C5.2, C6.1, C8.3, C9, C13.1, owner |
| S-873 | 2 | later, C5.2 | the native bar passed 10/10 (SE) and 19/20 (17 Pro); the React bar 0/10 and 9/10. Needs a decision (system items on a solid bar, or a library fix) and counted taps |
| S-876 | 2 | later, C12.2 | cause unknown; its close test needs 100 runs |
| S-865 | 3 | owner | a list of choices, nothing to build |
| S-850 | 2 | C3.1, C3.5, C3.7, C6.7, C10.1 | C3.1 must read it: no crisis route mounts StaticScope yet |
| S-859 | 2 | item 6 closes by a note | `npm run sim:metro` sets both variables; Pro Max unlock is in HANDOFF section 3. 2, 3, 7 elsewhere |
| S-860 | 2 | 12, 13 are measurements | placed C3.R, not small: question 4 |
| S-866 | 2 | later | item 14 is S-166, fixed in 253fe811 |
| S-869 | 1 | later | item 8 (6 s Undo with VoiceOver, `features/case/undoDelete.ts:17`) names **C3.8, which the plan does not have**: question 6 |
| S-847 | 2 | C9.1 | clinical page rebuild |
| S-848 | 2 | C13.5 | npm audit |
| S-849 | 2 | C8.7, C10.3 | owner's wording choice |
| S-851 | 1 | not Gas | home indicator missing from Apple's own app too |
| S-852, S-853, S-855, S-862 | 1, 2, 2, 2 | their named units | C2.x leftovers, C8.3, C9 |
| S-856 / S-857 / S-867 / S-871 | 2, 2, 1, 2 | C9.4 / C12.2 / C8.3 / C4 to C9 | placed |

Older open severity 3 and 4 rows, each already held: S-821 (4, K1.R), S-841 (3, K1), S-823 (3, C3.1), S-834 (3, C3.6), S-173 (3).

**Papercuts not closed.** C0b (`ops/spikes/c0b/PAPERCUTS.md`; placements in row S-833): 1, 4 C9.4; 3 owner at the Build A pause;
5, 18 C3.6; 8 C4.2; 11, 15 C9.6; 13 C5.5; 14 C8.4; 16 C9.2; 19 S-847; 20 not a Gas surface; 21 C3.6. Closed or addressed: 2 (253fe811), 6, 7,
10, 17; 9 and 12 are placed in C2 and were not confirmed here. papercuts-c2r.md: 8 is fix 5; 2 (glass capsules lost in dark) was given
to C2.5, not confirmed from a picture. Its section 2 (six crisis items) is C9's.

**What C2 left.** BATON and the ledger lag HEAD: BATON says S-166 is not fixed (253fe811 fixed it), T-C2.6 and T-C2.7 read "todo"
though a949f5f1 and 44d2e341 are committed. The other session is closing this. Do not start until C2 is confirmed complete.

## (b) Files the unit touches
App: `expo/features/safetyNetModel.ts`, `expo/features/SafetyNet.tsx`, `expo/components/shell/NativeShellTabs.ios.tsx`,
`expo/features/case/AddToCase.tsx`, `expo/features/attending/MessageAttending.tsx`, `expo/app/account.tsx`,
`expo/features/FilingReminder.tsx`, `expo/features/preferences/useRestoreBackup.ts`, `expo/app/(tabs)/today/about.tsx`,
`expo/features/log/WrapUp.tsx`, `expo/app/my-checklists/index.tsx`, `expo/features/today/TodayCharts.tsx`, `expo/app/catalogue.tsx`,
`expo/package.json` (lead).
Scripts: `scripts/safety-net-check.js`, `scripts/states-audit.js`, `scripts/line-audit.js`, `scripts/screenshots.js`.
Tests: `expo/tests/safety-net.test.ts`, `shell.test.ts`, `colour-meaning.test.ts`, `font-weights.test.ts`, `assert-guard.test.ts`
(its comment at :89-91 only).
Lead only: `ops/LEDGER.md`, `ops/audits/craft-c2/notice-tones.md`.

## (c) Pins
"Table" = changes by ULTRACODE-PROGRAM section 4.4 (old, new, invariant noted at the assertion). "Keep" = must stay true unedited.

| Pin | What it holds | |
|---|---|---|
| `safety-net.test.ts:94` | getDerivedStateFromError returns `caughtState(error)` | keep |
| `:96` | `shouldReset(...)) this.setState(CLEAR)` within 200 characters of `componentDidUpdate(previous: BoundaryProps) {` | keep; 127 of the 200 are used today, so the early return must be under about 70, or shorten the comment |
| `:97, :195` | exact `<Boundary resetKey tabLayer rootCrisis>` | keep |
| `:111-119` | `caughtState`, `CLEAR` by deepEqual; `shouldReset` signature | keep |
| `:177-180, :191, :212-232, :251-291` | model functions and the Fallback's lines | keep |
| `:297-334` | script contains both texts and `open("<site>"` for every crash site | keep |
| `state-kit.test.ts:706-719` | fallback order; nothing sent (D-07) | keep |
| `splash-launch.test.ts:269-306` | the net hides the held splash | keep |
| `palette-context.test.ts:108`, `or-room.test.ts:49`, `duo-strip-s247.test.ts:88,133` | where the net sits; insets | keep |
| `shell.test.ts:96-98` | first colours, `drawn`, `onDidAppear` | keep |
| `shell.test.ts:99, :100` | hook's return line; destructure | **table** |
| `or-room.test.ts:176-183, :269` | lock check first; `{room ? (`; `const room = ...` | keep |
| `current-case-s241.test.ts:352`, `sample-case.test.ts:166`, `library-search.test.ts:510`, `press-state.test.ts:155`, `type-rhythm.test.ts:544`, `colour-meaning.test.ts:81,1049` | other facts and counts of the same file | keep |
| `colour-meaning.test.ts` `when` list | my-checklists' entry changes its condition; about, WrapUp and FilingReminder join; MessageAttending's stays if written as above | **table** |
| `colour-meaning.test.ts` `slate` list (:764-765, :775 and others) | about, FilingReminder and WrapUp leave it; account and AddToCase keep their confirmation line; its comment "a failure ... is still slate" goes | **table** |
| `colour-meaning.test.ts` `error` counts | AddToCase 1 -> 2; account, MessageAttending and FilingReminder are new, 1 each; about 3 and WrapUp 1 stay | **table** |
| `colour-meaning.test.ts:637-638` | a notice is never both an error and a caution | keep |
| `refused-saves-s596.test.ts:225-247`, `shift-reminder-s099.test.ts:305-313`, `backup-ends-s481.test.ts:50,262`, `after-log-u73.test.ts:250`, `page-of-case-s478.test.ts:188` (collects `caution` notices), `wrap-up.test.ts`, `attending-message-k21.test.ts` | notice text | keep; words do not change |
| `dates-load-u38.test.ts:153`, `papercuts-c2r.test.ts:71`, `today-screen.test.ts:136`, `type-rhythm.test.ts:95,115`, `colour-meaning.test.ts:1018,1089` | TodayCharts and its use | keep |
| `font-weights.test.ts:185` | expected list of made-up files | **table** (additions only) |
| `assert-guard.test.ts:92, :98-101` | LEFT list; gate lines | keep |
| `mock-acgme-serve.test.ts:56,98`, `acgme-mock-origin.test.ts:207`, `build-config.test.ts:36`, `pick-text.test.ts:59`, `runtime-version.test.ts:102` | package.json scripts and dependencies | keep; none seen to pin `test` |
| `state-kit.test.ts:669-671` | screenshots.js overlap lines | keep |

Never rewritten: crisis-chip, crisis-page-pins, content hash, app-lock, de-identification.
Gate: `scripts/gate.sh` runs typecheck, lint, test, content, e2e, web, ios, journeys, flow, a11y, budget, overnight, date.
safety-net-check, states-audit, line-audit and screenshots are NOT in it.

## (d) Reuse
`plainPath` (safetyNetModel.ts:29); `tests/splash-launch.test.ts` for driving the real Boundary; `open`, `waitOnTop`, `tapOnTop`,
`staysAway` in safety-net-check.js; crash site `tabs-layout`; `useFirstLayout`; `Notice` with `error` / `caution`
(`components/ui/Appear.tsx:87`), no new tone; `held` in WrapUp; the `made` table in font-weights; the c2 probe scripts;
`scratch/ultracode/heavy.sh` to queue heavy runs.

## (e) Report sections
C3.R names no audit report. What bears on it, in `ops/audits/2026-12-24-craft-review/`:
- **audit-system-settings.md 4.10** (net, StoreHealth, Recovery): Crisis first, recovery in place when its own screen failed; its
  complaint was looks, which C2.4 has since changed. **verify-system-settings.md item 12:** confirmed from code, never seen in a picture;
  a "Send a report" is new function and an error's message can hold a case label (D-07). Do not add one here. Note 2: a rename of
  the recovery path breaks the net and safety-net-check together.
- **native-verify-materials.md item 18** (bottom accessory): "partly"; or-room.test.ts pins source lines of NativeShellTabs.ios.tsx, so
  keep them or change the test with a ledger row. Fix 2 follows that.
- **ops/audits/craft-c2/notice-tones.md**: the 140-notice table S-872 comes from.
None covers S-874: it was found later, by T-C2.6's builder.

## (f) Baselines
| Measure | Number | Source |
|---|---|---|
| `npm run check` tests | 4,470 of 4,470, exit 0 | commit message of b5299271; not re-run |
| Full gate | last GREEN 13/13 at 44d2e341; RED 12/13 at a949f5f1 (S-876); HEAD owed | BATON; the other session was running it |
| safety-net-check | 28 of 28 | c2/end-r3 log; one case more after fix 1 |
| S-874 at `/` | blank in every sample for 3 s | the row; not re-measured |
| S-877, old code | not measured | needs the slowed-start probe |
| Failures or checks in the grey tone | 6 groups -> 0 | S-872 |
| Caption offset on Today | 8 pt (36 - 28) -> 0 | code and papercut 8; no new picture |
| Open rows S-847 to S-877 | 26 | grep |
Rule: test count only rises; surface budgets unchanged; every fix has a test that fails on the old code, or a before and after picture.

## (g) Risks and contradictions
1. Fix 1 wrong = a crash with no way out, or a net that never clears. Its proof is the browser script, which the gate does not run.
2. Not tried on a phone or simulator: native routing may order the path changes differently from the web.
3. Why the existing `/today` case passes while `/` loops was inferred (the address stays `/today` when opened by link), not shown.
4. Fix 2 may be unnecessary, or may move the change to a later moment that also remeasures. Only the probe can say.
5. S-877 is placed in C5.2 while T-C3.R's close test claims it. S-869 names a unit C3.8 that does not exist.
6. S-860 (12) names `scripts/scroll-check.js`, which is not in the repository (only spike code, `ops/spikes/c0b/protocols/`).
7. Later C3 units rewrite `Appear.tsx` and Toast: this unit only passes props to Notice, so do not edit Appear.tsx here.
8. K1 (S-821, severity 4) must close before Build A and has not run. Outside this unit.

## Questions, each with its safe default
1. S-877: hold the line now, or probe first? **Default:** probe the old code first if the simulator is free; otherwise build the hold and probe after.
2. S-872 here or in C6.1? **Default:** here, tone only, no word changed.
3. Put safety-net-check in the gate? **Default:** no; it needs a second export. Keep it in the END checks, run it once for this unit.
4. S-860 (12), (13) measurements? **Default:** move to C13.4 with the reason on the row.
5. S-870 (12), `/account` showing its loading shape up to about 30 s offline: a line of text would be new wording. **Default:** leave the row open, move to C10; never say "signed out" without knowing.
6. S-869 (8), no unit C3.8? **Default:** re-place it in C5.2. Lengthening the Undo of a delete is a data-safety choice, not a papercut.
7. No C2 END papercut list? **Default:** one read-only agent writes it from the closing native matrix; build this list if it is late.

## (h) Rows and their close tests
- **T-C3.R** (closes when all below are settled): "every note is a row before it is built; each fix has its commit; every severity 3 or 4 row found since the last session is fixed here, or its row says why not"
- **S-874** (closes): "a probe export opened at "/" with the tabs' layout throwing shows the fallback and a working Crisis; the case is in safety-net-check.js, which fails on the old code."
- **S-877** (closes only with the simulator run): "slowed starts (the probe of scratch/ultracode/c2/release/s166, on the Mac) with a case today and Plan first, 20 starts, labels whole; if any is cut, hold the line as the badge is held."
- **S-872** (closes): "a failure draws error, a thing to check draws caution, each with its mark; notice-tones.md and the list in tests/colour-meaning.test.ts updated."
- **S-868** (partly: 2, 6, 7, 8): "each fixed with a made-up case that fails first, or named as accepted." line-audit and screenshots.js have no self-test, so each needs a made-up case.
- **S-870** (partly: 18): "each fixed with a picture or a test, or placed in its unit."
- **S-875** (partly: 19): "each fixed with a before and after picture or a test, or recorded as accepted."
- **S-860** (12, 13 re-placed): "each item fixed with a test or picture, or moved to its own row."
- **S-859** (item 6 by a note): the row has no "Close test:" sentence.
- Papercut 8 of papercuts-c2r.md has no row found for it: the lead adds one before it is built.
- Not closed here: **S-873** "20 taps on Crisis within a pop, native bar and React bar, counted, 0 lost; or the owner accepts the count for the fall-back bar." **S-876** "the cause named and shown by a run that fails on purpose, and the test or the code changed for it; or 100 runs in a row under load with none lost."

## Could not establish
GitHub feedback issues; anything that needs a run; whether C2.7 did S-870 items 5, 9, 10, 11, 14; whether C0b papercuts 9 and 12 and
c2r papercut 2 look right now.
