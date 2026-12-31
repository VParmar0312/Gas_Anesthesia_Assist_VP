# Handoff: Gas 2.0

**Written:** 2026-11-28; **updated** 2026-12-13 UTC, run 135 (Today, calendar and icon plans), run 134 (Capture), earlier 2026-11-29, second session (branch `claude/gas-2-0-plan-vpqc9l`). **Purpose:** everything a new
session, or a different model, needs to continue with no chat history. Structure:
`ops/standards/LEDGER-SPEC.md` §6.

---

## 1. Prompt to paste into the next session

**From 24 Dec 2026 the run plan is the craft program (D-123): `ops/prompts/CRAFT-PROGRAM.md`,** which runs on §4 and
§5 of `ops/prompts/ULTRACODE-PROGRAM.md` (D-100). The prompt to paste for every session after C0a is in the craft
program's §13 ("Every later session"). `ops/BATON.md` names the session and round to resume. C0b (spikes), C1 (surface and type) and C2
(kit and chrome, all five rounds) are done (27 Dec 2026), and **C3** (motion and sheets) is built and in `main` (31 Dec 2026). Before Build A one thing is left:
**K1** (typed text and privacy), begun on 31 Dec; `ops/BATON.md` says how far. What waits for the owner, in order: `ops/OWNER-LIST.md`. Outside the program (a single-row session, or after a model switch), use `ops/NEXT-SESSION-PROMPT.md`
or the pick-up prompt in `ops/guides/MULTI-MODEL.md`.

## 2. Where things stand

**Live numbers** from `python3 scripts/ledger.py summary`. Check `ops/BATON.md` for the last
reviewed commit and next step. Run 135 on `claude/eloquent-fermat-pbed1y` fast-forwarded main with each pushed unit
(D-33). See [audit record](audits/run-135.md) and [run log](RUNLOG.md).

**Craft session C3, motion and sheets (27 to 31 Dec 2026; branch `claude/craft-c3`, in `main` at e7eed67e with K1's first round and S-826).** The lead's
rulings, unit by unit, are in `ops/audits/craft-c3/decisions.md`: read the part of a file's unit before changing it.
- **Two motion engines, one kit (T-C3.1: f6b1d3cd, dada450c).** `GAS_MOTION_ENGINE` = `legacy` (default) or `reanimated`, chosen when the bundle is
  made. Every named motion is in `components/ui/Motion.tsx`; Reanimated, Worklets and gesture-handler hooks are imported in `components/motion/` only.
  Nothing that leads to Crisis mounts an engine (`StaticScope`, `features/CrisisWay.tsx`). Which one ships is the owner's measurement (P21, `ops/guides/MEASURE-ENGINES.md`).
- **Touch, ticks, slides, swipes (T-C3.2 to T-C3.5):** one press for every control, one haptics table (`utils/hapticRules.ts`), a swipe that acts once where the
  finger lets go (`swipeTurn.ts`), a menu on Library results alone.
- **Sheets (T-C3.6: 0051b9c6, 180d067a, d98d43c1, c4131f76):** one bar on every sheet; Starting totals, Wrap up and About your training are the iPhone's own
  sheets and routes (`features/useSheetRoute.ts`, `content/sheetHold.ts`: what is typed is held in memory for half an hour of the same day). A sheet over a case page stays drawn.
- **Crisis (S-898, S-899, S-895):** a save that ends as Crisis is pressed never takes it away; Crisis answers with other fingers resting on the glass. `components/ui/Pressable.tsx`
  follows every finger by its number. While iOS slides a sheet (0.5 to 0.6 s) no app gets a touch: nothing in Gas can cure that (P5).
- **Messages (T-C3.7):** one opaque floating surface.
- **K1.R (21d48c0a):** `expo/index.ts` is the app's first code and loads `services/crashGate` before the router, so a crash reports its kind and place, never the words;
  files made from the v1.0.0 log have identifiers replaced.
- **S-900:** expo-router keeps a stale copy of a route's parameters; `scripts/patch-router.js` runs after `npm ci` and mends it. A checkout whose `node_modules` was copied needs it run once.
- **S-826 (94084a40):** a list of 500 cases is read in 73 to 110 ms where it took about 680; speed tests count work (`tests/helpers/speed.ts`), not seconds.
- **K1 is begun, not finished.** Units 1 and 2 (ages and weights; names) are built and joined on `claude/craft-k1`; neither passed its last read. Mend `ops/audits/craft-k1/numbers-open.md` and `names-open.md`, unit by unit.
- **K2 is prepared and mostly built** on `claude/craft-k2` (its own `ops/audits/craft-k2/README.md` says what is left). It goes to `main` after K1 (D-123). S-888 is split into S-912 to S-924.
**Lessons.** (1) Two green gates do not show what a finger does: look on the simulator first, then run the gates. Twice in C3 it was the other way round and both gates were run again.
(2) A driver whose fingers stand perfectly still hides faults: let the resting one tremble by 1 to 3 pt and let two fingers land in one frame. (3) Test a press against the library's real touch code with
random fingers (`tests/random-fingers-s895.test.ts`): it found in seconds what four hand-written lists had missed. (4) A stopwatch test on a busy Mac fails: measure the processor's time.
(5) One heavy command at a time on this Mac, and a gate alone; with the load over 100 even a green commit goes red. (6) A reader who did not build the unit found a fault in every unit of C3.
(7) Never commit before the results are read: once a red line was found after the push. (8) A kit's own lines repeat, so "0 lines worse" there is no proof: a reader's word lists (drugs, allergens, first names, relatives, donors) found faults the kit cannot hold.
No dose, source or clinical wording changed in C3. Nothing was seen on a phone; iOS 18 was not run (S-840).

**Craft session C2, rounds 4 and 5: bars, launch, signatures (26 to 27 Dec 2026; branch `claude/craft-c2`, then `main`).**
- **Bars (T-C2.5: 49d747dc, c56233fc, 253fe811, b5299271, 81dec41f; the row stays in progress).** In the app: Apple's symbols in the tab bar,
  whole tab labels on every start (S-166), a bar title that waits for the page title's last line (S-122), no Back on a tab's root, a
  readable clock under OR-dim, neutral dark bars, and iOS following Gas's own light or dark (`utils/appearance.ts`). **Built and switched off:** the
  system's own bar items on a clear bar (`NATIVE_BAR_ITEMS` in `expo/content/native.ts`, S-878). On iOS 26.2 a bar's glass can
  keep its look from before a change of light and dark, with Crisis at 1.4 to 2.3:1, and a soft edge let part of a dose be read beside
  the title. Under the solid bar no page edge is sent (`components/ui/useBarEdge.ts`): a hard bottom edge did the same to the tab bar.
- **Launch (T-C2.6: a949f5f1):** the splash dissolves into a finished first screen; 0 white frames in 11 dark cold starts.
- **Signatures (T-C2.7: 44d2e341):** the flow tube with its float, `FlowBar`, one fraction, one instrument panel.
- **Three older faults of one kind (91a521ff, S-879, S-880):** an open checklist editor could move to another line and Save then
  overwrote it (16 of 20 tries in the browser before, 0 of 20 after); a number field, Library's filters and Capture's day could take
  back an old choice. Not tried on an iPhone.
- **The OR tab (febc7f05, S-883; older than C2):** Crisis opened from a page over the tab bar, or before OR in glove mode and on the web, was
  alone in OR's stack, and a tap on OR then did nothing. `useOrPageOnTap` in `app/(tabs)/or/_layout.tsx` puts OR's page there. Never lay
  OR's page under the list instead: Back must return to the page Crisis was opened from (S-314). What is left is on S-884.
**Lessons.** (1) **React replay:** a state set back while drawing can be lost, because React plays an older event's value over it. Keep in the state
the thing it belongs to and compare (`settled === look`); `tests/set-while-drawing.test.ts` guards it. (2) Test a bar in the state
*after* a change of light and dark, by hand drags, on SE and 17 Pro (26.2) and on 27.2, with a build of `main` beside it: that
comparison found in one run what four rounds on our own build had not. (3) Stop after the third fix of one fault and take the older way. (4) After
`npm ci`, run `pod install` before a native build. (5) A Release build is always in live ACGME mode: a simulator Release build comes
only from a throwaway worktree with `acgmeHostMode` off. (6) S-574's stopwatch test can fail on a loaded Mac. (7) The Pro Max may ask
for its passcode on the first start after a restart; run it again.
(8) A cold start on a simulator is `simctl launch --terminate-running-process <device> <app>`: with the option after the device id Gas is not restarted,
and one tester's "cold starts" were none. Log the process ids.
Left on S-873 to S-878, S-881, S-882 and S-884. No clinical wording, dose or source changed. Nothing was seen on a phone, and iOS 18 was not run (S-840).

**Craft session C2, round 3 of 5: controls, screen papercuts, notices and panels (26 Dec 2026; same branch and session, on
the owner's word).**
- **Controls (T-C2.2: 6f3ce8fe, 5768330b, 6b5b6ffb, 8895d5e3):** a button, chip or search field on one line is a capsule at every text size
  (`components/ui/useCapsule.ts` keeps the measured heights and works the corner out as it draws, so it follows a text-size
  change); the chosen segment is a thumb lighter than its track in dark; every control's edge is 3:1; a docked button is one
  line. Four weights: filled (one on a screen), tint (`secondaryFill`), outline (an option not chosen), text (Cancel, Not now).
  Inside the OR tab's case nothing is filled: only the `focal` button carries teal, a second one is an outline in the text
  colour (S-108).
- **Screens (c3d4f99f):** twelve items of `ops/audits/papercuts-c2r.md`. The next case on Today has a third line for its next step; on an SE
  above the default size and in glove mode it keeps two, or the Crisis chip under it is covered (010eae80, seen on the simulator).
- **Notices and panels (T-C2.3: 52420a63):** a note is grey, a caution amber, an error rose with an octagon; no leading bar on a
  notice or a slate card, no header band. Crisis routes keep their look until C9 through `CrisisLook` (`components/ui/Card.tsx`). All 140 notices are in
  `ops/audits/craft-c2/notice-tones.md`; `scripts/notice-count.js <dist> --out f` and `--against f` count the amber ones. An error
  in a pinned area of capped height passes `glyph`, as `ToolPanel` does.
- Left on S-871 (screens, checks) and S-872 (six older messages that say a failure or a check in grey).
**Lessons.** (1) Two whole-merge reads found faults that each unit's own reviewer had passed (corners after a text-size change,
four tinted bars in Log's menu, teal on OR): read the merge, not the units. (2) A line added to a card on Today is paid for by
what stands under it: look at the SE in glove mode and at 1.24x. (3) The tests draw in an SE window;
`textSize.height` in `tests/helpers/screen.ts` draws a taller phone.
No clinical wording, dose or source changed; at the largest text two drug subtitles leave out a slash at the end of a line.

**Craft session C2, round 2 of 5: icons and state kit (26 Dec 2026; same branch and session, on the owner's word).**
- **Icons (T-C2.1: 5ae90114, e213297b):** every icon goes through `Icon` (sizes 16, 20, 24, 28; one flat colour; SF Symbols
  on the iPhone, Lucide on the web), one caution mark, one chevron. `expo/tests/icon-family.test.ts` holds it.
- **State kit (T-C2.4: 2e0cc8dd, a6cc88c8 and the commit of this note):** `EmptyState` in a page and a section form with six
  drawings of Gas's own (`components/ui/spots.tsx`), still loading shapes that keep the page's title, and messages with a set
  life (`utils/toastLife.ts`: 6 s with Undo, 3 s without; a refusal or a request stays until closed). The case on the OR tab
  shows one message at a time, kept clear of the Crisis row (`utils/toastFit.ts`, D-74): anything new in that footer goes
  through `useFeedback` or `NotMineUndo`. In a window under 600 pt high a message is one short line.
- Left on S-870. One case is not solved: an SE with Display Zoom, in glove mode, at 1.24x and 1.35x text.
**Lessons.** (1) Do not boot several simulators while the gate or the tests run: the load passed 500 and a timing test failed.
(2) That test was at fault too: it paused for a fixed time; now its writer waits for the watch. (3) A cap that arrives after
the text was drawn was not applied by the text-size emulation (`scripts/screen-measures.js`); an "overlap" at 1.24x was that.
No clinical wording, dose or source changed.

**Craft session C2, round 1 of 5: fixes and papercuts (26 Dec 2026; branch `claude/craft-c2`, then `main`).** Rounds 2 to
5 (T-C2.1 to T-C2.7) have not started. The session stopped after round 1 because its context had been compacted
(program §4.7). Every unit of rounds 2 to 5 already has a scout brief, `ops/audits/craft-c2/c2-1.md` to `c2-7.md`, and the
lead's decisions on their open points, `ops/audits/craft-c2/decisions.md`: read those before starting a builder.
- **Checks (70c6f18a):** `s7-dose-jump-check.js` and `line-audit.js` measure the page again (S-864); a source-text test
  that fails with a very long value reports at once instead of hanging (`expo/tests/helpers/assertGuard.cjs`, loaded by
  the gate's test step only, S-868 item 7); a dose after a ceiling in one list is not highlighted.
- **Papercuts (4cd0c916, c887d131, 943b2c48):** a line of facts breaks between facts (`FactLine`, `useFactLines`,
  `utils/factLines.ts`); one chevron slot on lists; the empty Log fold is gone; "⋯" and the keyboard's Next and Done
  name themselves in the Large Content Viewer ("⋯" seen working on the SE simulator, the other two in code only). 4cd0c916's message says the weekly
  review's rows keep the plain date; that change is in c887d131.
- **Text size changed while Gas is open (f0b75bcb):** older than this round and found on the simulators. React Native
  keeps the first flex basis it works out, so a row that stacks at large text came back with its words on one line,
  off the screen: the v1 crisis steps, caution notices, checklist items, calculator warnings, check rows. Rule from
  now on: **a child whose flex changes with the text size takes `rowFill` (`constants/theme.ts`), never `flex: 1` or a
  `flexBasis`**; a test holds it (S-868 item 10 says what it does not see). The commit message says 3 of 15 pages matched a fresh one before the fix; measured the
  same way as after, it was 6 of 15. After: 21 of 22 on the Pro, 14 of 15 on the SE, 6 of 8 on the Pro Max, where only
  the system Back capsule differs (S-866 item 20); weekly review moves 1 pt.
No clinical wording, dose or source changed. What is left is on S-852, S-855, S-859, S-860, S-862 and S-866 to S-869; the next
papercut list is `ops/audits/papercuts-c2r.md`; what waits for the owner is listed in S-865.

**Craft session C1, surface and type (25 to 26 Dec 2026; branch `claude/craft-c1`, then `main`).** All six units are
done on a green gate, each read on three simulators (iOS 26.2 twice, iOS 27.2 once); nothing was seen on a phone.
- **C1.R** (31ea7544): four review-status wordings deleted from Labs, drug pages and Anticoagulation; five more need
  new words (S-849, GAS2-C1-1).
- **C1.0** (2e34cbde to f634e04e; do not build or bisect from 2e34cbde or 2a606705): native set A installed (Expo
  58.1.5 packages, `expo/modules/gas-system/`), runtime string `2.0.0-n1`. The three simulators hold a development
  client of this native side (bundle `app.rork.anesthassist-medical-suite.dev`). `expo install --check` is not clean
  (waiver in the T-C1.0 row).
- **C1.1** (474a95e2): the native registry `expo/content/native.ts`, every entry off, with `expo/components/native/*`
  pairs. VirtualList not adopted (C0b no-go).
- **C1.2** (805e65ee): surfaces are fills, not borders; new page colour and dark ramp; lines only in OR-dim and
  increased contrast (`containerEdge`).
- **C1.3** (604b52bf): weights 400, 600, 700; roles `groupLabel` and `unit`; `Section`; rounded numerals on Today,
  Plan, Log, the case page and weekly review; a screen title's longest word stays whole at large sizes; the Large
  Content Viewer on capped text; dose lines measured so a unit does not start a line (`scripts/unit-wrap-check.js`,
  in the gate's budget step). Crisis rooms are left exactly as they were (0 of 92,070 cells differ).
- **C1.4** (6cb5dc20): every `Txt` in app, features and components takes a role; 7 raw sizes stay on the allow-list
  of `expo/tests/txt-roles-sweep.test.ts`, which fails on a new one. 15 pt sentences became 16 pt. A boxed row inside
  a Panel is raised; a toned Card's bar is a straight strip.
What C1 did not do: anything on a phone; the system text-size ramp per role (set on no role, reason in `theme.ts`);
concentric nested radii beyond two sites; a refusal test of an old runtime string on a real build. Open rows from the
session: S-847 to S-864. The design record is `ops/design/FLOWLINE-2.md` sections 2 to 7 and `ops/design/TOKENS.md`;
its 1.3 and 1.4 contrast tables predate C1.2 (S-862 item 6). The papercut list for C2 round 1 is
`ops/audits/papercuts-c1-end.md` (S-863). K1 has not run (S-821, severity 4, is open). No clinical wording changed;
three drug pages show a different highlighted number (GAS2-C1-3).

**Craft session C0b, spikes (24 to 25 Dec 2026; branch `claude/craft-c0b`, then `main`).** Nothing in the app changed:
C0b measured. The candidate native stack (Expo 58.1.5, expo-router 58.1.2, `@expo/ui`, `expo-image`, `expo-widgets`,
`expo-app-intents`, Reanimated 4.7.1 with Worklets 0.13.3, keyboard-controller 1.22.7, the local module `gas-system`)
was built once in a throwaway worktree (`ops/spikes/c0b/STACK-PLAN.md`, `STACK-B1.md`) and thirteen spikes ran on it on
three simulators (iOS 26.2 twice, iOS 27.2 once), each result read by a second agent told to refute it. Every spike has
its row T-S1 to T-S13 done and a record `ops/spikes/c0b/<id>.md` whose first paragraph is the reading the row records.
Go: S10 (recap image), S12 (launch readout; Swift needed). Go with conditions: S6 (tabular digits), S1 (engine switch
as planned, the phone decides), S2 (native Crisis bar item), S3 sheets (native form sheets, rules in S-836), S4b (menus
on private rows), S5 (glass in light appearance only), S7 (widgets and Live Activity; no case titles in a widget in
2.0), S8 (share-in, off until a Release build lands from a killed app: S-837), S9 (local module), S11 (App Intents).
No-go: S13 (`VirtualList`: lists keep paging, S-831, owner question GAS2-C0B-1), S4 (card zoom: the system push
stays), the keyboard library inside sheets (C3.6 keeps `useKeyboardReveal`). Also done: the dark palette
(`ops/design/FLOWLINE-2.md`, 588 pairs, 0 contrast failures), the native baseline at HEAD (312 pictures on the Mac,
index `ops/spikes/c0b/BASELINE-INDEX.md`), a papercut list (S-833) and the C0a end-review fixes (S-827). **Not done by
anyone: every iOS 18 step (no runtime on the Mac), every phone check, and any Release-build check of sheets, share-in
cold start or the zoom.** The worktrees and the candidate apps are deleted; `STACK-PLAN.md` sections 1 to 5 rebuild
them. Finding rows S-829 to S-846. Code worth keeping from the worktrees is in
`ops/spikes/c0b/code/` (a patch, the local module, the engine config) and the protocols in `ops/spikes/c0b/protocols/`.

**Craft session C0a, ground (24 Dec 2026 PST; branch `claude/craft-c0a`, then `main`).** The owner approved the craft
program (D-123). All seven steps are done; no screen changed and no spike ran. (1) The plan and its 33 review reports
are committed (98821d24). (2) Ledger Phase T: 139 rows, one per step, spike and unit, with the plan's own close tests
(cd2604bc). (3) The owner's `expo-updates` change is kept and made safe (b9b29d5d): runtime string `2.0.0-n0` set by
hand, updates on only for a build EAS makes with the testflight or development profile, `scripts/testflight.py
update` (prints one command, publishes nothing), `scripts/gate.sh`, `scripts/offline-crisis-check.js`; the rule is in
`ops/guides/TESTFLIGHT-LOOP.md` step 5, threat rows T5 and T14. (4) Decisions D-124 to D-147; program §4 and §5 edited;
`scripts/screenshots.js --text default,largest` (488de8fe). (5) The 287 rows that were open in 2.0 each have one place
and a severity (b7bc13dd; `ops/release/FINISH-LINE-MAP.md`): 24 moved to 2.1, none at severity 3 or 4. (6) 27 old
worktrees removed after a backup (`scratch/ultracode/c0a/backup/`, on the Mac only). (7) Maestro is not installed.
New rows: S-821 to S-826, L-33, L-34. Three readers at the session end found 13 more points in the records and scripts; they are fixed in the session-end commit, which nobody has read again. **No build holds the update module yet: nothing about updates was tried on a
phone.** The owner makes Build 0 from `main`; nothing is ever published for it.

**Lessons (C0a).** (1) Have new tooling read by reviewers who run it on the real thing before the commit: the update
helper passed its own 18 tests and could not have printed a command, because its mock check failed on every real
bytecode export; its guard did not tie the command to the checked bytes; the offline crisis script passed with every
protocol page broken (it counted words that the screen underneath supplied). (2) A stand-in test proves text, not
behaviour: run the printed command against a stand-in tool. (3) A raw bar character in a ledger cell hides the row from
`finish_line.py` without a word (S-779, severity 3, was missing from the count). (4) A browser script must tap at a
person's pace: Gas ignores a second tap that follows a first within a moment. (5) CI on `main` has been red since
before this session (S-826): the Mac gate was the only gate. (6) Workflow agents may leave a file in the checkout (one
wrote a file named "-" in the root): rule 31, and look at `git status` before every `git add`.

**After sessions 9 and 10 (24 Dec 2026, same branch).** S-807, S-808 and S-818 are done (f718a0eb): whose weight and age, on older pages, on board
cases and on the first line. The rule since then (content/acgme/parsePlan.ts, `withoutOtherEnd`, `withoutNext`, `withoutKids`): a number is somebody
else's only on their age, a relative, or a weight right beside them; on a transplant, a note about the donor counts too. Before changing it, run old
against new on many lines: each of the first two versions passed every test and still had faults that only independent readers found.

**UltraCode sessions 9 and 10 (24 Dec 2026, same branch).** 84 rows closed; what they are is in `ops/RUNLOG.md`. Left in part: S-760
(S-812), S-709, S-710 (S-786), S-791, S-732 (waits on GAS2-S4-4), S-695, S-687,
S-665, S-654. **Before the next AI build is used,** the edge functions want a redeploy: `supabase/functions/_shared/deidentify.ts` changed, and a deployed
function with the older rules can refuse text that Gas now allows (HTTP 422, `_shared/request.ts`). That is the owner's step.

**Lessons (sessions 9 and 10).** (1) Read units together after they are merged, before the gate: each of two units passed its own review,
and the fault stood between them (S-760). (2) A test that quotes a source line breaks on every honest change; assert what is drawn. (3) Run e2e after each
landing: its stand-in for the phone broke unseen for ten commits. (4) The gate can run in its own worktree
(`scratch/ultracode/s10/gate-wt.sh`), so work goes on in the main checkout. (5) The journeys time out on a loaded Mac; rerun them by group
(`review-journeys.js <dist> --only logger`) before believing them.

**UltraCode sessions 6 and 7, one sitting (Claude Opus 5.6 on the Mac, 22 to 23 Dec 2026 PST, D-122).** Branch
`claude/ultracode-s6`. **Session 6a is done:** every case is one stored record with a backup of the version before it, an
action on a case is one write, and the four old lists are views of it (S-343 to S-349, `ops/adr/`; results in ADR-007 §12 and
`ops/guides/DEVICE-SMOKE.md`). From 6b and 7: Progress counts only finished cases (S-343, S-240, S-245), bold doses in crisis
steps (S-350), staff names (S-460, part 1), the pediatric page on a later day (S-243, S-472, S-473), ACGME's page closed by iOS
(S-246), "Already on ACGME" by the resident's word (S-351, S-470), the year in program from the case's own date and a forecast that
ignores first-year cases (S-239, S-497), a button to the first dose step on three crisis pages (S-352), one backup file (S-097, S-467),
two spellings of one name read as one person (S-358, S-359), made with one tap on the match card (S-360, mock host only), dose units whole on iOS (S-503), two same names on ACGME's form (S-357), one row per use on drug pages (S-361), a dose for the typed weight, off by
default (S-098), the end-of-shift reminder (S-099, open: no real notification seen), the weight read from a plan (S-477), accuracy bounds (P-09e, P-09a1).
One current case on OR, Today and Add to case, held past midnight (S-241, S-242); "Not my case" (S-244). From session 8, the
stranger review (U8.3) and its fixes: a case is in one place only after a delete, a restore or a read error (S-487, S-489); an
older case that may be on ACGME is held until the resident answers (S-488); birth dates, record numbers and ages over 89 leave
typed text (S-498, S-500); a case submitted or left on ACGME's own page is held, and an attending the page chose is asked for
(S-491 to S-493); with Gas locked, Preferences exports and restores nothing (S-499), and checklists, notes, dates and Library copies are covered (S-514, S-515), and the lock screen
scrolls at the largest text (S-513). An import or older cases
first ask what is completely logged on ACGME (S-353), and Progress can start from the totals ACGME shows (S-354, S-355).
**Sessions 6b, 7a and 7b are done:** also Progress on one
measure with ACGME's totals (S-096, S-471, S-356, S-542), the backup reminder and full backup (S-095), Submit all behind one
tap that still names every case (S-360), a second bug bash and its fixes (S-520 to S-584), and four rounds of independent reads.
**Session 8:** U8.2 (papers check) is done and gave S-548 to S-551; U8.3 fixes are done; U8.1 (backups, refused writes,
kills, the update from the TestFlight build's own storage, the seven smoke flows by hand) is done on the simulator and gave S-585 to
S-598, S-648 and S-650 to S-656 (`ops/guides/DEVICE-SMOKE.md`); names in typed notes and small-letter titles are S-627 to S-631 and
S-640. Left of session 8: a real phone, VoiceOver and the live ACGME form. What is still open is in `ops/BATON.md`. **Before the next TestFlight build is installed over an
older one, export a full backup; do not go back to an older build after it** (phone pack step 1a).

**Lessons (sessions 6 and 7).** (1) A reader of free text needs three answers: right, wrong and "cannot tell". The first
S-477 rule took a number whatever stood beside it; the second broke "110 kg IBW 60 kg", the commoner order. The one that held
classifies every number, then leaves the box empty when two disagree. (2) A review with its own generator found that in three
minutes; the lead's 41 examples had not. (3) Six to seven agents is what this Mac takes, load 65; a test that sleeps can fail
then. (4) One subagent committed in the main checkout and undid it itself; every brief now says read-only on the main
checkout, and the lead should look at `git reflog` before a commit. (5) Have every edit made after a unit's last review read by someone
else before `main` moves: that read found a label saying "On pace" beside a forecast of 12 of 40. (6) The web export cannot show where iOS
breaks a line: it ends one after a slash ("2 mg/" then "kg"), Chromium does not. (7) Prove a storage change by killing the app at chosen
moments (`scripts/kill-test.py`), not only at the end of a write. (8) Four rounds of independent reading each found real faults in
the lead's own late fixes to filing, the older-case hold and the de-identifier; a fix made after a review is new code. (9) "Same day"
and "same id" are weak keys: residents correct days, and a second import gives a second label. Test a hold over two phones, a backup
and a pasted CSV. (10) Test a name rule against the last pushed code on a few hundred lines, both ways: what it now leaves, what it now cuts. The repository's own
tests passed a shorter rule that left "Surgery: dec 8 lap chole"; only the wider list showed it. (11) A saved name
found as letters inside other words is the wrong rule for a short surname ("Lee" in "sleeve"); a surname that is also a word
(Stone, Long, Burns) needs a title, or a cell of its own. Score it blind on lines the builder has not seen: the first rule got 99 of
194 right, the read's mend 145. (12) A value ACGME's page chooses by itself is an answer nobody gave: hold the case and ask.
(13) A refused write must leave what the resident typed on the screen and say so; test with storage that refuses, not only with
storage that stops. (14) Run finished builders, reviewers and fixers of several units at once, and land each as its own commit; when
two units touch the same file, land the larger one first and merge the other by hand. (15) A claim in a commit message is a thing to
test: "a newborn's case never takes the mother's weight" and "a case once sent is sent again only by its own Submit" were each
true for the lines tried and false for the ones a reader made; seven more paths lost the mark. Walk every reachable state in a small
model (`expo/tests/filing-mark-s655.test.ts`) instead of listing cases. (16) Keep each reviewer's line set and score every later rule on
all of them (`scratch/ultracode/s8/score.ts`): a mend that helps one set can hurt another. (17) A saved "expected" file goes stale when
the rules change: make the reference again from the build under test, then compare the two.

**iPhone Duo pass (S-247, 23 Dec 2026).** Done on the iPhone Duo simulator (iOS 27.1), not on a phone; S-667 and S-668 came from it. To look
again: `simctl io <udid> screenshot --display=1` is the closed screen, `--display=3` the open one (landscape), and the hinge is moved with the
simulator tool's `set_posture`. (18) A percent `flexBasis` keeps the width it was first given after a fold; a test forbids it: use `flexBasis: 0`
with a percent `minWidth`. (19) iOS leaves the scroll offset alone when a page gets shorter, so use the kit's ScrollView (`components/ui/ScrollView.tsx`),
never React Native's, for anything that scrolls down. (20) Fast Refresh can keep old styles: relaunch the app before judging a layout.
(21) A mend proposed and scored by reviewers still needs a reader of its own: 3f18818c brought in two severity 4 faults (S-669, S-670).

**After session 5: the four approved choices (22 Dec 2026; the owner: "Approve all four", D-121).** Done: a built-in starter
asks for the ASA class and age (S-436); Ready to file shows three cards, then Show all (S-446); `case-build` with the newer
name rules is on gas-dev, version 13, its downloaded source equal to the repository's, a signed-out request refused (401), no
model call made; version 12 is kept in `scratch/ultracode/s5/case-build-v12`. Not built yet: the fourth, removing an unknown
word beside a removed name with a tap to put it back (S-460), is session 6b work. An independent review found nothing on
filing or export; its three small findings are fixed and the fourth is S-343 (Progress still counts unfinished cases, 6b).
**For tests and scripts:** a starter is no longer a complete case. Tests that need one import `answeredStarters` from
`expo/tests/fixtures/starters.ts`; browser scripts call `scripts/answer-starter.js` after they open a starter. The Supabase
command line refuses a deploy from an agent without `--yes`; pass it only after the owner said yes to that function and project.

**UltraCode session 5 END (Claude Opus on the Mac, second sitting, 22 Dec 2026; the owner: "continue with the rest of
session 5").** Branch `claude/ultracode-s5`, commits a9c85632 to 041809f3. All units of session 5 are applied: names typed
after the age (S-338, S-341), case list import and its Undo (s5-g), crisis pages and late sheets (s5-h), the calculator
tray (S-207), and the second bug hunt (55 confirmed findings, S-376 to S-425) with its fixes: reading typed lines and
boards, the log's open answers, calculators, double taps. Corrections to existing clinical text: dantrolene has no hard
10 mg/kg limit (S-364 to S-366, D-120), two LAST limits as ASRA prints them (S-363), the Anticoag footer (S-365) and the Blood
tab's ranking line (S-402); each is in the Corrections table. U5.5: cold start on a Release build 1.88 s (Pro) and 1.21 s
(SE); time to log in rows L-04 and P-04. Native matrix: 136 pictures, looked at; it gave S-448. An independent review of
the changes the lead made after each unit's last review gave S-450 to S-454, one of them severity 3 in the log (an answer
the resident gave was replaced); a second review gave S-455 (names), S-456 (page and log row) and S-457 (large text). All are done: typed lines and boards (S-454, four reviews), names in typed text (S-455, three reviews) and in imported lists (S-458), the case page and its log row (S-456), large text (S-457). Looked at on the iPhone 17 Pro simulator on the final code: a typed line with a name and a hedged block, a skipped ASA question, To finish, the answer given on the case page, Delete and Undo, and the import of a list with names. That look gave two fixes (an imported "TKA for" with the name gone, cards with no space between them) and S-462. Left open: S-426 to S-447, S-449, S-459 (page and log row, rare cases), S-460 (names still kept), S-461 (readings still blank or wrong), S-462 (Log tab, small), S-444 (looks on a real phone).
Two letters are written and wait for the owner to send them. Numbers: section 3.

**Lessons (session 5, second sitting).** (1) The small edits a lead makes after the last review are where the faults were:
14 in reading typed lines, 4 in the log. Have those read too, by someone with their own generated inputs, before main moves.
(2) How far a "no", "possible" or "h/o" reaches decides both kinds of fault: too short stores a false fact, too long drops a
true one (see 6). Count right, asked and wrong per field against the old code. (3) React Native lays out a growing box with
`flexBasis: "auto"` differently from the web: give it a `minWidth`, and look on the simulator. A wrapping row of full-width items overlaps what follows on the phone and not
on the web: use a plain column (S-457). (4) The web export reports a
font scale of 1, so a layout that branches on the text size is only seen on a simulator. (5) When a page and a log row both
hold a question, an answer must be written to both in one step (`answerLogged` in `expo/services/workspaceLog.ts`). (6) A reader of typed text needs a safe default: after a
"no" or a "possible", an unknown word must leave the field blank and asked. A list of words that let the hedge through is never
complete; four rounds went into learning that (S-454). (7) Give each reviewer their own generator, and let a reviewer who
finds a fault also try the fix and measure it: the last round of S-454 and of S-455 closed that way without another build.

**UltraCode session 5, first sitting (Claude Opus on the Mac, 22 Dec 2026 UTC, D-117; finished in the second sitting, above).**
Branch `claude/ultracode-s5`. Done and applied: a v1.0.0 case keeps its fields on upgrade (S-258); a filing cut short
stays in view (S-252 to S-254); Log it opens the log sheet on iPhone (S-327); 18 number faults in calculators and
pediatric sizing with four Corrections rows (S-281 to S-298); typed and pasted cases read as written or asked about
(S-259 to S-262, S-264 to S-267, S-269); every main action above the fold and no dose cut at the largest text (S-271,
U5.1, U5.2). **Left for the next sitting:** the three unapplied patches named in `ops/BATON.md` with their open review
findings, U5.5 (cold start and time-to-log on the Release build, quiet Mac), a second bug-bash round, the native matrix,
then the rest of the session 5 gate. **Take S-338 first: a name typed after the age is not removed (D-07).**

**Lessons (session 5, first sitting).** (1) Fixing one privacy fault made two new ones: compare old and new code on
thousands of generated lines (names x ages x orders) before trusting a hand-written list; the reviewer's harness did
that in a minute. Make a new removal rule run after the old ones, so it can only take more away. (2) A state no web
check has (a sheet pushed while a page is still sliding in, a link that cold-starts a sheet) is found only by driving
the iPhone. (3) Eight builders at once took the Mac's load to 165 and slowed every check; four is the useful limit.
(4) Fix a last small review finding yourself, then have someone else check it: the s5-e rewrite looked right and was not.

**UltraCode session 4 END (Claude Opus on the Mac, 22 Dec 2026 from 02:31 UTC, D-117: finish session 4, rank what needs
the owner, then session 5).** The END checks ran at 96f2cc4d, then a closing stranger review (14 findings, S-225 to
S-230) and a completeness critic (S-232 to S-234, phone item 416). Fixed, each after an adversarial review: S-216 to
S-231 except S-207 (moved to session 5: its critic still asks for two changes), S-235 (the crisis timer's digits cut
off), S-236 (the Crisis button cut off in the iPhone bar), S-248 and S-250 (the log sheet). S-234's native states were
looked at on the simulator. The ideas round gave rows S-237 to S-247 and four larger changes for the owner, GAS2-S4-6 to
GAS2-S4-9. Numbers: section 3. Not closed: S-089 (waits for GAS2-S4-4), S-090 (S-207).

**Lessons (session 4 END).** (1) A native matrix proves nothing until someone looks at it: the first END matrix had shot
one stuck sheet 51 times. The script now names routes of one variant that share a picture; look at the first variant
before the rest runs. (2) The states a unit adds (an answered score, a ticked step, a sheet over a page) are not on any
default route; open them by hand. Five faults no web check could see came from that. (3) `npm run check; echo done`
reports 0 whatever failed; keep the exit code of the check itself. (4) After an edit the simulator can run an old bundle:
relaunch before judging a fix. (5) A fixed wait in a test (40 ms) fails on a busy Mac; wait on the store's own queue.
(6) The gate's independent steps run together (`scratch/ultracode/logs/gate-par.sh`, about 4 minutes instead of 10);
perf numbers are still taken alone. (7) A background job started with `&` inside a tool call dies with it.

**UltraCode session 4 (Claude Opus on the Mac, 21 Dec 2026 13:23 UTC to about 22:00 UTC; D-115 "keep going through
all of session 4", D-116 "then session 5"; paused by the owner before the END steps).** Branch `claude/ultracode-s4`,
main fast-forwarded at each gate (last df7d5988; the branch is one ops commit ahead, D-116 and this note). Applied, each
after a design critic and a fresh adversarial review (U4.4 and U4.6 took five to six passes), a round gate and a
simulator check: fix-d51 S-189/S-185/S-190 and S-191, S-165/S-162 (mock ACGME origin guards), U4.3 search (S-087),
U4.1 Plan (S-085), U4.2 OR (S-086, S-108), U4.5 Crisis (S-089), U4.4 Library (S-088, summaries whole: GAS2-S4-3), U4.7
Tools (S-091), U4.6 Calculators (S-090, S-193, S-198), U4.8 shared values (S-092, D-108), side rows S-172, S-175,
S-177, S-181, S-183, S-186, S-187, S-195, S-200, S-203, S-204, S-206, and the stranger-review fixes S-208 to S-215
(S-216 in part). Tests 2,109 -> 2,361; flow-audit 29 -> 42 budgeted flows; journeys 19 OK. Owner items GAS2-S4-1 to
GAS2-S4-5; phone items 409 to 415; rows S-189 to S-224. **Not done at the pause:** S-207 (partial, unreviewed), the
session 4 END checks and native matrix (scripts written, not run), the §3 update below, the RUNLOG entry. Section 3's
numbers are still the session 3 end's; the gate r3b numbers above are the current ones.

**Lessons (session 4).** (1) The stranger review again found real defects every unit review missed (nine, three of them
in the lead's own delete/restore side unit); run it before END, with one verifier per area. (2) A verifier can return no
verdicts; check its findings yourself rather than drop them. (3) Units that converge slowly (U4.4 summary cutting, U4.6
large-text tray) stop converging when each pass gets new design nits; decide the clinical-safety core (summaries whole;
no number without its unit) and move the rest to rows. (4) A critic item the lead can fix in a few lines (a chevron, a
search order, a copy line) is cheaper fixed in the main tree with a test than another hour-long builder pass. (5) Before
changing any line a test pins, grep the tests for it: one lead fix broke log-flow.test.ts:641 and was redone around it.
(6) A record claim can be wrong (the OR 'In room' accessory was built though the row said not): the completeness critic
caught it.

**UltraCode session 3, third sitting (Claude Opus on the Mac, 20 Dec 2026 22:07 UTC to 21 Dec 2026, on the owner's
"keep going until session 3 is done", D-114).** Applied, each after a critic and a fresh adversarial review (most after
two to five passes), a round gate and, where it shows on iOS, a simulator check: U3.2 Start a case day row and the
system paste control (716ee6c, S-082), U3.4 filing screen and Submit all on the mock (4d72c34, S-058 progress, S-164;
a demo case filed on the mock in the simulator web view with read-back, closing S-081), U3.3 log sheet (fca9c24, S-102
done, S-005 progress), U3.7 first-run sheet and the sample case (1101282, S-083; checked on a fresh install: the
sample logged in 4 taps and 0 characters), S-168 and S-169 (6ca4299), U3.5 Log tab (c22f706, S-007 progress: /log 15
controls and 55 words against 7/40, report-only, because the header and tab bar hold 10 before any content), S-171
(8c5676f, log mode starts at Today), S-163 (43b4a6f, a case dated after today is not offered for filing until its
day, GAS2-S3-2 default a), U3.8 dates and load states (6eb5778, S-084, S-170 as a guard; scripts/date-text-check.js
0 raw dates, now in the round gate), S-173, S-174, S-176 from the stranger review (0cde2b2: the lock covers the
first-run sheet and stored names; Today's Repeat last Undo checks filing), U3.6 wrap-up (a346f7c, K-23a; reopened by
the last stranger review: S-178 to S-180 fixed in the commit after 6b5ed3c), S-182 (6b5ed3c), S-178 to S-180 (85b252c). Tests 1,939 -> 2,109; e2e 17 -> 21; journeys 17 -> 19; flow-audit 27 -> 29 budgeted flows.
Owner items GAS2-S3-4 (first-run sheet from a Today card) and GAS2-S3-5 (wrap-up: last 7 days, include tap); phone
items 405 to 407; rows S-168 to S-184. The Pro Max matrix is still not compared: this Mac has no Simulator.app, so Face
ID cannot be enrolled from the Features menu on iOS 27.2 (S-166).

**Lessons (third sitting).** (1) Units that touch the Log tab and filing share files; running them in parallel cost a
rebase in almost every pass. Brief each builder with the other units' files and resolve on apply. (2) A builder can pass
its own close test with an evidence gap: screenshots taken without the seed, or a check that never loads the route.
The critic and reviewer caught each one; keep both on every UI unit. (3) The stranger review after the units found
seven real defects the unit reviews missed (lock over new sheets, filed-case Undo, stale answers in the wrap-up); run
it before the session-end gate, not after. (4) `?wrap=1`-style links read once on mount do not drive a matrix shot of a
tab already mounted (S-183). (5) A builder dropped a stash entry that was not its own: the owner's "local app.json
before TestFlight" stash vanished and was restored from the object store (f2d83b9) at the session end. Builders must
drop only the stash entry they pushed, found by its unique tag, never by index; prefer a WIP commit in the worktree.

**UltraCode session 3 (Claude Opus on the Mac; first sitting 19 Dec 2026 about 16:45 to 20:30 UTC, stopped on the
owner's word while offline; second sitting 20 Dec 2026 02:44 to about 08:00 UTC; D-113: the owner's go, every pause
default holds).** Branch `claude/ultracode-s3`, main fast-forwarded at each gated boundary (D-33). Applied, each after a
fresh adversarial review, a round gate and a simulator check: round 0, the leftovers of sessions 1 and 2: S-145 (9f1cc91:
Today's and OR's Crisis chip first from AX1, default (a) of GAS2-S2-13; SE largest text dark shows it on the first
screen), S-159 with S-158 and S-132 (968f7ab: a held draft lapses after 30 minutes or a day change; content/sheetOpener.ts
dismisses the native sheet before a root-level push; a warm link opened the page on top and kept the draft on the Pro),
S-160 (db99397: no empty glass button in a header); round 1: U3.1 mock ACGME host (1b6852a, threat-model row T21 and an
ADR-001 line first in 6a987ee; About reads "ACGME host: mock http://127.0.0.1:8137"; the mock sign-in, fill and
read-back ran inside the simulator web view and refused to submit on two mismatched fields). **Not applied:** U3.3
(S-005, S-102): two rebuilds, the second's fresh review failed on a fold draft lost when FinishCase's ActionList remounts
on a status change, with four critic items left (both lists in `scratch/ultracode/s3/args/u3-3-fix2.json`, patches
`u3-3.patch` and `u3-3-sheetbar.patch`); U3.2 (S-082): three passes; the critic passed, the last review asks one fix (overnight-audit's step must wait for the Yesterday chip pressed), patch `scratch/ultracode/s3/patch/u3-2-final.patch` (its overnight-audit hunk conflicts with main's fix; take main's and add the pressed wait). Also on main: overnight-audit's stale step fixed (S-157 item 5 had changed the label). Tests 1,913 -> 1,939.
New rows S-161 to S-166 (the Pro Max native matrix was not compared: the passcode sheet covered every shot; enrol Face ID through the Simulator Features menu first, S-166), owner items GAS2-S3-1 (Start a case within 9 controls) and GAS2-S3-2 (filing a case dated after
today), phone item 404. END logs `scratch/ultracode/s3/end`; native matrix `scratch/ultracode/s3/native/end`.

**Lessons (UltraCode session 3).** (1) Session 2's lesson (1) bit again: S-157 item 5 changed a chip label and
overnight-audit (outside the round gate) failed from 968f7ab until the END checks; add overnight-audit to the round gate
for any unit that touches dates or Start a case. (2) A builder that writes build advice into `questions` skips the
critic and reviewer: the brief now says notes go in checks, and `scratch/ultracode/logs/gas-review-s3.js` runs the
critic and reviewer on a patch already built. (3) Long rebuilds (one to four hours each) do not fit a sitting's last
two hours; stop applying at about four hours and use the rest for the END checks. (4) A pushed notification shows no
banner on the simulator while Gas is in front; check the notification path through a warm link and keep the tap on the
phone list. (5) Demo scene names must exist on the mock form, or the simulator filing stops at read-back (correctly).

**UltraCode session 2, fourth sitting (Claude Opus on the Mac, 18 Dec 2026 about 23:30 UTC to 19 Dec 2026, the owner's
order: S-138, S-077 with S-133, S-080, then the checkpoint package and the pause).** Applied, each after a design
critic and fresh adversarial reviews: S-138 (7ff7ecd, 2f0d98c: the native sheet's bar text capped, the note kept above
the keyboard, three reviewed passes after the SE check found the field under the keyboard), U2.3c colour meaning with
S-133 (eda4e3d: categories slate with icons, amber only for caution with its icon, red only for crisis; purple or rose
outside meaning 19 -> 0, category tints 91 -> 0), U2.8c drug and library page (742d294, 1e4a446: one layout for all 68
drug pages; every dose, maximum and caution open; the first dose drawn as a number in its line; a source line under each
dose line, every pediatric line "Checked against:"; a native fix after the simulator showed the number clipped above
the line). Checkpoint package: `ops/audits/shots/ultracode/index.md` (12 before and after pairs, sent to the owner),
the native matrix at the pause on the Pro, the SE and the Pro Max in `scratch/ultracode/s2/native/after-pause`, the
recording `scratch/ultracode/s2/recording/capture-assemble-tick-rail.mp4`. **The session stops at the pause:** build A
and the ten-minute look are the owner's (`ops/TESTFLIGHT-REVIEW.md` item 403); session 3 starts after. Tests 1,858 ->
1,913 (787a049 adds a check that fails on a nested `expo/node_modules/node_modules`). S-078 closed on a quiet-machine perf run
(Today 566 ms against 592). Rows S-141 to S-160; owner items GAS2-S2-10 to S2-14; phone items 401 to 403. The pause
matrix compare is `scratch/ultracode/s2/native/after-pause/compare.md` (new: S-160, an empty header button on the
crisis page). Not verified, for the owner's phone: VoiceOver (397, 401, 402), Reduce Motion and increased contrast on
native, haptic feel, the dark cold start (S-079, needs a release build).

**UltraCode session 2, third sitting (Claude Fable on the Mac, 18 Dec 2026 22:01 to about 23:00 UTC, one hour on the
owner's word).** Applied, each after review: `NATIVE_SHEET` on (4b910c9; the rest of the simulator close test passed
on the Gas SE and the Pro: locked sheet shows no note and keeps Crisis one tap away, primary above the keyboard on the
small phone, draft kept through a lock and a Crisis detour), S-136 (the just-captured mark lapses), S-116 items 1 and
2 (safety net: recovery in place, root wording), S-128 (calculator chips whole at large text), S-139 and S-124 (a
refused delete says so; a case opened by link lands on Today), S-134 part (the filing strip is a fill with no border),
S-135 part and S-125 (Today's title from the one day formatter; `/library/setup-lap-chole` enforced). Simulator checks
closed S-117 and S-106. `scripts/native-check.sh` is in the repository (S-140). **Not applied:** U2.3b (S-077): its
critic failed twice more on rule 4, because turning only the once-purple tiles slate leaves their siblings tinted;
build it together with S-133 (all category colour at once) from `scratch/ultracode/s2/patch/u2-3b.patch`. **Found:**
at the largest text on the SE the native sheet's bar text is not capped and pushes the note field under the keyboard
(S-138, fix before build A). 1,848 -> 1,858 tests. Six units ran as parallel builders in one workflow (a copy of the
round script without the shared-file hold, `scratch/ultracode/logs/gas-round-all.js`), each reviewed separately.

**UltraCode session 2 (Claude Opus on the Mac, 18 Dec 2026 UTC, after the app stopped from about 10:30 to 17:03 UTC;
the owner's "keep going until the plan is done").** Branch `claude/ultracode-s1`, main fast-forwarded after each gate
and native check (D-33). Applied, each after a critic and an adversarial review: U2.4 motion and haptics (S-078),
U2.1 case page split (S-076), U2.5 safety net (S-079, reopened for its dark cold-start recording), U1.6c text roles
and Dynamic Type with default (a) of GAS2-U16-1 (S-110, S-120), U2.7b case page with delete and Undo (S-004, reopened
for its own acceptance items), U2.6b Today (S-006 in progress: fold budget, owner items GAS2-S2-1 and GAS2-S2-2; S-106
reopened for its simulator measure), S-114 kit coverage, S-117 header Crisis flash (simulator back-swipe check left),
S-129 overnight-audit date format, and U2.2b Capture as a native sheet shipped with `NATIVE_SHEET` false (Y-11b; the
Pro check passed the sheet, discard, crisis detour, build and app-switcher steps; the locked sheet, the SE keyboard and
the race steps are left). **Not applied:** U2.3 colour meaning (S-077; rebuild U2.3b from
`scratch/ultracode/s2/patch/u2-3.final.patch` with the two fixes in S-077: every non-caution drug fold slate with its
own icon, the favourite star not amber) and U2.8 drug and library page (S-080 blocked; rebuild after U2.3b). Rebuilds
after a failed review (U1.6c, U2.6b, U2.7b, U2.2b) are recorded for the owner as GAS2-S2-4. A stranger review and a
completeness critic of b881235..f06da50 found record gaps (an owner-log claim ahead of the code, rows marked done with
part of a close test unmeasured, a phone check describing the old delete question, findings never made rows, a stale
baton); all fixed or recorded (0c14993; rows S-133 to S-140; phone items 393 and 397 to 400; GAS2-S2-5 to S2-8).
1,735 -> 1,848 tests. The pause (checkpoint package, build A) is not reached: it comes after U2.3b and U2.8.
**Simulator facts added:** the Gas SE uses Touch ID (`com.apple.BiometricKit_Sim.fingerTouch.match`), the Pro Face ID
(`pearl.match`); a dev-client URL needs the app launched first (`simctl launch`) or `openurl` times out; a static
`<Stack.Screen name="capture" options={{presentation:"formSheet"}}/>` child of MotionStack presents a native sheet
(screenOptions by route name does not).

**Lessons (UltraCode session 2).** (1) Run every browser script once per session, not only the gate list: U1.6c
changed the date format and overnight-audit (not in the gate) failed on main for two hours (S-129). (2) A builder's
close test written by the lead can be stricter than the program's; say which one a verdict is against, and do not
widen it in a fix pass without a row. (3) The round workflow holds a unit back when its scout lists a file another
unit lists; run units that only share separate hunks in separate workflow calls. (4) Write the owner log only from
what is on HEAD: an item said "now amber" for a unit that had not been applied. (5) Contrast-audit writes PNGs into
its working directory: run it from a scratch folder. (6) A blurred React Navigation screen still re-renders on a path
change; anything reading `usePathname()` must check `navigation.isFocused()` (S-117, U2.6b).

**UltraCode session 1 (Claude Opus on the Mac, 18 Dec 2026 UTC; program `ops/prompts/ULTRACODE-PROGRAM.md`, D-100).**
Branch `claude/ultracode-s1`, main fast-forwarded at each boundary. Step 0: the owner's export-compliance flag
(D-101), the program committed with pointers (HANDOFF §1, PLAN §5, ULTRACODE.md), `--port` on six browser scripts,
X-13 closed (Mac npm audit 9 moderate, same as the cloud), D-95 to D-112, the ledger table S-070 to S-109 with re-tags
and hygiene, `ops/release/FINISH-LINE-MAP.md` (136 rows, each one place), the web baseline and a native before matrix
(scratch only), the first native build on this Mac (prebuild 45 s, build 201 s; Gas SE, iPhone 17 Pro, iPhone 18 Pro
Max simulators), the shell spike (native tabs and native header go; formSheet not shown; Y-11), a stranger review of
d4214a1..257700f and runs 143-144 (S-103 to S-105, V-D52z), memos `ops/design/WIDGETS.md` (no-go for 2.0) and
`ops/design/RECAP.md`, and a design critique of the baselines (`ops/audits/ultracode-s1-baseline-critique.md`,
S-106 to S-109). Rounds: U1.1 test source reader (S-071), U1.2 demo scene and dev seed route (S-072), U1.3 flags at
run time with tester switches (S-073), U1.4 kit split and palette context (S-074, Today re-renders 405 -> 1 per
recordRecent), U1.5 the three data-loss fixes (S-075), U1.7 the Flowline primitives and a press state everywhere
(B-15, in progress), S-111 (from the end stranger review: no delete while Gas is locked; notes save on the background
and survive a refused save). U1.4 and U1.5 passed review only on an owner-approved retry (D-112). **Not applied:**
U1.6 text roles (S-110, critic: title caps make titles smaller than body text at accessibility sizes; GAS2-U16-1,
default a) and U1.8 native shell (Y-11 blocked: an iOS keyboard regression and three more must-fix items listed in
Y-11), so the session stopped at the round 5 boundary (program §4.7). Next: resume session 1 at round 5 (U1.8 with
the Y-11 fixes), then U1.6 with the owner's answer or default (a). Running log for the owner:
`ops/audits/ultracode-s1-needs-owner.md`. 1,688 -> 1,735 tests.
**Urgent owner item:** GAS2-HQ-2 (S-103): the repository is public and holds about 313 textbook Drive IDs since D-94.
**Simulator facts:** the app lock is on by default; on iOS 26.2 Face ID is enrolled and matched with
`xcrun simctl spawn <udid> notifyutil -p com.apple.BiometricKit.enrollmentChanged` (after `-s ... 1`) and
`com.apple.BiometricKit_Sim.pearl.match`; on iOS 27.2 that enrolment does not take (passcode prompt), so enrol through
the Simulator's Features menu. Each URL scheme asks "Open in Gas (dev)?" once per device. Start Metro with
`EAS_BUILD_PROFILE=development APP_VARIANT=development npx expo start --dev-client` so tester switches show. Scripts:
`scratch/ultracode/logs/{gate.sh,native-matrix.sh,native-check.sh}` (scratch, kept between sessions).

**Lessons (UltraCode session 1).** (1) A builder that returns questions stops the round workflow before review:
answer from DECISIONS or the program, then run the critic and reviewer on the same patch (scripts persisted under
the session's workflows folder). (2) Every review ran on the patch, not the claims: three of five units needed a fix
the builder's own checks missed (a palette provider no test guarded, a reverted note overwriting a dose line, a
fixed-size icon at the largest text). (3) Builders running in parallel need each other's file names in their brief;
U1.7 and U1.8 merged cleanly that way. (4) A raw "|" in a ledger cell (for example "demo|v1") silently shifts the
row; write "or". (5) The web gate cannot see iOS-only layout (keyboard offset under a native header, Dynamic Type
caps): every unit that moves chrome needs the simulator check before main moves.

**Run 146 (Claude, 17 Dec 2026): Y-05b batch 1 only (one milestone per session).** setup-lap-chole: nine checklist
items reworded to three lines at 393 px after re-reading Jaffe 6e 7.7 and Barash 9e ch 44 (d4214a1, nine Corrections
rows). Items over three lines on the page 11 -> 2; the capnothorax and CO₂ embolism items stay long and are listed
(GAS2-Y05B-1, default leave them). New helper `scripts/try-lines.js` measures candidate wordings in the rendered page
before any content change. Y-05b stays in progress: 1,841 - 9 = 1,832 items over three lines remain across the other
setups (last full measure run 145). Next: Y-05b batch 2, setup-cesarean (first in `curatedChecklists` order in
`expo/content/caseChecklists.ts`, not yet done; its items cite Jaffe 6e 8.3 and Chestnut 6e ch 26, so download both by
file ID), then TKA; one setup per session.

**Run 139, second half (Claude, 15 Dec 2026).** The owner allowed subagents. Worktree agents built rows and each was
reviewed and re-gated in the main tree before its commit (gate: check, e2e, export, 17 journeys, 13 browser audits,
a11y on 4 routes). Done: K-52, Z-02e, S-028 (curated labels; held-out 94%/92%), C-31, S-046, S-034, S-034a, S-034b,
S-047, S-048, the S-046 review fixes, the stage-row Log label, shift-audit repaired. In progress: C-28 (privacy policy
waits on C-19), K-53 (manual redirects; phone check TestFlight 328). Blocked: S-041 on GAS2-S041-1 (OR 21 → 18
controls). New owner items: GAS2-S041-1, GAS2-C31-1, GAS2-C28-1. New rows: S-034c, S-046a, K-53, C-31a. 682/962;
2.0 has 112 open rows. 1,430 tests.

**Run 139, third part (Claude, 15 Dec 2026).** Same worktree-agent pattern, each commit re-gated in the main tree.
Done: C-14 (request cap 60 per resident per UTC day in ai_hold, 40,000-byte body limit; not deployed, GAS2-C14-1),
S-034c (strip offers only where the board agrees: 13,882 -> 0 unsafe offers over 189,504 synthetic texts), S-046a
(owned-list entry points, /my-checklists measured), C-08b (stranger review of 2bbc663..374f754: usage rows kept with no
account link on deletion, migration 20261215120000). In progress: C-08 (Delete account built; waits on GAS2-C08-1 deploy
and a device check). New rows: S-034d, C-08a, C-08b. New owner items: GAS2-C14-1, GAS2-C08-1. Deploy order on gas-dev:
20261215100000 then case-build; 20261215120000 then delete-account. 687/965; 1,465 tests.

**Run 139, fourth part (Claude, 15 Dec 2026).** Done: S-034d (patient cue seen through staff words, 28,410 -> 0
unsafe over 132,132 synthetic texts), C-31a (eval calls hold against the daily ceiling, migration 20261215140000), S-034e
(review fixes incl. the S-034d address regression, release only on 4xx except 408/499), C-19a (About privacy text). In
progress: C-08a (busy label done; F4 waits on GAS2-C08A-1), C-19 (2.0 policy draft in ops/drafts; GAS2-C19-1), C-20
(offline review ops/audits/2026-12-15-backend-security-review.md), S-030 (recall 92%, precision 78% vs 90%; one cited
setup-list addition with a Corrections row). Blocked: B-23 (no support page; GAS2-C19-1), C-24a (GAS2-ZDR-1). Deploy
order on gas-dev: migrations 20261215100000, 20261215120000, 20261215140000, then case-build and delete-account.
691/972; 1,489 tests; pg-migration-check 41 ok lines.

**Run 139, fifth part (Claude, 15 Dec 2026): the owner's 22 answers (D-66 to D-84).** gas-dev deployed (migrations
20261215100000, 20261215120000, 20261215140000 and 20261215160000; delete-account v1; case-build v10; smoke test of
delete-account: GET 405, POST without or with a bad token 401). gas-prod read only (URL and publishable key, D-68).
eas.json: production on gas-prod, new testflight profile on gas-dev (D-80; its build line says gas-dev; never submitted
for review). Done: C-08a (D-71), C-24a (D-67), C-14a (six-argument ai_hold dropped), K-35 (calendar attending
suggestions, D-79), S-065 (dictation out of 2.0, D-82), S-041 (one Crisis chip, D-74; header Crisis keeps protocols 2
taps away), S-039 (Only this: 7 -> 6 taps, D-76), S-066 (checklists quality pass, D-83: 13 defects, tick in edit mode
181 -> 16 ms on 200 items), S-020 (D-77; enforced set 5, no other screen within budget), S-037 (D-75), S-008 (D-78:
View choice after the first content; setup 384 -> 288 px, topic 372 -> 276 px), S-067 (stranger review of
c53ab0b..8537126: a link could start Submit all without a tap, now refused unless the in-memory run matches; calendar
matcher false positives; consent v3 accepted under D-70; testflight build line; Submit all stall and focus). In
progress: S-058 (Submit and Submit all on the mock; live check D-31 waits until V2 is complete, D-73), L-27 and GAS2-PROD-2
(gas-prod empty), B-23 (support page written; live URL in App Store Connect at submission), C-21, C-24 (written ZDR),
C-28. New owner items: GAS2-SMTP-1 (custom SMTP, guide Step 0), GAS2-PROD-2. 1,548 tests; pg-migration-check 40 ok
lines over 9 migrations (three checks of the dropped overload replaced by checks 9 and 9b).

**Run 140 (Claude, 16 Dec 2026).** Studio rules v2 allow subagents (D-85; studio-hq 2c37a32). Done: S-030 (STOP-Bang
joins the tool row only on a sleep-apnea finding; third held-out set labelled first: recall 56/64, precision 56/62),
C-15 (no server function logs anything), C-08c (pg_cron purge of de-linked usage rows after their UTC day; applied on
gas-dev, job active), C-20a (supabase/config.toml pins verify_jwt), S-067b, S-068, S-069 (two stranger reviews), K-35a
(worktree: calendar suggestion on Capture, paste-plan, board), W-03e (carotid = major vessel, ACGME PR 4.4.c.4; Corrections
row). In progress: C-23 (worktree: server route table; escalation rule open; needs redeploy GAS2-C23-1), C-06a (store
serialised per key; lock kept until GAS2-C06A-1), L-14, L-23. New rows: S-030a, S-030b, S-067b, S-068, S-069, K-35b.
New owner items: GAS2-C23-1, GAS2-C06A-1, GAS2-ACGME-1. 712/982; 1,568 tests; pg-migration-check 45 ok over 10 migrations.
The environment now allows vparmar0312.github.io (live support and privacy pages).

**Run 135 (Claude).** S-006 (5eaba0d) rebuilt Today: capture bar, hero case card, filing strip, pace and week cards,
Repeat last (hold logs). Template shortcuts are on the Log tab (press and hold logs), My checklists and Room setup on
Plan, Airway and Recently opened in Library. Controls 11 and words 66 against 7 and 40: missed, because the budget
counts the tab bar (GAS2-S006-1); primaries 2 → 0. The owner asked for a calendar feed (QGenda, Amion, any iCal link)
and a 3D app icon: vision in `ops/v3/PLAN-INBOX/2026-12-13-claude-calendar-and-icon.md`, packets 027 and 028, rows
K-31 to K-40, questions GAS2-CAL-1/2 and GAS2-ICON-1/2. 639/927 done. Stopped before S-007: its control target
counts the tabs too, so it would be the second row in a row below target. Then the owner answered (D-61 to D-65):
the tab bar stays counted, the calendar feed without new modules is in 2.0 (K-31 to K-35, K-42), background refresh
and the rest are 3.0-1, the 2.0 build carries the new icon (concept A; the owner generates it from
`ops/design/icon/PROMPTS.md`). Built after that: S-044 (73adf81) and the calendar parser K-32 (68d520e; held-out
kind accuracy 49/50). 641/929 done. Next: K-34 connect screen and `services/scheduleFeed.ts`, K-35, then S-007
(record its control count against 7, D-61). S-045 waits on M-10.

**Run 139 (Claude, owner away, unattended loop).** GAS2-34 could not be done from the session: the Supabase tools
cannot change auth email templates and the token request for the Management API was declined (OWNER-REVIEW). Review
of run 138's last four commits found one bug, fixed as S-061 (Back from Preferences on /or/tools). Then S-055 done
(e3bc887: Favorites strip at the foot of Today, Save favorite on tool pages), which finished S-056 (pin), and S-054
in two units (d89f8ac and the next: Add to case on library, drug, tool, Labs, ABG and Anticoagulation pages while a
case is open). S-054 still lacks partial checklist copy and a dose into the notes. Review of the three: clean. Then
S-059 done (32eaf51, the ACGME notice on Progress folded) and S-008 in six units: content hash over every clinical
string (4acac99), favourite star and note icon in the page header (8776907, 15fb794), block images first, drug pages
open on the dose (9bad61c), tier budgets in `npm run readability`, and Quick sections after the first closed to a
one-line glance (this run's last commit; In-depth opens every section). S-008 stays open: GAS2-S008-1 (the 160 px
target cannot be met under a title, alias and badge), section state per page type, number chips. Lesson: the gate's
design-tokens test caught an off-scale font size (14) in the new Panel glance; use the scale (13 footnote). Then
S-054 units 3 and 4 (01892ef, eeb0ee6): dose line into the case notes, a setup checklist in part to My checklists
or onto the open case. S-054 still lacks a lab reading and adding from the case page. Review: clean apart from a third
filled button on setup pages (made secondary; the two older ones are row S-062). Then S-062 done (89d46ea, setup
pages' favourite to the header star; filled buttons 2 → 1) and S-009 in two units (d362348: one crisis list on the OR
tab; then typography roles `textRoles` on the six v1 screens, text styles 7–12 → 3–7 per screen, no text changed).
Lesson: `tests/v1-text-size.test.ts` pinned the 11 px tab exception; removing an exception means making the test
stricter in the same commit, never looser.
Then S-009 done: one Tools list (86b2012), the 04 §3 page frame on the four v1 tool screens (684cf8c,
`features/V1Frame.tsx`: title in the page, bar title on scroll; crisis screens keep the bar title so no protocol
moves down) and tabular figures on v1 computed values (c1475b7). Boxed NumberChip components on v1 results were
not built (reasons in the S-009 row). Lesson: a new in-page title is one more text style; check the ≤ 7 budget
after any frame change (calculators went to 8 until its results took the numeral role).
Then S-054 done (78f9c2f ABG values to the case notes; bbc07fa Add from the Library on the case page) and S-008
unit 7 (c86b8f4, section state per page type, `content/sectionState.ts`, a 26th store). Lesson: a line copied
from a worksheet into the notes must pass the worksheet's own input reader (`numberInput`), or the notes can hold a
value the worksheet would refuse.
Then S-008 unit 8 (d45bc60; S-008 now waits only on GAS2-S008-1) and S-010 units 1–2 (6bf0296 feedback row,
f4a680e depth from the training answer, `caseDepthFrom`). Lesson: when one setting can be changed from two places
(the training card and Preferences), grep for every writer before calling the rule done.

**Run 138 (Claude, owner away, unattended loop).** S-052 done (a1dab35): swipe right edits, swipe left deletes with
Undo, on case to-do items; shared `components/flow/SwipeRow.tsx` on PanResponder, because ReanimatedSwipeable undoes
B-06i and blanked the page. Y-11c done (7c897a5): the same swipe on Log history rows (Repeat, Delete with Undo; tap
twins on each row). S-007 Log sheet (08dcdfe): ASA, age, type first; count line pinned by Save. `scripts/swipe-check.js
expo/dist` drives the swipes with touch input (11/11). Review of the three commits: axe 0, small targets 0, contrast 0
on /log, /catalogue and the dynamic states (Edit list, editing, Undo, Log sheet; light and dark); one misplaced doc
comment fixed. Lesson: a desktop mouse drag selects text in the web preview, so test swipes with CDP touch events, and
scroll the item into view first (the case page's sticky bar covers the bottom).
Then S-057 (7250bac) Preferences in five folds, S-049 (53e4f7c) a Preferences gear on every tab root, S-060
(3489a0c) the Edit list label fix (case-stage audit had been failing since 1fbd91f; see Lessons), and S-056 in
progress (OR tab compact; pin waits on S-055's Today dock). Stopped on "pushed with a failing check". Next: S-055,
then finish S-056, S-054, S-059, K-34/K-35.

**Run 137 (Claude).** The owner dictated a walk-through of the build from main. Every point is a row: S-050 to S-059
(new), or the existing S-046–S-049, K-34, Y-11c, S-010, D-26/W-10 and W-08a. The three AI levels are in the 3.0 plan
inbox (`ops/v3/PLAN-INBOX/2026-12-13-claude-ai-levels.md`). Built: S-050 collapse fix (969f378, the Rail's percentage
height), S-051 sources behind ⓘ (43fe6f6), S-053 collapsible case blocks (6f6a314, 4,769 → 3,024 px), S-052 edit, delete with Undo and hold-to-edit (1fbd91f; swipe still to build). Sign-in is not
an app bug: the gas-dev email templates still send a link (GAS2-34, owner dashboard step, no build). Questions:
GAS2-AI-1, GAS2-DICT-1, GAS2-FILE-1. iPhone checks 288–290. Lesson: node tests cannot import a React Native component
file; put the logic they test in `content/`.

**Run 136 (Claude).** The owner's TestFlight build was 543a38f (run 121): the Mac copy at ~/Developer was 150 commits
behind with local edits to three expo files. Commands to stash them and build from main are in the run 136 final
message and `ops/guides/TESTFLIGHT-LOOP.md`. Feedback became rows B-14b, S-046 to S-049, K-43, K-44 and packet 029;
the roadmap answer is `ops/guides/V2-TO-V3.md`. Then S-007 (packet 007), five units in `expo/features/log/`:
count line in the save toast, Repeat last × N (one cycling control, batch Undo), one-tap To finish chips, Cases ·
Progress segments with a ⋯ menu, and the day wrap-up. The packet's "Status" and "Issues found" list each acceptance
test; the fold is 11 controls and 75 words (targets 7 and 40 missed, one filled button met). Left in S-007: swipe
(Y-11c), the 04 §5.6 Log sheet, count line on the detailed form and Siri paths. Lesson: source-text tests
(reduced-motion, onboarding B-18a) match literal JSX; keep the matched form and change the code around it.

**Run 134.** Start with the [audit record](audits/run-134.md). S-002 awaits an iPhone. S-003
(8e6f7e1, 0ec55f6) replaced four starting screens with Capture. More options keeps the detailed
workflows reachable. S-004 (54d0f66, db5b4ff) added case stages, a pinned action, a shared OR view
and remembered dismissals. S-005 (2d5ab8b) checks missing fields at the time the record is actually written.
Keep the existing confirmation tap for multiple anesthesia techniques. See [device checks
284–286](TESTFLIGHT-REVIEW.md). The owner has already resolved FR1–6 in D-59 and D-60.

**End of run 134.** 638/914 done, 114 still open for 2.0. S-004 and S-005 both missed
acceptance targets. Stop before S-006. 308f52b fixed the Today search name found after onboarding.
The case has 12 controls against seven and OR has 20 against ten (S-041). Capture no longer
shows the damaged-board warning at entry (S-042). No raw damaged keys changed in the state sweep.

**Released and deployed:**
- App Store v1.0.0 (root-level source at commit e2ff2c7, content in `expo/content/appstore/`). TestFlight carries Gas 2.0
  from `expo/` (EAS `production` profile; the owner built and uploaded the 119th run's `main` on 11 Dec 2026).
- The last reported gas-dev deployment was v8. This run did not query or deploy a backend. The repository contains
  prompt `case-build-2026-12-12d`. The owner checks the actual deployment with [the Mac guide](guides/TESTFLIGHT-LOOP.md).
  The EAS production profile inherits gas-dev (L-27). Verify the target independently before a public release.
  No build was uploaded and gas-prod was untouched.

**Earlier intake.** Run 133 produced the [packet index](v3/fable/BUILD-PACKETS/INDEX.md).
Use PLAN §5 and the live ledger for order. The older review pack is a baseline.

**Where the work is after run 131**

- Started at 2c7c0a1. No later Claude commits, open PRs or feedback at pickup. [Run 131](audits/run-131.md)
  covers the interruption and list checks. No clinical or arithmetic changes. See [281–283](TESTFLIGHT-REVIEW.md).
- D-31f/g/h. ad7a424 saves the tap before dispatch. 8562ff0 connects filing, history, preparation and weekly review.
  09d9cde rejects ambiguous tables, numbers and dates. D-31i keeps pending labels together at 375 px. A pending tap uses the existing submitted state with
  optional `awaitingReply`. Never replay it or treat a missing row as proof the page did nothing.
- D-28a remains open. The mock exercises reconciliation logic, but ReconcileView and importRow have no user path.
  Verify the real list before enabling import. C-10 and the [V3 study](v3/ROADMAP.md) include stale backups
  and multiple devices. Today's recovery evidence is local to one store.

**Run 130**

- Started at fe2e5dc. No later Claude commits, open PRs or feedback at pickup. No clinical edits or calculation changes.
  [Run 130 verification](audits/run-130.md) covers first-log typing, rapid taps, Today shortcuts, cancellation, route
  focus and atlas files. The new [device checks 276–280](TESTFLIGHT-REVIEW.md) start offline with synthetic data.
- Use real keystrokes in either order when checking Site and Attending. Pasting hides an input that unmounts
  mid-word. Repeat the same Today action twice without a reload. Test plain Log after cancellation. Detailed log
  opens the month form. Verify a single saved case after competing starts. Keep the focus guard around navigation.
- Run 130 continued after af40a57. See 2b3c107 and the [overnight replay](../scripts/overnight-audit.js).
  Fresh log actions read the local day at the tap. Keep an in-progress preparation or board tied to its
  selected date. Relative labels can change across midnight. Do not migrate older records automatically.
- CaseEditorSheet has explicit heights. Keep unsaved draft data in the parent while GuardedModal is hidden.
  Check [the image policy](design/IMAGE-POLICY.md) before adding new atlas art. The 80 assets are unchanged.
  [V3 planning](v3/ROADMAP.md) uses this replay to distinguish redelivery from deliberate repeat. No V3 approval assumed.

**Run 129 context**

- Codex reviewed Claude through b5cdf27 against ac45d19. No competing GitHub work or open feedback was found at pickup.
  No clinical content or arithmetic changed in run 129. Keep the run 128 corrections on the TestFlight and faculty list.
- Log a case once, move a reviewed board entry to Plan, finish missing fields in preparation and resume submitted cases
  at list confirmation. The submitted date survives later edits. Older pending receipts lack that date and use the local date.
  Changes after form review require a new comparison. See the [verification record](audits/run-129.md).
  Read [TestFlight checks 265–275](TESTFLIGHT-REVIEW.md) for the device pass. Check 246 for Face ID
  and 247–264 for earlier work if those builds were skipped. The live ACGME form remains unverified (D-31).
- The case builder retires stale retries and shows version details behind About this result. [E-24](evals/accuracy.md)
  distinguishes measured synthetic rules from the deployed model. No live model request or saved replay was used.
- The atlas keeps label strength and orientation through zoom. [Image inventory](audits/atlas.tsv) records 80 files.
  [Welcome study](design/welcome-study.html) is standalone and offline. [V3 roadmap](v3/ROADMAP.md) includes five
  proposals and V2 experiments. No production tour or new image rights assumed.

- Run 128: V-D52 split into V-D52a–m (D-19). Done: V-D52a (drug checks: lipid 2–3 min, TXA 8 h infusion, idarucizumab, MH calcium), V-D52b (LAST ventilation goal, midazolam increments), V-D52c (VAE monitor, needle site, ephedrine; DAS 3 + 1 and weight-based heparin kept), V-D52k (dexamethasone max 10 mg; magnesium kept), V-D52l (Sources panel on every v1 crisis screen, `content/crisisV1Sources.ts`). Nine Corrections rows. Open: V-D52d–i, V-D52j and V-D52m (both need the research environment).
- Run 127: V-calc-b (v1 EBV card names the neonatal bands: under 1 yr 80, term 85, premature 95; arithmetic unchanged; D-52 with Bauer 1993 and Hilberath 2015), V-calc pediatric defibrillation and epinephrine (v1 matches the 2025 AHA/AAP PALS algorithm; labels add epinephrine max 1 mg and later shocks up to 10 J/kg or adult dose, not applied, D-14), M-03a done (adult airway page and sheet from M&M 7e Tables 19-3 and 19-5; 13 cheat sheets). Three Corrections rows. Phase V is 101/102: only V-D52 (the umbrella of D-52 rulings) is open.
- Run 126: J-K24a (daily sodium cap), J-K51 (antibiotic prophylaxis page from the ASHP 2013 tables in Stoelting 6e ch 41), J-K51a (35 Jaffe pediatric cefazolin doses 25 → 30 mg/kg, two adult 1–2 g → 2 g, D-52), V-calc antibiotic (v1 clindamycin 600 → 900 mg, gentamicin 1.5 → 5 mg/kg), M-03a 3 of 4 cheat sheets (antibiotics and pediatric airway added; adult airway equipment left). Four Corrections rows. The case-build prompt did not change (still 12d to deploy).

**Next work**

Resume **S-004** under PLAN §5 after the owner reviews the two missed packet targets. S-002
needs an iPhone. Start with S-037 and the measured 12 controls against seven. Never raise the
budget. Keep S-028, S-030, S-039 and the separate OR budget in S-041 visible. S-006 Today is the first untouched packet.
Run the route audits and the stateful case check. Static empty screens miss the checked-item state and Today’s populated batch control (S-040).

**Device and release work carried forward**

1. B-15 remains in progress with Y-11b. The information and editor sheets are in the catalogue. Test Start a case and
   Quick Log on iPhone. Compare explicit heights with native detents, including keyboard, dismissal, scrolling,
   VoiceOver, gloves, Crisis and the switcher. Protect unsaved drafts if changing presentation.
2. Verify W-11, D-22b and D-31 with a consenting resident on device. Use ordinary filing only.
   The pre-dispatch receipt can exist even if the page never received a tap. Check the actual list first.
   Exercise forced interruptions and malformed lists only on the synthetic mock.
3. Without a phone, use the mock filing fixtures and offline recovery tests. X-13 needs the Mac audit. E-23a needs
   matching deployment evidence. J-K01 and E-19 are already covered. J-K30c needs the current guideline. V-D52d–i,
   j and m remain open. Preserve clinical material unless the owner explicitly authorizes sourced changes.
4. Treat J-K33a and X-10 as pending decisions. Continue V2 before implementing V3. See [owner review](OWNER-REVIEW.md).

**Run 141 (Claude, 16 Dec 2026).** Four subagents built in scratch copies and delivered patches; each was reviewed,
gated and committed here. Done: K-35b ("Lee, Do" is a name), P-09 (ADR-006; rows P-09a-f), S-010 (Account entry only
on a build that can sign in; closes W-12 and Y-18 as rescoped), P-09f (accuracy report regenerated and locked to its
generator), L-10 (ops/release/APP-REVIEW-NOTES.md), L-07 (ops/release/SECURITY-PRIVACY-CHECKLIST.md), J-NEURAXIAL
(Library guide generated from the anticoagulation table, ASRA 5th ed. with pages), S-030a/b (Jaffe-cited setup lists,
adult scores off a child's case, morbid obesity answers STOP-Bang BMI; 4 Corrections rows; the cesarean swap held back
so no floor drops, GAS2-S030-1), C-23 (escalation to Sonnet after two schema failures; review F1 fixed), E-10, E-12
(rule-id test), S-030d (board procedure words). Stranger review of 428a616..4ccf2cb plus the C-23 patch: 0 important,
4 minor, 3 fixed, 1 an owner cost note (GAS2-C23-2). New rows: L-07a, L-07b, L-10a, J-NEURAXIALa, S-030c, C-23b. New
owner items: GAS2-S030-1, GAS2-C23-2. 727/995; 1,595 tests; pg-migration-check 45 ok over 10 migrations.

**Run 142 (Claude, 16 Dec 2026, owner away).** Branch `claude/charming-ptolemy-td03z1`, main fast-forwarded with each
push. Done: P-09b (machine-readable eval records in `ops/evals/results/`, `npm run eval:results` and `eval:compare`; a
test locks the records to today's rules), L-10a (sources on the three clinical pages that had none, from M&M 7e ch 21
and ch 51 read this run; shown on the screens users reach), R-2026-12 (December competitor read; 3.0 ideas in
`ops/v3/PLAN-INBOX/2026-12-16-claude-monthly-read-december.md`), R-2026-12c. Blocked: K-31 (GAS2-K31-1, help-page hosts
not on the network list), R-2026-12a (GAS2-R12-1), R-2026-12b (GAS2-ACGME-1). New row L-10b. Then D-52 rulings: V-D52d and V-D52e (cited textbook cards under the v1 Local, MAC, Drip, Fluids and Blood results;
no v1 number changed; `expo/content/calculatorViewsV1.ts`), V-D52f split into f1-f9 with f2's sugammadex dose corrected
(Barash 9e ch 21, two Cochrane reviews). Blocked on sources this environment cannot read: V-D52n (WHO BMI table,
GAS2-VD52-1), V-D52f4 and f9 (product labels, GINA). Later: V-D52f7 and V-D52p done, V-D52f8 in progress (ketamine and
gabapentin views done; ketorolac and acetaminophen need labels), V-D52q done; V-D52f1 and f3 in progress (views done; the
not-verified lists, an epinephrine-bolus source and the AHA text remain). Lesson (corrected later in the run): a 2.0 drug-N page shows a v1 field only
where the label has no fact for that section (`expo/features/DrugDetail.tsx:152-158`), and collapsed sections are not in
the page text until opened, so a 'Gas follows' note may say 'this page' only for a value seen on the rendered page. Then V-D52f6, V-D52g and V-D52h done (Barash 9e ch 18 and M&M 7e ch 48 read). Lesson: PubMed abstracts rarely carry label maximums or guideline
dose tables; check for an abstract before planning a ruling on it. See RUNLOG for the rest.
Last part: V-D52m and V-D52i marked blocked (research environment; program practice). 'Gas follows' views from
PubMed and Barash 9e ch 21 (read from Drive): amiodarone half-life (f5), neostigmine 50 mcg/kg ceiling and vecuronium
25-50 min (f2), etomidate adrenal suppression 12 h or more, pediatric propofol, hydromorphone about 6 times morphine
and methadone half-life 5-130 h (f1). No v1 value changed; TESTFLIGHT-REVIEW 349-353. Two stranger reviews, wording
fixes only. The run stopped on its own rule: the propofol note and its ledger entry said drug-1 shows the v1 pediatric
dose, which had been read from code and was false on the rendered page; fixed and guarded by a test. 739/1012;
1,633 tests.

**Run 143 (Claude, 16 Dec 2026, research environment).** Branch `claude/gallant-turing-am44sl`. The owner approved the sugammadex values and asked for sourced drug values with a quiet citation (D-86). Read 15 FDA labels on DailyMed, the AHA 2025 adult algorithm sheets (Drive), GINA 2026 and the WHO BMI classes. 9a632e6: 19 v1 drug values replaced, each a Corrections row (flumazenil, neostigmine, etomidate, methadone, amiodarone, meperidine, gabapentin, succinylcholine IM, esmolol, clevidipine, acetaminophen IV, ketorolac, protamine, atropine, adenosine, vasopressin, albuterol, ipratropium pediatric); a one-line source under every dose on the v1 Drug reference and every drug page (`expo/content/citeLabel.ts`, `Source.short`, `DrugCheck.doseSources`). Unchanged after the label: propofol pediatric, nitroprusside max, metoclopramide rate. Done: V-D52f2, f4, f5, f8, f9, n, r. In progress: V-D52f, f1, f3, j. New rows: V-D52s (crisis High spinal atropine vs AHA), V-D52t (naloxone neonatal dose vs label), V-D52u (label sweep of the 44 drugs still "Checked against"). New owner items GAS2-VD52-2 (AHA Part 9 PDF to Drive), GAS2-D86-1 (attending review of item 355). 746/1016; 1,636 tests.

**Run 144 (Claude, 16 Dec 2026).** Branch `claude/awesome-einstein-imbnfy`; main fast-forwarded with each unit. The
owner answered five items: accept all 19 corrections (GAS2-D86-1), the AHA Part 9 PDF is in Drive (GAS2-VD52-2),
case-build redeployed (GAS2-C23-1), calculator rulings to follow current guidelines (D-89) and Progress should match
what ACGME will show after filing (D-88). Done: R-2026-12a (Progress counts only cases that could be filed, with a
line naming what is missing), V-D52d/V-D52o (MAC-BAR corrected to 1.5 x MAC for all three agents; nitroglycerin
printed range 0.5-5; sevoflurane MAC 2.0% kept), V-D52j and V-D52f3 (bicarbonate from the FDA label; the Drive copy of
AHA Part 9 is a web print whose recommendation tables and figures carry no text, so the numbered bicarbonate
recommendation is still listed as not verified), V-D52t (naloxone neonatal dose corrected: the label starts a neonate
at 0.01 mg/kg, not 0.1), V-D52s (high-spinal atropine read again in Gaba 3e Event 91: v1 stands) and
E-03f (the de-identifier's date-of-birth cue matched any word starting with "dob", so a pasted plan lost "dobutamine";
library false positives 82 -> 60 spans, golden set unchanged at 252/252). Also done: V-D52v and V-D52w (fentanyl, sufentanil and morphine labels re-read in the main tree; the subagent's
findings held; morphine's intrathecal line and contraindications corrected). Done: V-D52u, the label sweep,
all 44 drugs (opioids in two units, hemostatics and methadone, the last antiemetics and electrolytes, relaxants, vasoactives in two units, antiemetics, sedatives, volatiles); 46 Corrections rows
this run (MAC-BAR, nitroglycerin range, naloxone pediatric line, droperidol ECG note, 8 volatile fields, 11 sedative
fields, 11 vasoactive fields, 2 morphine fields, 6 hemostatic and methadone fields, 4 scopolamine and dexamethasone fields). New rows: V-D52v, V-D52w (closed this run), V-D52x (Gaba's
epinephrine 10-100 mcg for profound bradycardia before arrest, needs an attending) and E-03f. New owner items:
GAS2-VD52-3, GAS2-C23-3 (the case-build function needs one more deploy for the de-identifier fix).
Then, on the owner's word, S-007: the older-log notice became a one-time banner (/log words above the fold 76 → 60,
filled buttons 2 → 1) and the count line now follows all 8 ACGME log paths (was 3). Review items 356-381. 758/1023; 1,660 tests.
Then, unattended on the owner's word ("build everything not contingent on my feedback"): sign-in diagnosed (gas-dev has
no SMTP sender; guide Step 0 rewritten; C-32 blocked on GAS2-SMTP-1); V-D52u closed with the methadone, hemostatic and
last units (46 Corrections rows in all) and V-D52f1 settled etomidate's pediatric line; Y-03g taglines; S-007 fold
(first-use 51 → 39 words); S-004 chips show a result when the case supplies every input, open in place, and take
model-suggested tools as rank 5; L-17 listing record and L-17a 2.0 listing draft; L-11 App Review dry run (5.2.2 risk,
GAS2-L11-1); L-07a store builds drop the dev network prompt and push entitlement; L-07b npm audit fix (needs the same
TestFlight build); C-25 and E-33 closed; L-25b, C-19 and C-20 evidence from the management API and a prebuild.
Review items 356-383. 764/1027; 1,669 tests (after the stranger review: E-03g and Y-03h). New row V-D52y and owner item GAS2-VD52-4 (calcium chloride's arrest dose, needs an attending). Sign-in email: gas-dev has no custom SMTP sender saved, so its templates cannot change (C-32 blocked; guide Step 0 rewritten).

**Run 145 (Claude, 16–17 Dec 2026, owner away).** Branch `claude/kind-davinci-8p5ff2`; main fast-forwarded with each
push. Y-05a unit 1 (52aaec0): setup checklist items are flat rows inside their section, so items over three lines at
393 px fell 2,440 -> 1,841 of 11,499 with no word changed; the three-line target is still missed and the rest is
owner question GAS2-Y05A-1. S-004 (27f4568 and the review fix): tool chips on 92 setup checklist lines, authored from
123 hand labels (`expo/content/itemTools.ts`, `expo/tests/fixtures/item-tool-labels.json`), opening the calculator in
the case's sheet; `scripts/item-tools-check.js` 21/21. M-12 (0fce184 labels, 71ff4a1 rule and page): a glance under
each case setup's title with position and blood loss cut verbatim from its own text (421 of 457 setups), judged on
hand labels committed first. A third blind set (25 unseen setups) missed 95% precision on all three fields
(position 17/23: setups with several approaches; duration 16/17; blood loss 14/15), so the glance is off the page
(`SHOWN` empty) and GAS2-M12-1 asks the owner how to treat several approaches. **The run stopped there:** M-12 was
the second row in a row below target (Y-05a missed too, earlier). See RUNLOG for the rest.
**Run 145, after the owner's answer (17 Dec).** D-90 (GAS2-M12-1 option a): a setup shows a position only when its
text gives one position for the whole operation. Position labels were relabelled under D-90 first, the rule changed, and a
fresh blind set of 40 (position only) scored precision 23/23, recall 23/27 (targets 95% and 80%: met). The position chip is
back on 277 of 457 setup pages; time and blood loss stay off. 1,685 tests.
D-91 (GAS2-Y05A-1 option c): Quick lines on library pages show three lines with a More (`expo/features/QuickLine.tsx`);
Quick lines over three visible lines 525 → 0 outside drug pages, whose 47 dose lines stay whole (GAS2-D91-1). The
checklist half is row Y-05b: reword in sourced batches, one setup page per commit, with the textbook open. 1,688 tests.
**18 Dec 2026 (same session, owner's TestFlight pass).** Build uploaded. Sign-in still sent a link: the owner had saved
the Gmail SMTP sender, but no session had written the templates; this session PATCHed gas-dev's Magic Link and Confirm
signup templates to `{{ .Token }}` and read them back (C-32 in progress until a code arrives on the phone). The owner's
case-build redeploy did not land: gas-dev still runs v11 (16 Dec 17:56 UTC), older than the de-identifier fixes
(GAS2-C23-3). D-92: App Review 5.2.2 resolved by the owner; business and store-readiness items now go to
`ops/CONSIDERATIONS.md`, not the roadmap. D-93: attending rulings go to the "Final attending review" in
`ops/TESTFLIGHT-REVIEW.md` (items 388-390); V-D52x and V-D52y wait there.
**D-94 (18 Dec 2026): studio-hq retired.** Its knowledge, standards and plugin marketplace now live here (`ops/knowledge/anesthesia/`, `ops/standards/`, `.claude-plugin/`); AGENTS.md Part 2 is the only copy of the rules. Work in this repository only. The owner's two GitHub steps: GAS2-HQ-1.
**18 Dec 2026: case-build v12 on gas-dev** (02:46 UTC), deployed by the session; the downloaded source matches `main` (index.ts and _shared/deidentify.ts identical), verify_jwt false as config.toml pins. GAS2-C23-3 closed. How, from a cloud session: `npm i supabase@2` in the scratchpad, then `SUPABASE_ACCESS_TOKEN=sbp_<40 zeros> supabase functions deploy case-build --project-ref ahcrfvhhxblbvpfqkjov --use-api --no-verify-jwt` (the proxy supplies the real token; gas-dev only).

## 3. Starting checks (expected 2026-12-31 UTC, at the end of C3)

`cd expo && npm ci` also mends expo-router (S-900); it prints "S-900 put right" or "already put right".

**At the end of C3** (gates `scratch/ultracode/c3/gate/r19-legacy` and `r19-reanimated`, GREEN 13 of 13 each at e7eed67e; one gate about 14 minutes on a quiet Mac): tests 4,925 of
4,925; typecheck and lint 0; content check valid; e2e 208 of 208; journeys 20 OK, 0 stopped; axe 0 on 28 routes; swipe checks 48 of 48; unit-wrap-check 32 screens,
278 doses, 0 misses. The other engine: `scripts/gate.sh <checkout> <out dir> reanimated`, with `GATE_PORT_BASE=8411` beside another server. Not in the gate and run by hand after a change
of presses: `second-tap-check.js`, `bug-bash-taps-check.js` (S-922). The END browser scripts of C2 were not all run again at the end of C3.


**At the end of C2** (gate `scratch/ultracode/c2/gate/r7/summary.txt`, GREEN 13 of 13 at febc7f05): tests 4,492 of 4,492; typecheck and
lint 0; e2e 208 of 208; surface budget lines unchanged since round 3 (Today 12/57, Plan 9/34, OR 14/32, Log 15/55, Library 11/27).
END browser scripts on the same commit (`scratch/ultracode/c2/end-r7/rc.txt`), all finished: exit 1 only in the five
known runs (crisis-large-text default and fold; `--words all` on /or/crisis/mh 30 of 261, /library/setup-lap-chole 24 of 504, /catalogue 2 of
1,034), each with the same output as before; case-stage timed out once under load and passed twice after, once alone. Contrast 112 readings, 0
failures; line-audit 4,669 over two lines on 571 pages; safety-net 28 of 28; de-identification 0 missed, 0 false; perf Log with
1,000 cases 1,146 ms, Plan 569. `par.sh`, `more.sh` and `one.sh` in that folder run the set in lanes, about 15 minutes where one
at a time took 80; perf runs alone at the end. Native: Release builds of this version and of `main` side by side on
three simulators (`scratch/ultracode/c2/release`), tab labels whole in 30 of 30 true cold starts. CI is still red on `main` (S-826).

**At the end of C2 round 3** (gate `scratch/ultracode/c2/gate/r3b/summary.txt`, GREEN 13 of 13 at 010eae80): tests 4,346 of
4,346; typecheck and lint 0; surface budget 0 enforced failures, unchanged numbers (Today 12/57, Plan 9/34, OR 14/32, Log 15/55, Library 11/27). END browser scripts on the export of
8895d5e3 (`scratch/ultracode/c2/end-r3/rc.txt`, `rc2.txt`): all finished; exit 1 only in the five known runs
(crisis-large-text default and fold, `--words all` on /or/crisis/mh 30 of 261, /library/setup-lap-chole 24 of 504, /catalogue now 2 of 1,021).
line-audit 4,669 over two lines on 571 pages, as in round 2; safety-net 28 of 28; de-identification 0 missed, 0 false; perf Today 562 ms,
Plan 644. Contrast on an export of 976ae9bb: 56 of 56 screens without a failure in both palettes; the lowest is 4.64:1 (teal on
`secondaryFill`, floor 4.5; was 5.16) and 7.07:1. A copy of `run.sh` needs its `contrast/` folder made first, or it skips both audits silently.
New: `capsule-check.js` sees 141 capsules, 0 on two lines, 4 docked buttons, 0 on two lines, 0 of 3 placeholders cut; `notice-count.js` says the same amber notices, words and order on every route of the exports of rounds 2 and 3 (run it with `NODE_PATH=expo/node_modules`). Native:
`scratch/ultracode/c2/native/r3f` (SE and Pro 16 routes, Pro Max 12; light and dark, default and largest text), glove mode on the SE by hand.
**Pro Max unlock:** set the simulated enrolment again just before (`notifyutil -s` then `-p com.apple.BiometricKit.enrollmentChanged`),
start the match loop, then tap Unlock; if the passcode sheet comes, close it and repeat.

**At the end of C2 round 2** (gate `scratch/ultracode/c2/gate/r2b/summary.txt`, GREEN 13 of 13 at a6cc88c8): tests 4,298 of
4,298 (also after the small-window fix that came later, with typecheck and lint 0; the gate was not run again on it, round 3's
is); surface budget 0 enforced failures, unchanged numbers (Today 12/57, Plan 9/34, OR 14/32, Log 15/55, Library 11/27).
END browser scripts on the export of 2e0cc8dd (`scratch/ultracode/c2/end-r2/rc.txt`): the known exit-1 runs of round 1 and no
other; perf, evals, probe, safety-net, quick-lines and line-audit were not finished when this was written and run in round 3.
Native: `scratch/ultracode/c2/native/r2` (204 pictures, SE, Pro, Pro Max) and `r2empty` (48, SE and Pro).

**At the end of C2 round 1** (gate `scratch/ultracode/c2/gate/r1e/summary.txt`, GREEN 13 of 13 at 7cfe1650, about 13 minutes;
"with uncommitted changes" there is `ops/` only): tests 4,257 of 4,257; e2e 208 of 208; journeys 19 OK, 0 stopped; surface
budget 0 enforced failures (Today 12 controls and 57 words, Plan 9/34, OR 14/32, Log 15/55, Library 11/27); `python3 -B
scripts/test_testflight.py` 28 OK; `python3 scripts/ledger.py check` 0; `python3 scripts/finish_line.py`: 415 open 2.0
rows, 25 in 2.1. END browser scripts, all of them on the export of 943b2c48 (`scratch/ultracode/c2/end`),
and 40 layout, crisis, offline and tap runs again on 7cfe1650 (`scratch/ultracode/c2/end3/rc.txt`): the same results. Pictures of
the two exports: 86 of 88 identical to the pixel; the two of preflight differ by the start time printed on them.
**Exit 1, known, unchanged:** `crisis-large-text-check.js` default and `--check fold`; `dynamic-type-check.js --words all` on
/or/crisis/mh (30 of 261), /catalogue (6 of 787, was 13 of 763) and /library/setup-lap-chole (24 of 504). **Fixed since C1
(S-864):** `s7-dose-jump-check.js` exit 0, 231 ok; `line-audit.js` 57 of 13,588 not found, each explained: 28 drug summaries
drawn inside a longer line ("Brand · Category"), 23 drawn in pieces (21 dose blocks split into a row for each use, and
two caution blocks of drug-28), 6 drawn in other words (drug-1, anticoag, labs, abg: S-867; no caution or number is missing).
unit-wrap-check: 32 screens, 278 doses, 0 misses, 5 near, 95 exempt. Perf on a loaded Mac, record only: Today 557 ms, Log
586/1064/749, Plan 559. Native: 144 pictures of three simulators at 943b2c48 in `scratch/ultracode/c2/native/r1/`, and the
text-size pairs in `sw-after/`, `sw-se/`, `sw-pm/` beside it (`switch.sh`, `diff.py`). Pro Max: start the simulated Face ID match
in a loop before Unlock is tapped; one late match brings the passcode sheet, which proves nothing. CI "Verify app" is still
red on `main` (S-826). Not run: pg-migration-check, kill-test.py, any phone check.

**At the C1 end** (gate `scratch/ultracode/c1/gate/r5/summary.txt`, GREEN 13 of 13 at 6cb5dc20, `bash scripts/gate.sh . <out dir>`):
tests 4,231 of 4,231; e2e 208 of 208; journeys 19 OK, 0 stopped; flow-audit 44 of 44; surface budget 0 enforced
failures (6 within, 8 over), also `--ax5`; unit-wrap-check exit 0 (32 screens, 278 doses, 0 misses, 5 near, 95 exempt);
`python3 -B scripts/test_testflight.py` 28 OK; `python3 scripts/ledger.py check` 0. END browser scripts
(`scratch/ultracode/c1/end/summary.txt`, own export, one at a time on a busy Mac): all exit 0 with the numbers below
except these. **Exit 1, known:** `crisis-large-text-check.js` default and `--check fold`; `dynamic-type-check.js
--words all` on /or/crisis/mh (30 of 261 words split), /catalogue (13 of 763) and /library/setup-lap-chole (24 of 504).
**Exit 1, stale script, not the app (S-864):** `s7-dose-jump-check.js` 225 ok, 3 FAIL at AX5. **Exit 0 with a number
that needs the script fixed (S-864):** `line-audit.js` 2,292 of 13,588 not found (U+2060 in drawn ranges). Counts
that moved up with no failure: item-tools 40/40, checklists 47/47, add-to-case 34/34, second-tap 11 of 11, file-screen
28/28, readability 665 pages and 13,588 blocks, contrast 3,520 text elements with minimum 5.16 standard and 7.07
increased, quick-lines 74 drug lines kept whole and 5 not found, style-inventory 8 sizes and 3 weights (600, 400, 700),
eval:plans rules-2026-12-24a 51/52 and 52/52, eval:deid 252/252 with 0 false positives, safety-net 28/28. Perf on a
loaded Mac, record only: Today 639 ms, Log 593/1068/1083, Plan 567. Native matrix: 63 pictures plus 42 extra in
`scratch/ultracode/c1/native/end/`, reading in `end-critic.md` beside it. For Metro with the development client set
`APP_VARIANT=development EAS_BUILD_PROFILE=development`; on the Pro Max tap Unlock before the biometric match. CI
"Verify app" is still red on `main` (S-826). Not run: pg-migration-check, kill-test.py, any phone check.

**At the C0b end** (gate `scratch/ultracode/c0b/gate/end/summary.txt`, run on 9733d112 plus documentation edits, GREEN
13 of 13, `bash scripts/gate.sh . <out dir>`, about 12 minutes with a simulator running): tests 4,163 of 4,163; e2e
208 of 208; journeys 19 OK, 0 stopped; `python3 -B scripts/test_testflight.py` 28 OK (one test added after the gate ran); `python3
scripts/ledger.py check` 0; `python3 scripts/finish_line.py`: 411 open 2.0 rows, 25 in 2.1. C0b changed no file under `expo/`. The three
simulators hold the development client built at HEAD (7c557530's native side); `expo/ios` in the checkout was
regenerated at HEAD and is git-ignored. Not run in C0b: the browser scripts outside the gate. CI "Verify app" is still
red on `main` (S-826).

**At the C0a end** (gate `scratch/ultracode/c0a/gate/end2/summary.txt`, run on b7bc13dd plus the session-end edits before they were committed, 13 of 13, run with `bash scripts/gate.sh . <out dir>`, about 8 minutes):
tests 4,163 of 4,163; e2e 208 of 208; journeys 19 OK, 0 stopped; `python3 -B scripts/test_testflight.py` 26 OK;
`NODE_PATH="$PWD/expo/node_modules" node scripts/offline-crisis-check.js expo/dist` PASS (13 protocols, 2 taps each, slowest 2,469 ms);
`python3 scripts/ledger.py check` 0; `python3 scripts/finish_line.py` 0 (408 open 2.0 rows, 25 in 2.1; the 410 written here at the C0a end was wrong, S-827). `npx tsx --test tests/updates-config.test.ts`
spawns `expo config` six times (about 4 s). Not run in C0a: the other browser scripts of this section and the native matrix (no screen changed;
C0b takes the native baseline). `crisis-large-text-check.js` exits 1 until C9.3 builds D-137. CI "Verify app" is red on `main` (S-826).

**At f718a0eb** (gate `scratch/ultracode/s11/gate3/summary.txt`, 13 of 13): tests 4,143 of 4,143; e2e 208 of 208; journeys 19 OK; flow-audit 44 of 44 budgeted;
surface budget 0 enforced failures, also with `--ax5`; eval:deid 0 missed, 0 false positives.

**At 3d79914f** (gate `scratch/ultracode/s247/gate2/summary.txt`, 13 of 13; `zsh scratch/ultracode/logs/gate-s6.sh <dir>` runs it
in about 8 minutes on a quiet Mac): tests 3,811 of 3,811; e2e 161 of 161; journeys 19 OK; flow-audit 44 of 44 budgeted; surface budget 0
enforced failures; date-text-check 0 raw dates. New scripts, each exit 0 on the web export: `s6-crisis-dose-check.js` (115), `s6-crisis-age-check.js`
(70), `file-screen-check.js` (28), `dose-for-weight-check.js`, `not-my-case-check.js`, `s7-dose-jump-check.js` (228 ok), and `kill-test.py` on a simulator
(`ops/guides/DEVICE-SMOKE.md`). On a loaded Mac the S-460 timing test (100 ms) can fail; run it alone before believing it. Known to
fail, not new: `crisis-large-text-check.js --check fold` (S-192) and `dynamic-type-check.js` on /or/crisis/mh (S-199).

**After D-121** (gate `scratch/ultracode/s5/gate/d121/summary.txt`, 13 of 13; browser checks
`scratch/ultracode/s5/end2`, 31 of 31, second-tap 10 of 10, bug-bash-taps 17 of 17, safety-net 28 of 28): tests 2,698 of
2,698; flow-audit has one more budgeted flow (a built-in starter from Today, 5 taps); the rest as at the session 5 END, next.

**Session 5 END** (041809f3, gate `scratch/ultracode/s5/gate/close/summary.txt`; closing browser checks `scratch/ultracode/s5/end2`, 31 of 31, second-tap-check 10 of 10, bug-bash-taps-check 17 of 17, safety-net-check 28 of 28 on its own export with EXPO_PUBLIC_GAS_CRASH_PROBE=1; on the ordinary export it fails by design): tests 2,693 of 2,693; 13 of 13 steps exit 0. The four evals (deid, board, plans, first-detail) print the same as before S-454 and S-455.

**Session 5, first sitting** (369b62dc, gate `scratch/ultracode/s5/gate/final/summary.txt`; 31 of 31 closing browser checks, `scratch/ultracode/s5/end`): tests 2,488 of 2,488; 13 of 13 steps exit 0 (e2e 21, journeys 19, flow-audit within budget, a11y, surface budget, overnight, date text). New:
`node scripts/surface-budget.js <dist> --ax5` exits 0 (12 screens at two sizes, 0 dose units broken) and
`node scripts/review-pack.js <dist> --out <dir> --reach` exits 0 (74 primaries). perf-check on a quiet Mac: Today 548 ms, Log
0/300/1000 609/742/746, Plan 994 (S-342).

**Session 4 end, in one place** (gate `scratch/ultracode/s4/gate/close/summary.txt`, 13 of 13 exit 0): tests 2,397 of 2,397;
e2e 21 of 21; web and iOS exports OK; journeys 19 OK; flow-audit 43 of 43 budgeted; surface budget 0 enforced failures (6
within, 8 over, report-only); a11y 28 routes, axe 0, small targets 0; overnight-audit OK; date-text-check 0 raw dates, /log
included. The older numbers in the lines below are kept for history; these win.

New scripts since session 3 (repo root, NODE_PATH set, after the web export; each exits 0 unless noted):
`header-title-fit-check.js`, `shared-values-check.js`, `or-dim-tool-check.js`, `s4-f3-check.js`, `s4-w2-check.js`,
`s4-g3-check.js`, `crisis-large-text-check.js --check sources` (with `--check fold` it exits 1 until GAS2-S4-4 is answered).

**Mac timings (UltraCode session 1, 18 Dec 2026 UTC, M-series, 16 GB, 10 cores):** `npm ci` 9 s, `npm run check` 30 s,
`npm run test:e2e` 5 s, web export 9 s, `review-journeys.js` 78 s. The six browser scripts `screenshots.js`,
`a11y-audit.js`, `perf-check.js`, `line-audit.js`, `render-check.js` and `try-lines.js` take `--port <n>` (default
unchanged; `--port 0` is any free port), so audits can run beside each other.

`python3 scripts/pg-migration-check.py` (repo root, local PostgreSQL 16): all checks passed, 10 migrations, checks 1-10c (45 ok lines).

```sh
cd expo
npm ci                         # exit 0
npm run check                  # exit 0: tsc clean (with and without Metro's typed routes), eslint 0 warnings, 2693/2693 tests (UltraCode session 5 end; 2397 at the session 4 end; 2109 at the session 3 end, 85b252c; 1939 at the second sitting; 1913 at the session 2 pause, 787a049; 1858 at the third sitting, 1735 at session 1 end), "Content structure valid"
npm run test:e2e               # exit 0: 21 of 21 at the session 3 end (17 before; Chromium on the mock ACGME pages; Playwright 1.63.0)
npx expo export --platform web # exit 0
node ../scripts/surface-budget.js dist   # exit 0, 14 screens: 6 within budget, 8 over, 0 enforced failures, 6 enforced since S-125 (setup-lap-chole joined ENFORCED, 18 Dec 2026); earlier 5 within, 9 over; 2 reported with no budget (run 139; /or 18/34/1 with a case, GAS2-S041-1)
npm run release:check          # exit 1 by design (internal review report; not a gate under D-12)
npm audit                      # Mac, UltraCode session 1 (Node 22.18.0, npm 10.9.3): 9 moderate, 7 with --omit=dev, 0 high, 0 critical, the same as the cloud (X-13 closed). Earlier: 9 moderate in the cloud after L-07b (run 144: npm 10.9.9, Node 22.23.5; production only 7; was 10 and 8), 43 on the Mac in run 123 (X-13: record versions and `npm audit --json` on the next Mac run), 0 high, 0 critical (Expo SDK 58, B-06a: css-what via react-native-svg, minimatch via @expo/fingerprint, uuid via @expo/ngrok)
npm run eval:accuracy          # offline E-24 report. -- --strict exits 1 for four low scores and two evidence gaps
npm run eval:plans             # rules-2026-12-16a: anesthesia 51, others 52 of 52 (W-03e relabelled the carotid case; category 52)
npm run eval:plans -- plan-heldout.json    # 24 of 24 every field (tuned, E-06h)
npm run eval:plans -- plan-heldout2.json   # 24 of 24 every field (tuned, E-06j)
npm run eval:plans -- plan-heldout3.json   # 24 of 24 every field (tuned, E-06l)
npm run eval:plans -- plan-heldout4.json   # 24 of 24 every field (tuned, E-06n; first run setup 23)
npm run eval:ai -- --fixture plan-golden.json --limit 52 --replay <saved.json>   # free re-score; a live run costs about $0.02 (D-53: cap with --max-usd, logged in ops/evals/ai-spend.md); case builder (measured on prompt 2026-12-09b) 52/52 every field; the prompt is now 2026-12-12d (tool list gained ARISCAT, the OR fire risk tool, the airway assessment, and in run 125 the modified Aldrete score and PADS), not re-measured; plan-heldout.json 24/24
npm run eval:deid              # 252/252, covered 196/196, 0 false positives (L-19 set tests/fixtures/deid-l19.json 22/22, 0 FP; L-19a set deid-l19a.json 20/20, 0 FP; L-19b set deid-l19b.json 19/20, 0 FP; L-19c set deid-l19c.json 20/20, 0 FP and fresh set deid-l19c-fresh.json 15/15, 1 FP, both in tests/deid-golden.test.ts; library spans at most 82, 77 apart from month-year citation dates)
npm run eval:board             # 42/42 identifiers, 41/41 procedure words (set 1; set 2 34/34, 40/40; set 3 56/56, 47/47 in tests/board-golden.test.ts)
npm run eval:first-detail      # E-33h, W-03c/d/f: board rules 15/21 normal lines every field right (tuned; 15/21 at run 141); add -- --replay <saved.json> to score with the case builder (17/21 before W-03c/d/f)
# negation set (E-06o): tests/negation-golden.test.ts, 24 of 24 all fields (tuned; first run 6 of 24; one answer changed by E-06p)
# negation held-out set (E-06p): tests/fixtures/negation-heldout.json, 24 of 24 (tuned; first run 6 of 24)
# plan-form fill (W-07): tests/plan-form-golden.test.ts, set 1 16/16, held-out 9/12 (first run 8/12), held-out 2 15/16 (first run 13/16)
npm run readability            # W-14: 663 pages, 13540 blocks, 0 over 40 words (the test fails on any); grade level quick 10.7, glance 7.7 (run 127). S-008 tiers (run 139): 566 of 663 pages over a budget; tier 1 456, tier 2 1,953 of 2,541 sections, tier 3 1 of 2,982; Quick on open 11,588 words (20,807 with every section open)
# Y-05 lines (repo root, after export; slow, about 10 min, run in the background): node scripts/line-audit.js expo/dist <blocks.json from npm run readability -- --json <file>> <out.json>  # run 145 after Y-05a unit 1: 664 pages, 13,569 of 13,577 measured; over three lines: checklist 1,841 of 11,499 (was 2,440), Quick 525 of 1,130. Run 139 (S-032, closed sections opened first): 663 pages, 13,532 of 13,540 measured, 5,474 over two lines; the 8 not found are named and expected (anticoag, labs, abg custom screens; drug-1, drug-4 structured dose card)
# UltraCode session 2 additions (repo root, NODE_PATH set; END logs in scratch/ultracode/s2/end):
node scripts/overnight-audit.js expo/dist        # exit 0 (S-129: expects "Fri 1 Jan" since U1.6c; the kept day reads "When: Thu 31 Dec" since f54d797, S-157 item 5)
# UltraCode session 3 end: END logs scratch/ultracode/s3/end3 (summary.txt): e2e 21/21, journeys 19 OK, flow-audit 29/29, axe 0, screenshots 132 with 0 errors, contrast 0 failures, safety net 28/28, date-text-check 0 raw dates, overnight-audit OK, quick-lines 66 kept whole and 427 clamped, perf Today 567 ms median; native matrix scratch/ultracode/s3/native/end3 (compare.md, SE and Pro)
node scripts/header-crisis-check.js expo/dist --port 0   # exit 0: a page pushed over /today or /or leaves 1 Crisis in the DOM, 0 visible on Back (S-117)
node scripts/dynamic-type-check.js expo/dist --port 0 --route /log --text "Resident case log" --scale 3.571   # exit 0; also /appstore/calculators "Clinical calculators" and /library/drug-1 "Dosing context", at 1, 1.786, 3.571 (S-110)
(cd expo && EXPO_PUBLIC_GAS_CRASH_PROBE=1 npx expo export --platform web --output-dir <dir>) && node scripts/safety-net-check.js <dir> --port 0   # 28/28 since S-116 (20/20 at S-079); 28/28 at the pause
node scripts/render-check.js expo/dist --port 0 /today /plan /or /log /library /library/drug-1 /library/rx-ketorolac /library/setup-lap-chole /appstore/calculators /capture /or/crisis/mh /or/tools   # routes are required (none prints nothing); 12/12 with 0 page errors at the pause
node scripts/contrast-audit.js expo/dist standard   # run from a scratch folder (it writes PNGs into its working directory); 0 failures standard and increased
# perf-check (median of three, quiet machine: Metro stopped, no simulator; scratch/ultracode/s2/end4/perf-quiet-*): Today 566 ms first content (592 at the session 1 baseline; S-078 closed), Log 0/300/1000 586/983/984, Plan 614. Run it with nothing else on the Mac: runs beside Metro or builders are not comparisons
# quick-lines (END at the pause, scratch/ultracode/s2/end4): 0 over three visible lines, 427 drawn to three with More, 66 drug dose and caution lines kept whole, 0 drug-page lines with More (U2.8c; 3 blocks not found: two anticoag lines and drug-1's label sentence, drawn as rows)
# style-inventory (END s2): fontSize 8 distinct, fontWeight 3 distinct
cd ..
export NODE_PATH="$PWD/expo/node_modules"   # Mac only: ten root scripts require("playwright") bare (program §4.2)
node scripts/note-check.js expo/dist && node scripts/favorites-check.js expo/dist && node scripts/add-to-case-check.js expo/dist   # S-008 7/7, S-055 6/6, S-054 26/26
node scripts/section-state-check.js expo/dist   # S-008 rule 2: 7/7
node scripts/checklists-check.js expo/dist && node scripts/checklist-versions-check.js expo/dist && node scripts/case-list-edits-check.js expo/dist   # S-046/S-046a 36/36, S-047 18/18, S-048 15/15
node scripts/board-staff-check.js expo/dist   # S-034, S-034a, S-034b: 17/17
node scripts/swipe-check.js expo/dist && node scripts/prefs-entry-check.js expo/dist   # exit 0
node scripts/file-screen-check.js expo/dist   # S-058 (run 144): the filing screen on the web, 11/11 since U3.4 (9/9 before)
node scripts/item-tools-check.js expo/dist   # S-004 (run 145): chips on single checklist items, open in place, light and dark, 21/21
node scripts/quick-lines-check.js expo/dist <blocks.json>   # D-91 (slow): Quick lines over three visible lines 0 outside drug pages; exit 0. UltraCode session 1 end: 448 drawn with More, 45 drug lines whole (run 145: 478 and 47; not looked into)
node scripts/line-audit.js expo/dist <blocks.json> <out.json> setup-lap-chole   # Y-05b batch 1 (run 146): 25 of 25 measured, 0 page errors; checklist over three lines 2 (capnothorax, CO₂ embolism; listed)
node scripts/try-lines.js expo/dist <page> "<item start>" <candidates.txt>   # Y-05b helper: lines per candidate wording at 393 px; agrees with line-audit.js on the run 146 calibration (3, 4, 4, 4)
node scripts/review-journeys.js expo/dist   # 19 OK at the session 3 end (17 before); exits 1 and names the step when a journey stops (S-029; --report-only keeps exit 0 for the review pack)
python3 scripts/ledger.py summary   # at the session 3 end (21 Dec 2026): 811 / 1152 (rows up to S-188; corrected at the session 4 start, the line said 814 / 1148, the count before S-185 to S-188 and before S-084, S-182 and K-23a went back to in progress); at the pause 792 / 1124; UltraCode session 1 end: 772 / 1078
python3 scripts/ledger.py check     # exit 0
python3 -B scripts/test_testflight.py # 9 offline helper tests (was written as 8; 9 on the Mac in session 1)
python3 scripts/pg-migration-check.py   # skipped in run 134 and on the Mac (UltraCode session 1): no PostgreSQL 16
TZ=America/New_York node scripts/overnight-audit.js expo/dist  # idle, editing, Board, Paste, Quick Log and long press across New Year
node scripts/editor-audit.js expo/dist        # typing, rapid writes, height, discard, Crisis return, shortcuts and both logging routes
(cd expo && node --import tsx scripts/measureAtlas.ts)  # H-35a/b, verify 80 local files without regenerating the inventory
node scripts/case-stage-audit.js expo/dist    # 7 populated states including two-case Today and OR, 2 schemes, 0 axe violations, 0 contrast failures
node scripts/shift-audit.js expo/dist         # exit 0 (repaired in run 139: reads the rules version from resultDetails.ts). Quick Log, Trash, filing, pending counts, earlier board, suggestions, ASA and atlas. Synthetic cases only
node scripts/a11y-audit.js expo/dist          # B-25a: 28 routes (including Apfel and two blocks), axe 0 nodes, 0 targets under 44 px, 0 page errors
node scripts/screenshots.js expo/dist --out <dir>   # B-21: 132 shots (22 routes with /catalogue), 0 page errors, 0 sideways overflow, 0 cut off, 0 words broken mid-word
node scripts/perf-check.js expo/dist --port 0 --cases 0,300,1000   # Mac, UltraCode session 1 end, median of three: Today 544 ms, Log 594/987/633, Plan 565 (DOM 191, 205/613/613, 695). Earlier cloud run 134, first content in ms at 4× CPU. Today 3531, Log 2547/2859/3514, Plan 3126. DOM 307, 224/629/629, 685. Zero page errors. Use the same machine for comparisons.
node scripts/states-audit.js expo/dist        # B-20e: 37 routes x clean/damaged storage, 0 empty samples, 0 errors, all damaged keys preserved, 14 notices (10 before S-042; Capture now names an unreadable case, board or log store)
node scripts/style-inventory.js expo/dist     # 21 routes, light/dark: 9/9 sizes, 5/5 weights, 20/20 backgrounds, 6/6 radii, 19/19 paddings, 4/4 gaps (timing-sensitive, see run 131)
node scripts/date-text-check.js expo/dist --port 0   # S-084/U3.8: TOTAL 0 numeric dates on screen (/log not scanned, S-172)
node scripts/dynamic-type-check.js expo/dist --port 0 --route /weekly-review --scene demo --scale 3.571 --below "^\d+ last week" --chart "^Monday \d+, Tuesday \d+" --bar   # S-182: chart below the subtitle; bar OK (regex since S-190, session 4: the label speaks full day names)
node scripts/flow-audit.js expo/dist          # Y-04: 29 budgeted flows, 29 within budget, 4 for information at the session 3 end (26 and 2 before), 0 page errors (exit 1 on any miss); Today shortcut heights 62, 62 px at both 375 and 393 wide in run 134
OUT=<scratch dir> node scripts/contrast-audit.js expo/dist standard   # 28 routes, 3518 text elements, 0 under 4.5, minimum 5.42. Add PREFS='{"contrast":"increased"}' to check increased contrast.
```

Render and contrast checks are now scripts: `node scripts/render-check.js expo/dist <routes>` and
`node scripts/contrast-audit.js expo/dist <label> <routes>` (run from the repo root after the web export).
Render check used on 2026-11-29: export the web build, serve it with an SPA fallback (any path → `index.html`), and
open `/appstore/pediatric`, `/appstore/calculators`, `/appstore/references`, `/appstore/crisis`,
`/appstore/crisis/malignant-hyperthermia`, `/appstore/airway`, `/library/rx-morphine`, `/library/drug-1`,
`/(tabs)/tools`, `/(tabs)/home`, `/pediatric-setup` and `/library/anticoag` in Playwright Chromium at 393×852: all 12
rendered, 0 page errors (second session).

Runs 121–123, 129–131 and 134 used Node 24.22.3 and npm 11.19.1 on Linux. EAS pins Node 22.23.5. Run browser audits one at a time on a shared CPU. Both line-audit and perf-check use port 8098. Wait for one to exit before starting the other. Contrast uses a temporary port.

## 4. Ground rules and owner decisions

**D-32:** any session that changes, adds or questions clinical content adds a line to `ops/TESTFLIGHT-REVIEW.md` (where
in the app, what to check, source, where logged). Content review happens with attendings in TestFlight; it never blocks
rows.


`ops/DECISIONS.md` D-01–D-26 bind; D-02 and D-06 are superseded by D-13 and D-12. Most important for a build session:
build on `expo/` (D-11); nothing in the v1.0.0 app is withheld or gated, and values change only with a cited source
(D-12); ACGME: background tab, Submit in Gas, filed only after read-back, session stays on the device (D-13); dose
calculators without limits, formulas shown (D-14); Supabase (D-15); Claude for AI (D-16); TestFlight is the demo build
(D-20); free (D-03); de-identified program copy syncs by default (D-04); de-identify on device before any network call
(D-07); openly licensed or original images (D-10); every idea becomes a ledger row (D-19); AI budgets $5–15 per user
and $100 for the watch agent per month (D-21); names before launch, never ask (D-25); EAS builds (D-26).

## 5. Method that worked (Phase 0)

- **Fetch pages to scratch, extract text with a small stdlib HTML-to-text script, strip boilerplate lines shared by
  many pages, then read.** 59 Capnolog pages in about 3 minutes. The web-fetch agent cannot reach hosts outside the
  environment's allowlist; plain `curl` through the proxy can once the host is allowed.
- **Read PDFs from primary sources** (ACGME program requirements, FDA guidance) with `pdftotext -layout`, and diff
  successive versions (2026 vs 2027 PRs) rather than trusting a summary.
- **Generate tables from data** (ledger and feature-mining tables came from scripts), then check counts with
  `scripts/ledger.py`.

## 6. Lessons learned

- **UltraCode session 2, fourth sitting (19 Dec 2026):** a reviewer subagent ran `ln -s <repo>/expo/node_modules
  <scratch>/expo/node_modules` where that path already was a link to the repository's `node_modules`, so `ln` made the
  link inside it: `expo/node_modules/node_modules`. Unit tests stayed green (they do not bundle), but Metro and the web
  export then bundled two copies of React: every web page failed with "Cannot read properties of null (reading
  'useEffect')" (the gate's journeys stopped at the first tap, 0 OK) and the dev build showed "[runtime not ready]:
  TypeError: property is not writable". Fix: remove the link, restart Metro with `--clear`. Guard: `npm run check`
  fails while `expo/node_modules/node_modules` exists (`tests/node-modules-guard.test.ts`, 787a049); every brief that lets a subagent make a scratch copy
  says "a NEW empty folder; never symlink or write into the repository or its node_modules".
- **Same sitting:** a static view inside a line of text (`<View>` inside `<Text>`) is laid out on iOS as an
  attachment: it rode above the line and clipped the number's top, while the web export drew it cleanly. Anything drawn
  inline in a sentence is a nested `<Text>` run. Only the native check catches this; run it on every unit that draws
  inside text.
- **Same sitting:** D-86 needed five fresh review rounds because each round's reviewer mutation-tested the source-line
  code and found the next unpinned line. Pin every rendered source line word for word (data tests over all 68 pages)
  from the start, and mutation-test it before asking for review.

- **Run 146 (Y-05b):** four things pin checklist text and must move together with a Corrections row:
  `tests/content-hash.test.ts` (checklists), `tests/curated-labels.test.ts` (sha of every curated item),
  `tests/fixtures/todo-labels.json` (S-028 hand-label sample copies texts word for word; change the text only, never
  the labels) and `tests/case-checklists.test.ts` (regexes for each setup's key details; keep the pinned phrase in the
  new wording rather than editing the test). Dump every checklist line before and after and diff, so the commit can
  say exactly what changed.
- **Run 146 (Y-05b):** the same sentence can sit on two setups (the bradycardia line is on lap chole and lap
  appendectomy). Replace inside the one list's block, never across the file.
- **Run 146 (Y-05b):** at 393 px a checklist line holds about 32-36 characters, and long words decide it: a 92-character
  line with "acetaminophen 1000 mg PO" drew four lines while 104 characters of short words drew three. Measure candidates
  with `scripts/try-lines.js` instead of counting characters; about four rounds of 5-10 candidates settled 11 items.
- **Run 145:** write the label convention for the hard cases before labelling any set, and keep it for every set.
  M-12's tune labels gave a multi-approach setup its opening position and the later held-out labels gave it null, so
  a third held-out set measured a convention change as much as the rule (GAS2-M12-1).
- **Run 145:** a held-out set is blind only until it has been looked at. Rule outputs printed on "unlabelled" samples
  while designing quietly use up setups (and any setup sharing their text); before scoring a new held-out set, list
  every id whose output or text was viewed and drop those (M-12 held-out 2: 30 drawn, 12 dropped, 18 scored).
- **Run 145:** `python3 scripts/ledger.py <status> <item> <evidence> <note>` replaces the Evidence cell (the note is
  appended). On a row that already has evidence, pass the old evidence plus the new, or the earlier commits vanish.
- **Run 145:** the line audit takes about 10 minutes and serves `expo/dist` itself: do not export while it runs. A
  change in width (padding, an inner box) moves thousands of lines; measure it before deciding a target needs
  rewording.
- **Run 143:** the cloud runs Linux (case-sensitive); the owner's Mac and EAS do not. Two files in one folder whose names differ only in case pass every check here and break the Mac build.  `expo/tests/file-name-case.test.ts` (L-32) now guards it. `scripts/test_testflight.py` is not in `npm run check`: run `cd scripts && python3 -m unittest test_testflight` after touching the helper or `expo/eas.json`.
- **Run 143:** the research environment now reaches dailymed.nlm.nih.gov (SPL XML by setid: `/dailymed/services/v2/spls.json?drug_name=` then `/spls/{setid}.xml`), accessdata.fda.gov, ginasthma.org and who.int. ahajournals.org and cpr.heart.org still answer 403; the AHA 2025 algorithm sheets are in Drive (find them by name with the Drive search, then download by ID). A label read is the fastest way to settle a dose dispute.
- **Run 143:** every new "Gas follows" body must name a textbook (test) and every cite line stays under 90 characters; give long source titles a `short` name in `content/sources.ts`.
- **Run 142:** never say a page shows a value because the code would render it: open the section on the web export
  and read it. DrugDetail prefers the label fact over the v1 field section by section, and collapsed sections hold no
  text until opened (`scratchpad` scripts that click the section title found this).
- **Run 142:** PubMed abstracts carry trial numbers well and label maximums or guideline dose tables almost never;
  the remaining drug-check items are mostly label facts (DailyMed) and AHA or GINA text, which need the research
  environment.
- **Run 141:** `isolation: "worktree"` puts the worktree in the repository of the shell's current directory. `cd` into
  the Gas checkout before starting agents; otherwise they get studio-hq worktrees and must deliver patches instead.
- **Run 141:** an agent may "fix" a failing floor by lowering it. Read every changed assertion in a returned patch; a
  source-backed change that lowers a held-out floor waits for the owner (S-030c).
- **Run 141:** `npm audit fix` without `--force` still bumps Expo patch versions (expo 58.0.26 -> 58.0.27 and others),
  which can change the native build; treat it as a TestFlight-build change (L-07b).
- **Run 140:** never run `prettier --write` on a whole existing file to tidy one edit: several files are not
  prettier-formatted, and source-pattern tests (schedule-lines, training-depth) match their one-line calls. Edit the
  lines and format only new files.
- **Run 140:** a store that splits one value over several Keychain items is not atomic; anything that drops a lock
  around it must serialise per key (services/supabaseCore.ts chunkedStore). Test with a slow base store, not a Map.
- **Run 140:** the Supabase CLI refuses a hosted deploy from an agent without the owner's confirmation; ask in chat and
  record the command in OWNER-REVIEW rather than retrying.

- Run 139. In a worktree, never symlink `expo/node_modules` to the main checkout: `expo export` then builds the main
  checkout's `app/` (expo-router resolves the root through the link), so browser checks test a stale bundle. Use a
  hard-link copy (`cp -al`), and re-gate every merged worktree commit in the main tree before pushing.
- Run 139. Agents share the scratchpad path: keep the gate script in its own folder, read-only, and tell agents to
  write scratch files inside their worktree. Run every audit script at least once per run; shift-audit had been
  failing unnoticed because it was not in the gate.
- Run 139. A wait loop that times out is not a finished gate: `timeout … until [ -f X.txt ]` returns 0 through
  `|| echo waiting`. Confirm X.txt exists and the JOURNEYS line is present before committing (K-52 was pushed early;
  every step later passed). A first-run card on Today that is scrolled out of sight still counts as cut by the tab
  bar at 375×667 (Z-02e): measure the button's bottom, not its text.
- Run 138. The loop gate (check, e2e, export, journeys) does not run the browser audits. S-052 (1fbd91f) broke
  scripts/case-stage-audit.js (axe label-content-name-mismatch on "Edit list") and it reached main unnoticed for
  five commits. Before every commit that changes a screen, also run `node scripts/case-stage-audit.js expo/dist`
  and `node scripts/flow-audit.js expo/dist`; a spoken label must start with the visible words (WCAG 2.5.3).

Run 134. Search every journey report for STOP even on exit 0. The overnight replay reuses the same
millisecond. Check case IDs against saved IDs. Keep clipboard reads explicit, clear privacy choices
on edit and run the exact current text through the local reader even before the debounce completes.
Keep the age holdout for reporting only. Check Board storage notices separately (S-042). Use the existing system Chromium launcher for all browser
scripts including measureAtlas. Set EXPO_NO_TELEMETRY=1 in a cloud shell with a read-only home.

- Run 131. A first visible title can precede the rest of a long screen. If style counts change, replay both
  exports at the same width with extra time after the screen check. See [measurements](audits/run-131.md).

- D-31f–h. Persist intent before invoking the web view. Correlate the Submit reply separately from page reads.
  Only an explicit no-click or a cancellation before dispatch can release a pending attempt. A lost reply
  keeps the case on the list check. Before matching, check the whole visible table for conflicts.
  Filtering out a malformed row first can hide a duplicate.

- Run 130. In scripts/flow-audit.js, wait for both Today shortcuts before measuring their heights.
  After a Crisis tap require the protocol control within three seconds. The tab bar can paint first.
  Retrying via OR hides a missed transition. Preserve the timing and tap limits.
- Run 129. The workspace, log, filing receipts and Trash are separate keys. Acquire board before workspace,
  workspace before log and log before Trash. Never wait on the same writer from inside its own callback. Test a failure
  after each destination write. Preserve both copies on conflicting labels. A successful local write alone cannot
  mark a case filed. Legacy or imported receipts without comparable fingerprints retain their recorded state.
- D-31d/e. Match the exact reviewed values before injection. The acknowledgement uses the snapshot from the card.
  Keep the nonce and the ready-card checks together. A failed list read must retain the submitted date.
  Compare a case edit to the original receipt with the original field map. Never repeat a web action to retry a local write.
- Recheck queue age and eligibility before dispatch and again after authorization. Never use the installed prompt
  version as evidence for a server response. Compare new rules to a fresh synthetic fixture before tuning it.
- Run browser timing in isolation. Under contention the earlier test retried an OR tap. The current script sends
  exactly one tap and waits for a visible crisis control. The contrast audit rejects an empty text sample. The cloud
  used Playwright with system Chromium because the browser archive download returned HTTP 403.

- Run 128: the de-identifier reads author surnames in on-screen text as names ("Lee" pushed library spans to 83 > 82); describe a paper by journal and year on screen and keep author names in `content/sources.ts`. The v1 crisis protocols are corrected in `content/appstore/crisisProtocols.v1.ts` itself, as calculators were in run 126, with a Corrections row each. An abstract that does not state the claim is not a source for it: the 2007 Anesthesiology air-embolism review was dropped for that reason. Check `content/sources.ts` for an existing id before adding one (`das-2015` already existed). Gaba 3e is Drive file 83_ (`1nug6ddayagsrqNPw82h0bC_pbUGySFmS`).
- Run 127: Prettier is not applied to the v1 files (`app/appstore/*`, `utils/pediatricV1.ts`) or to `content/sources.ts` and older tests; running `prettier --write` on them reflowed 600 lines. Edit those files by hand and run Prettier only on new files. The AHA PALS algorithm sheet is in Drive (file 1xNI7nqG0Rgpnyl_-Azwm3_CpL8ntvGB4) because ahajournals.org and cpr.heart.org answer 403 here. M&M 7e Tables 19-3 and 19-5 are images: render pages 89 and 94 of the 422_ file.
- Run 126: a new alias can steal another page's search test (my "leak test" outranked the machine checkout). Make the alias specific; never edit the other page's test. Textbook tables printed as images (M&M Table 42-6) read fine after `pdftoppm -r 110` and the Read tool. A JavaScript regex with `[^a-z]{0,3}` and the `i` flag swallows digits: count dose strings with a plain `\(?(\d…)` instead.

Run 123 • Face ID can send inactive → active around either side of the result. Keep the snapshot covered during inactivity. Only pass a null timestamp to the timeout rule at startup. Consume the single automatic prompt before opening the sheet. An actual trip to the background invalidates a pending result.

Run 122 • The Supabase CLI writes local project metadata under `supabase/.temp/`. X-12 ignores that directory in Git. Keep the check for all other local edits before a build and after npm. Verify the actual deployment in gas-dev before repeating a deploy. The helper's target and prompt line describes the local checkout.

Run 121 • [Audit and screenshots](audits/2026-12-12-run121.md). Run the Mac helper by full path, since git cannot locate a checkout from home. Keep cross-store writes ordered workspace queue then log queue, with the log committed first. Verify switcher privacy and two-tap crisis access on the signed phone.

- (Run 120) The Supabase CLI resolves `supabase/functions/<name>/index.ts` from the current folder; a deploy from `expo/` fails with "Entrypoint path does not exist". Owner commands that touch `supabase/` start with `cd "$(git rev-parse --show-toplevel)"`.
- (Run 120) A Python heredoc that writes TypeScript must use raw strings: `'\b'` in a plain Python string becomes a backspace character in the file (tsc does not complain; the regex silently stops matching). `grep -c $'\b' file` finds it.
- (Run 120) `scripts/state_brief.py` avoids expressions with backslashes inside f-strings so it runs on the Mac's older Python (3.8+); keep new scripts to that.
- (Run 120) A tool prefill that is not Yes/No (Mallampati "III") must keep its case where the case and tool screens print answers; both lower-cased every value before.
- (Run 119) The de-identifier's honorific rule reads "miss" as "Miss": "insensitive and miss residual paralysis" flagged "residual" as a name and broke the library budget (82 → 83). Probe a flagged span with `findIdentifiers` on short strings, then reword ("fail to detect") rather than raise the budget.
- (Run 119) Every drug with a category must sit on exactly one drug cheat sheet (tests/cheat-sheets.test.ts); a new drug category needs a new `drugSheet` and the sheet count in the test.
- (Run 119) Phase J has duplicates of earlier G rows (J-K60 = G-30, J-K15 = G-35); grep the tools and crises before building a J row.
- (Run 119) Barash Table 5-6 prints delivered oxygen to the whole percent with uneven rounding; test against the arithmetic within 1, not the printed figure. Barash ch 21's normalization example (0.95 ÷ 1.1 = "0.85") also truncates; the page quotes the book's figure.
- (Run 119) journals.lww.com serves a Cloudflare challenge and pubs.asahq.org is not on the network list, so ASA guideline full texts cannot be read here; cite them only for what a textbook quotes, and prefer guidelines whose recommendations are in the PubMed abstract or on PMC (ESAIC 2023, DAS 2015).
- (Run 119) Keep library airway content consistent with the failed-airway crisis card: no surgical airway technique (a test bans the technique words).

- (Run 102, second session) Two sessions can run the same prompt at once. Fetch `main` again before each new row, not only at the start; when `main` moves, merge it and keep one version of each row (here `main`'s), carrying over only what is measurably better.

- (Run 102) Lower-case and all-capital name rules collide with clinical shorthand: the existing library false-positive budget (77) and the spoken-case floors caught two over-wide drafts ("CVP, NIRS"; "high risk, preeclampsia, 35 year old"). Run `npm run check` before calling a de-identifier change measured, and diff the library spans before and after (`findIdentifiers` over catalog summary, quick and learn).
- (Run 102) Rule order matters in the de-identifier: an earlier rule that matches part of a name ("Pt: D" from "Pt: D'ARCY") blocks a later rule that would take the whole name.
- (Run 102) A whole-app lock would gate crisis checklists behind Face ID; lock private routes only (`isPrivateRoute`), and give the cover its own way out, since it hides the tab bar.
- (Run 102) The connector deploy of case-build means pasting all seven files (46 KB); copy them from disk in one go in a run that has room for it, then probe with a capital name for a 422.
- (Run 101) An injected script can be checked without a browser: run the string in `node:vm` with a stand-in `location`, `document` and `window.ReactNativeWebView`, and count what it reads and posts (tests/filing-safety.test.ts `runAt`).
- (Run 101) Stamp only scripts that reply: the "Show me" script posts nothing, so `stampScript` throws on it by design; inject it unstamped (`postsReply`).
- (Run 101) Prebuild auto-applies the expo-notifications plugin even when app.json does not list it, and that adds the push entitlement; installing it changes the native project, so it needs a new build.
- (Run 101) The web build stores data as `{ "version": 1, "data": ... }` under the store key in localStorage; seed that shape to check a Today card in Playwright.
- (Run 101) `npm audit fix --dry-run` can pull a newer React Native minor through a dev dependency; read its add/change list before running it.
- (Run 100) Search for built-but-unmounted features before calling a build complete: the whole ACGME filing workflow had tests and no screen. `grep -rL` the feature's components against `app/` is enough.
- (Run 100) A probe that the Edge Function refuses (422) costs nothing; use one to prove a deploy before any paid call.
- (Run 100) Drive a screen's logic as a pure step function (`filingFlow.ts`) so the e2e can run the same steps against the mock pages without a native web view.

- 2026-12-09 (99th): the cloud proxy adds `x-gas-eval-token` to every gas-dev request from this container, so any curl to case-build takes the unmetered eval path and costs money (log it); check a refusal path with a body the new rules refuse (422 costs nothing) and expect a 200 to mean the old code. The Edge Function must not log (E-33c test), so a failed `ai_usage` write is reported as `meter.charged=false`. A capital inside a name ("McDonald") ended the old name patterns; shared `NAME_WORD` now allows one after a lowercase letter or apostrophe, and new clinical words with inner capitals (CrCl, GlideScope, Shirodkar) go in clinicalWords. The connector deploy resends every file; a Bad Gateway leaves the outcome unknown, so check the deployed behaviour before resending. Ledger ids: grep before reusing one (E-33f was used twice).
- 2026-12-09 (98th): a status notice inside a component that a store change unmounts (the case leaves "now" once it is logged, so the middle tab swaps the case for the toolkit) disappears at once; show the result as a list derived from the stores ("Logged today") rather than as component state. `Button` drops `danger` styling when `subtle` is set (Y-15). New cases default to When: Tomorrow, so a walk that expects today's cases must tap When: Today.
- 2026-12-09 (97th): RLS tests can run through the connector's `execute_sql`: one transaction that inserts two synthetic `auth.users` rows, `set local role authenticated` and `request.jwt.claims`, asserts in DO blocks, then rolls back; check `plpgsql.check_asserts` is on and that a false assert fails. Grant columns, not tables, to keep `role` out of the resident's reach. A prompt-only change still costs a full connector redeploy (about 30 KB of tool input) plus about $0.025 to re-measure both plan sets.
- 2026-12-09 (96th): an Edge Function that checks identifiers must check each text separately; joining the plan and setup titles with newlines made "Dr. Patel\nLaparoscopic" read as a name and refused golden plan 0 (fixed, test added). Node's fetch needs `NODE_USE_ENV_PROXY=1` to use the session proxy (`npm run eval:ai` sets it). Save model answers (`--save`) on every paid run: changes to validation or the merge can then be re-scored with `--replay` at no cost. A merge rule tuned on the golden set must be scored on a held-out set too.
- 2026-12-08 (89th): the W-14 block count moves both ways when a curated checklist replaces a generated one (ureteroscopy −2, cataract −4, retinal +3: 13406 → 13403); check each commit with a worktree before calling a changed count an error.

- 2026-12-08 (83rd): (1) Generated checklists split Key concerns at top-level commas (`listItems`) but other sections at semicolons and sentence ends (`clauses`); write concerns as a comma list with each treatment in parentheses, then print `checklistFor(id)` before committing. (2) A golden label of null that means "no page exists" must change when the page is added; say so in the set's about text. (3) Adding a plain alias ("EGD") to an adult page can take a child's plan from the pediatric page when that page only has "pediatric EGD"; give both pages the plain term so byAge decides. (4) The full line audit of 643 pages is slow (its start time was not recorded; it ran in the background for much of the run); run it in the background and do not re-export `expo/dist` until it ends.

- 2026-12-08 (79th): a word-for-word split can still change meaning by grouping: "Low dose: at least 36 hours" on its own bullet lost its "Hold:"; keep short sentences with the one before, and screenshot real pages before trusting a count. Guard any automatic text transform with a test that joins the output back to the source on every page. A `useState(prefs.x)` reads the default before the store loads; derive from the store until the user picks (B-44).

- 2026-12-07 (78th): before measuring a screen, check what it actually renders in the mode measured: setup pages show their quick sections only in In-depth, and a body's newlines are separate lines. Screenshot after a presentation change: plain line breaks inside one Text still read as one block, so the 8 px gap per line was needed. Splitting a paragraph into its own sentences is not a wording change; anything shorter is.

- 2026-12-07 (77th): when the rules are written in the same sitting as the golden answers, a perfect first score (16/16) only shows the rules fit that set; write the held-out set after the rules and report its one untuned run (8/12). Walk whole flows, not single screens: the dictation walk showed Paste a plan runs its own identifier check (by design) and that the plan's sentences and the form's lines both reach the checklist (W-07c). A pinned footer belongs outside the ScrollView (`ScreenFooter`); measure its y before and after at 393x852.

- 2026-12-07 (76th): a walk must check where a button lands, not only that a button with the expected words appears: the 75th walk accepted "Save case" on the old long form as the quick log. Assert the URL and a marker unique to the target screen. A new store needs three more edits to be safe: `services/data.ts`, the backup format (`content/workspaceBackup.ts`, optional field so older files still restore) and the export/restore in `about.tsx`. Anything saved for reuse across cases (templates, sets) must drop per-patient sections; the walk caught a template carrying a weight to the next case.

- 2026-12-07 (75th): walk every new flow in the browser with realistic text, not only the unit tests: the W-04 walk found that "A-line not needed" put an arterial line on the ACGME draft (E-06o) and that an attending known only from case records was dropped as a name (`caseStaff`). In Playwright, a heading and a button with the same words ("Add to this case") collide on `text=`; use `getByRole('button', …)`. `ledger.py todo '<item>' '' '<note>'` sets a row back to todo; to keep a row in progress with a note, use `ledger.py start '<item>' '<evidence>'` after it.

- 2026-12-07 (plugin audit): check the session's plugins with `ListPlugins` / `ListSkills` before planning skill work; an empty list means the account has none, whatever the docs say. Seed web-build measurements through `localStorage` with the Store envelope and valid values (case techniques are lower-case `general`, `spinal`, `epidural`, `sedation`, `block`; anything else makes the whole store read as damaged). Fields are found by label (`getByLabel`), not placeholder.

- 2026-12-07 (71st): find sources with the owner's Knowledge Base before downloading (`find_source.py`): a table or figure label returns the split file and page directly, which replaces searching a 50,000-word chapter. Boxes are not indexed; search the chapter text for "BOX".

- 2026-12-07 (69th): the owner reads the app at a glance first, then in depth. Lead with a checklist and the tools for the case, keep sources and long text one tap away (In-depth), and give every section a colour plus a word and an icon. Pure helpers (`sectionStyle`, `highlightParts`, `myChecklists`) keep the UI testable in Node.

- 2026-12-06 (68th): check what the owner actually sees, not what the data holds. The Jaffe pages were detailed, but every procedure page ended with the same four generic checks and six old generic cards ranked beside them, so the app read as generic. A checklist should come first on a setup page, be built from that case's own content, and cite each item; when sources disagree, show both. Long chapters (Chestnut ch 26 is ~50,000 words) are read by targeted searches for the checklist's items, then by reading those passages in full. For a large new book, download `1_` first and build the chapter map from its contents before listing the folder.

- 2026-12-06 (67th): a second measurement on new data found what the first did not (board names: set 1 first run 25/42, set 2 first run 26/34 after set 1 was at 100%). Name rules work better as "name-shaped words that stop at a clinical word" than as "the shape of the whole line"; keep one clinical lexicon (`utils/clinicalWords.ts`) shared by every rule that guesses names. Native modules go in with a pure rules file (`utils/pickRules.ts`, `utils/hapticRules.ts`) so the Node tests never import react-native. A file picker's cache copy is data at rest: delete it in a `finally`.

- 2026-12-06 (65th): the library false-positive test (tests/deid-golden.test.ts) is a useful tripwire when adding clinical text; when a new page trips it, look at the rule, not only the wording (one missing word end produced 52 false flags).
- 2026-12-06 (63rd): coverage claims for blocks are easiest to source from M&M 7e ch 46, which states each block's indication and what it spares in one paragraph; Barash 9e ch 36 adds which approach reaches the musculocutaneous and axillary nerves. Keep 'covered by another block' to what a source names, and say so in the tool's scope. Tool choices start empty: give optional ones an `initial` value.
- 2026-12-06 (62nd): chain the full check with `&&` (or check its exit code) before any commit or `ledger.py done`; a `;` after the check let a failing test be committed and a row marked done (E-06n). When a screen is pushed over a tab in the web build, the tab's inputs stay in the DOM: browser scripts must target visible fields (`textarea:visible, input:visible`).
- 2026-12-06 (61st): words that are both anatomy and a block name (femoral, saphenous, axillary, popliteal) are the parser's most harmful false positive, because they put a nerve block on the ACGME form; require the word 'block' or 'catheter' nearby. Each fresh set has found new phrasing (first-run setup 22, 21, 19 of 24), so treat the tuned 100% as a ceiling and the held-out first run as the real number.
- 2026-12-06 (60th): each held-out set is honest once. The pattern that works: commit the answers, run once, pin floors at that measurement, log misses as a new row, fix with general rules, then write the next set (setup 22/24 → 24/24 on set 1 after tuning, then 21/24 on set 2). A category pre-fill that fires on a word mentioned in passing ("after vaginal delivery") is a worse error than a missing one, because it reaches the ACGME form.
- 2026-12-06 (59th): once a rule is tuned on a golden set, that set no longer measures it; write the next set and commit its answers before the first run (E-06f: tuned 52/52, held-out 22/24). Record a held-out miss as a new row instead of fixing it against the same set. A textbook table with numbers for one device and one operation (Jaffe 7.12-3) can ship as a tool whose scope names both, with the general case left as its own row.
- 2026-12-06 (58th): ledger rows written from memory can name things that do not exist (V-crisis laryngospasm and hyperkalemia had no v1 protocol): run the list-check row early and close such rows with the list as evidence. A source found for one row can unblock another (Miller's Basics Table 4.1 finished G-03): grep the ledger for 'needs a source' when a new chapter is read. Gaba 3e's events sit in chapters 5–12; the source check needs a chapter for each cited event.
- 2026-12-05 (57th): record the expected test count from a full `npm run check` after the last commit of the run, not from a single test file. A v1 table that lives inside a screen file can be moved verbatim into `content/appstore/*.v1.ts` to test it (G-32 precedent); the screen then imports it. New sources without a URL must name the edition and a chapter (tests/content.test.ts); Gaba's events sit in chapters (MH ch 8, LAST ch 9). The Drive Gaba file is the 3rd edition (references to 2024), not the 2015 2nd edition. Earlier rows (G-33) may already hold the evidence for a V row: read the done rows before redoing work.
- 2026-12-05 (56th): Phase V drug checks are complete (67 of 67). Doses missing from M&M are often in Barash's chapter tables printed as text (Barash 9e Tables 16-27, 22-13, 55-6, 55-8 read cleanly from pdftotext), while M&M tables are images (render the page after the caption). A single-book contradiction was enough to correct gabapentin because Barash states the limit as a safety rule; differences between two books (EBV for men: M&M 75, Barash 70 mL/kg) stay as v1 and go to an attending. Barash Table 22-13 prints a 12 mL/kg lipid bolus for patients under 70 kg, equal to its own upper limit; treat printed table values that conflict with their own text as unverified.
- 2026-12-05 (55th): for antiemetics, M&M 7e ch 17 gives few doses, so pair it with the Fifth PONV consensus (scratch `ponv/ponv.txt`, source id `ponv5`), which states doses and timing plainly. The render check must click the "learn" reading depth before looking for the textbook section; the quick depth shows only dose, pediatric dose and timing.
- 2026-12-05 (54th): ACLS doses in v1 monographs (amiodarone 150 mg and infusion, lidocaine repeats, atropine to 3 mg, adenosine 12 mg twice) are not in the textbooks: keep them, list them as not verified, and check them in one pass against the current AHA guideline rather than drug by drug. Stoelting 6e ch 21 (scratch `books/s1521.txt`) is the antiarrhythmic source; M&M has no antiarrhythmic chapter. The drug-check test accepts M&M, Barash or Stoelting as the named book in each textbook line.
- 2026-12-05 (53rd): three V-drug batches fit in one run when the chapter files are already in scratch (`scratchpad/v/`: M&M 203_ and 308_, Barash 1445_, 1537_, 1580_, 1637_, 890_, 954_). Barash's chapter key points state clinical thresholds plainly (neostigmine only from minimal block) and are a quick place to look for contradictions. A higher v1 maximum that the book does not call wrong (esmolol 300, clevidipine 32 mg/h, nitroprusside 10) stays as v1 and goes to TESTFLIGHT-REVIEW; reading the product labels (FDA) would settle these. When a drug has a 2.0 card, its v1 text shows on `/library/drug-<id>`, not `/library/rx-<name>`: test corrections there.
- 2026-12-05 (52nd): V-drug method that worked: batch drugs by textbook chapter (one M&M chapter plus the matching Barash chapter covers 6–8 drugs); M&M dose tables are images on the page after their caption, so find them with `pdfimages -list` and read the rendered page; change a v1 value only when the books contradict it (both books, ideally), otherwise show the book's range beside it and list what neither book addresses. Record each drug in `content/drugChecks.ts`; never edit `content/appstore/drugs.v1.ts`. A `drugChecks` entry with empty corrections still makes `checkedDrug` return a copy, so tests of the pass-through must use a drug with no entry. Python heredocs that write TypeScript turn `\"` into `"`: use typographic quotes in such strings.
- 2026-12-05 (51st): a consent screen must not promise what is not built: E-05 shows each disclosure only once the feature is live and the provider facts are verified (C-16), and until then says plainly that nothing is sent. When a new flow reuses an older one (pasted plan → tonight's board), check how the older one fills missing fields: the board's silent defaults (D-33a) were only visible by reading `planFromLines` and `readyToLog` together. Test a first-time user (no earlier case, so no default site or attending) in the browser, not only the logic.
- 2026-12-05 (50th): write a golden set's expected answers before the first run and commit the first measurement as the floor; then fix gaps under a separate row with before and after numbers, and say in the test which rules were written after seeing the set. For de-identification, also write a small held-out set before adding rules, and run the detector over Gas's own library text (no identifiers in it) to count false positives: that check found two rule bugs (FiO2 read as the name "Fi"; hyphenated syndrome lists) that both golden sets missed. When an expected answer turns out wrong, correct it only with a cited reason and log the question (caudal = epidural, M&M ch 45; TESTFLIGHT-REVIEW 108).
- 2026-12-05 (49th): `npm audit fix` can rewrite the lockfile with nested majors (here React Native 0.88 and Metro 0.87 under `react-native/`) while the audit count stays the same; diff the lockfile's versions before keeping any audit fix, and prefer `npm update <pkg>` for an in-range patch. A Python helper that appends to a multi-line `related: [...]` list after `rstrip()` produced `"x",, "y"` (array holes, shown by Prettier as lone `,` lines); grep the diff for `^\+\s*,$` after such edits. Exact-list tests (blocks without Barash fields, allowed selection sources) must be extended, with a comment, when a row adds a legitimate new member; that is not weakening a test. Barash 9e ch 39's post-bypass infusion list prints epinephrine 0.1–1 µg/kg/min; treat book dose lists like Jaffe's and leave out a range that looks ten times off.
- 2026-12-04 (48th, later): `DRIVE-FILES.csv` lists 12.5 only under `2448_`, but 12.5 runs on into `2591_` (CDH to bariatric, lines 1–3161), which also holds 12.6 and the start of 12.7; check the next file's headings before closing a row. Jaffe's 12.x sections sometimes defer the anesthetic plan to another section (orchiopexy → 12.6; DORV → the matching lesion; Glenn/Fontan intraop text points to itself): build from the referenced section and log it in TESTFLIGHT-REVIEW.
- 2026-12-04 (48th): a chapter may point to a shared anesthetic section printed in a later chapter (10.4's femur pages use 10.6's lower-extremity section); grep the file for "Procedures covered" to find it, and cite both chapters. Never copy a figure that looks misprinted even into one page "for now": the 0.0125% bupivacaine copied onto the hip pages had to be corrected a row later. A product-copy test bans the word "withheld" anywhere in content, so clinical text must say "given after cultures", not "withheld until cultures". Summaries must not name specific blocks the chapter does not name; link them under related instead.
- 2026-12-04 (47th): Jaffe chapters that span two Drive files need both downloaded before mapping (9.0 ran from `1676_` into `1824_`); `download_file_content` saves the PDF to the tool-results folder, so move it into the scratchpad before `pdftotext -layout`. Python `json.dumps` writes lists as `["a", "b"]`; after prettier they span lines, so edit `related` lists by locating the entry, not by matching the one-line form. Write key-facts test patterns from the generated text, not from memory of it.
- 2026-12-04 (46th): Jaffe 8.4 puts one shared anesthetic section after the last procedure and points every procedure to it; write the shared text once as constants and add each procedure's own items. A shared section's "procedures covered" list can omit a procedure printed next to it (vault suspension): cite the section that does state the anesthetic (8.2) and log the question.
- 2026-12-04 (45th): a related id that points to a page planned for a later row fails the content test; link only to pages that exist, and add the link when the page is written. When a section refers to another section's anesthetic plan (8.1 robotic → 8.2 hysterectomy), cite both sources on the page.
- 2026-12-04 (44th): the gated commit (`[ $R -eq 0 ] &&`) stopped two would-be bad commits this run. Count a section's setups from the file (`grep -c 'jaffeSection: "6.3"'`) before writing the count assertion. Prettier wraps long `assert.match` lines, so a later `sed` on the original one-line form misses; edit after formatting.
- 2026-12-03 (43rd): `npm run check > log; echo $?; ... && git commit` commits even when the check fails, because `echo` resets the exit status. Capture `R=$?` and gate the commit with `[ $R -eq 0 ] &&`. Run the short-section script before the check. Jaffe's shared ERAS lines (e.g., ketamine at induction) can contradict a procedure's own advice; follow the procedure section and log the conflict.
- 2026-12-03 (42nd): `clean.awk` drops a section's introduction when it sits between reference lists (Jaffe 5.0's surgeon's perspective); read section intros from the raw pdftotext. `ledger.py start` sets a row in progress; to add only a note to a todo row, use `ledger.py todo '<item>' '' '<note>'`. Grep generated text for clauses you wrote beyond the source (positioning advice, equipment, timing) before each commit.
- 2026-12-03 (41st): a Jaffe section can run past the end of a Drive file; check the next file's first pages (here `579_` held the sleep apnea anesthetic section) before marking a section done. Grep `related` ids against existing setups before writing them (a guessed id fails the content test).
- 2026-12-03 (40th): when Jaffe gives a procedure no anesthetic section (tracheal resection), do not borrow a neighbouring procedure's anesthetic plan; use the procedure's own surgical text and the section introduction, and log the gap. Re-check generated setups for phrases you added beyond the source (positioning steps, equipment) before committing.
- 2026-12-03 (39th): run Prettier on named files only; `npx prettier --write content` reformatted the verbatim v1.0.0 files under `content/appstore/` (restored with `git checkout`). Replace patterns in generated arrays must allow `", "` spacing (json.dumps) and must target one setup, not every matching list. Blocks absent from textbooks can come from open-access papers found through PubMed; name case-report evidence as such on the page.
- 2026-12-03 (38th): Barash 9e ch 36 gives each block a full ultrasound procedure (position, scanning, appearance, needling, spread), so it is the best source for structured block fields; M&M ch 46 gives volumes and anatomy, and M&M's Table 16–3 is an image, so take drug ranges from Barash's text. Where two books differ (head rotation), show both with their names. Look at every probe photo full size for ID badges and wristbands before shipping.
- 2026-12-03 (37th): a site that calls its images "free to use" still has a licence page; read it before building (The POCUS Atlas is CC BY-NC 4.0, outside D-10) and record the owner's choice as a decision. On web, `Image.resolveAssetSource` gives no size, so store each bundled image's aspect ratio; and Prettier rewrites `1.8000` to `1.8`, so tests must not match number formats.
- 2026-12-03 (36th): the Drive list's chapter column is a guide, not a boundary: Jaffe 1.3 continues into file `300_` (thoracolumbar procedures and their anesthetic section), so check where a section really ends before marking it done. Jaffe can also contradict itself between a section's introduction and its anesthetic considerations (deliberate hypotension, dexamethasone in fusion): follow the newer introduction on the page and log the conflict in TESTFLIGHT-REVIEW.
- 2026-12-03 (35th): long Jaffe sections (1.1 has 16 procedures across two files) are best written and pushed in parts, marking the row in progress after the first part; check search ranking after each batch, since new summaries can outrank older titles.
- 2026-12-03 (34th): build the platform-independent half of a native feature first (parser, inbox, review queue, golden set) behind an interface the native module will fill; a golden set used to tune rules is not a held-out measure, so say so in the test and the ledger.
- 2026-12-03 (33rd): when the owner asks for a feature in chat, add the rows and a design memo first (plan before build); name the decisions it touches (Siri: D-07, D-13) and log the owner question rather than building around it.
- 2026-12-03 (32nd): count content with code (`npx tsx` over `caseSetups`), not by adding to the last handoff's number; a long-text page can also shift search ranking, so run the full suite after each content batch.
- 2026-12-03 (31st): a Jaffe section that says "see Anesthetic Considerations for X" may point to another section's shared text (7.9 → 7.3); download that file by ID and cite both sections rather than inferring the anesthetic plan.
- 2026-12-03 (30th): Jaffe has occasional misprints ("0.2–.05 mg", ">46 h"); never copy a number that looks wrong.
  Use the same figure from a sibling section if one exists, otherwise leave it out, and list it in TESTFLIGHT-REVIEW.

- 2026-12-03 (29th): where Jaffe's figure differs from a guideline the app already uses (bariatric tidal volume vs
  ARDS Network), state both with their sources on the page and list the difference for an attending; never silently
  pick one.

- 2026-12-02 (28th): Jaffe often writes the anesthetic considerations once for a group of procedures (in 7.7 the
  laparoscopic cholecystectomy section covers ulcer repair, fundoplication and Heller) and points to sections in other
  files (adrenalectomy → open adrenalectomy and pheochromocytoma). Read the shared section first; where a page applies
  shared advice to a procedure the source does not name, say so in TESTFLIGHT-REVIEW.

- 2026-12-02 (27th): the textbook-citation rule lives in two places (`tests/content.test.ts` and `content/validate.ts`);
  change both together and run the whole `npm run check`, not only the touched suites, before pushing.

- 2026-12-02 (26th): newer blocks (PENG, iPACK) are not in the studio textbooks; the PubMed connector's search →
  `convert_article_ids` (look for a pmcid) → `get_full_text_article` finds a trial or systematic review with the method
  in full. Cite it in `content/sources.ts` with its DOI and PMC id, and say on the page what the paper does not cover.

- 2026-12-02 (25th): M&M 7e ch 46 spans three Drive files (`1579_` upper limb, `1640_` terminal nerves and lower
  limb, `1676_` ankle, neck and trunk); read the whole chapter's files before marking a block as unsourced.
- 2026-12-02 (25th): Playwright on the web build keeps the previous screen's inputs in the DOM after a push; select
  `input:visible`, not `input`, when filling a form on the new screen.
- 2026-12-02 (25th): a new screen reached from Tools needs a special case in `entryRoute` (features/Discovery.tsx) and
  in the tool check of `tests/content.test.ts`; `appstoreRoutes` is for v1 screens only (its test expects `app/appstore`
  files).

- 2026-12-02 (24th): `pmc.ncbi.nlm.nih.gov` can answer curl with a reCAPTCHA page; the PubMed connector's
  `get_full_text_article` returns the same article's text reliably. Use it for PMC papers.
- 2026-12-02 (24th): `npm audit fix` reporting "fix available" does not mean a non-breaking fix exists; if it says
  "up to date", check `npm ls <pkg>` against the fixed version's major before adding a row to apply it.
- 2026-12-02 (24th): `tests/regional.test.ts` requires each block section to be substantive (over 80 characters);
  expand the content from the source rather than shortening the check.

- 2026-12-01 (23rd): a table an earlier run "could not find" may sit in the next Drive file of the same chapter
  (Barash Table 55-12 is on `4668_` p2, not in `4641_`); list every file of a chapter in DRIVE-FILES.csv before
  concluding a source lacks something. Check a rendered page (`pdftoppm -r 80`) before typing a table into code.
- 2026-12-01 (23rd): in the research environment PMC, doi.org and acgme.org answer, but www.cdc.gov (Akamai) and
  journals.lww.com return 403 to scripts, and pubs.asahq.org, www.ncbi.nlm.nih.gov and linkinghub.elsevier.com are
  refused by the proxy. Read CDC documents from their PMC copies. The PubMed connector returns abstracts only.
- 2026-12-01 (23rd): a new tool field needs a non-empty `unit` even when `unitFrom` supplies the real one
  (`tests/tool-framework.test.ts`).

- 2026-12-01 (22nd): the web-fetch agent resolves hosts through the same allowlist as curl here (www.cdc.gov, doi.org,
  journals.lww.com: ENOTFOUND); it is not a way round the network policy. The saved research environment cannot be
  selected by a session while its name has parentheses (GAS2-24).
- 2026-12-01 (22nd): check a planned calculator against its source before building it: G-40's "spinal by height" would
  have contradicted Chestnut 6e ch 26, so the finding went into the reference topic instead.
- 2026-12-01 (22nd): `tests/product-copy.test.ts` scans comments too; reword a comment rather than loosen the pattern.

- 2026-12-01 (21st): to prove a v1 screen unchanged across a refactor, dump `innerText` of every tab, chip and toggle
  from the web build before and after and diff (scratch script; 113 states). Web sliders ignore keyboard arrows in
  Playwright; click the `[role="slider"]` track at fractions of its width instead. Preferences in localStorage use the
  Store envelope `{"version":1,"data":{...}}`; a bare object is ignored.
- 2026-12-01 (21st): the diff found two v1 arithmetic errors nobody had listed (vasopressin rate 0.0 mL/hr, nicardipine
  total × weight). Write a fixture per preset, not only the default one.
- 2026-12-01 (21st): a session branch can start at `main` far behind the work branch; check `git log` of
  `claude/gas-2-0-plan-vpqc9l` first and fast-forward before building (this run started 141 commits behind).

- 2026-12-02 (15th): textbook equations are often images; `pdftotext` drops them. Find the page
  (`'phrase' in page` over `\f`-split text) and render it with `pdftoppm -f N -l N -r 70 -png` to read the equation.
  A banned-phrase test must cover word orders ("review pending" as well as "pending review").
- 2026-12-01 (14th): `npm audit` results change with the advisory database even when the lockfile does not; compare
  the lockfile first (`git diff -- expo/package-lock.json`) and log any new finding as a row. Never loop on
  `newCaseId` until unique: a fixed test random returns the same label forever; use `uniqueCaseId`.
- 2026-12-01 (14th): de-identification on pasted boards and lists needs shape rules the general de-identifier lacks
  (a name opening a board line, identifier column headers); measure them in E-03 (row D-32b).
- 2026-12-01 (13th): injected WebView scripts must be strings, not serialized functions (Hermes drops function
  source). They share one helper block (`HELPERS` in `fillScript.ts`); only `submitGate.ts` builds a script that
  presses Submit, and `tests/filing-safety.test.ts` checks that. To look at a component with no screen yet, add a
  throwaway route under `expo/app/zz-tmp/`, export, screenshot, and delete it before committing.
- 2026-12-01 (13th): ACGME's Case ID is free text the resident may have typed in other apps; never import it into Gas
  unless it is a Gas label (`reconcile.ts`).
- 2026-11-30 (12th): `services/data.ts` is Prettier-formatted, so multi-condition validator lines wrap; read the file
  before scripting an edit to it (an exact-match edit failed again this run and was redone).
- 2026-11-30 (11th): Playwright's `waitForEvent("download")` reads exported files from the web build; use it to check
  export contents (private fields present or absent) instead of trusting the code path.
- 2026-11-30 (11th): any new private field on a case must be added in four places: the validator, the never-copy
  list in `draftFromCase`, the template strip list, and the export's private-columns rule.
- 2026-11-30 (10th): derive explanations from the code that counts (D-19 runs every form choice through
  `minimumsCountedBy`) instead of writing them by hand; they then cannot drift apart.
- 2026-11-30 (10th): when a test's expected number is hand-computed, write the rounding rule into the test comment;
  the per-month figure rounds up to 0.1 on purpose (1.10 -> 1.2).
- 2026-11-30 (9th): when one action writes two stores (trash and log), write the copy first and the removal second, so
  an interruption duplicates rather than loses a record. A worker restart interrupted this run's end-of-session
  steps after the push; the pushed code was intact.
- 2026-11-30 (9th): accordion titles render with a "+" or "−" prefix; Playwright selectors on them must not anchor
  with "^".
- 2026-11-30 (8th): when a privacy check is added, search every save path for the field (here `note` and
  `procedure`): the older detailed form and the migration also wrote notes, not only the new confirm card.
- 2026-11-30 (8th): write identifier tests with a clinical-text negative case (BP 120/80, ratio 1:2, T8-T9, INR 1.4);
  the first version of the patterns had two bugs the tests caught.
- 2026-11-30 (7th): Prettier rewrites files after a session edits them; read the formatted text again before the
  next scripted edit (an exact-match edit failed this run on the reformatted `quickLog.ts`).
- 2026-11-30 (7th): make any "move" or "import" button idempotent inside the store update (recompute what is left
  there), not from the screen's last render, so a double tap cannot duplicate records.
- 2026-11-30 (6th): two case stores exist until D-03 (CaseRecord `gas:cases:v1`, AcgmeCase `gas:acgme-cases:v1`);
  anything that counts progress must pass both to `deriveRequirements(records, acgmeCases)`.
- 2026-11-30 (6th): Playwright on the web build can drive whole flows (fill fields, tap, read localStorage); use it
  to measure tap counts for L-04 instead of estimating.
- 2026-11-30 (5th): when the owner's answer could be read two ways, say which reading was applied in the final
  message; the D-28 reading was wrong and was reverted (D-30). Keep reversals in Corrections too.
- 2026-11-30 (5th): ASRA's "high dose" and "low dose" are defined by indication (Table 1), not tablet size; apixaban
  2.5 mg twice daily for atrial fibrillation is a high dose. Label rows by the guideline's definitions.
- 2026-11-30 (4th): a file the owner adds to the Drive is not in DRIVE-FILES.csv; one narrow `search_files` query
  (created after a date, PDF) found it without listing folders. Add its row to the CSV at once.
- 2026-11-30 (4th): two-column guideline PDFs scramble with `pdftotext -layout`; use plain `pdftotext`, join lines,
  then split on the grade markers ("(grade IIC)") to list every recommendation. Read the exact sentence before using it.
- 2026-11-30 (4th): for a corrected table, store which fields changed and test that list against the v1 data; the
  test caught an unlisted change in this run, and the Corrections rows were generated from the same data.
- 2026-11-30 (4th): the v1 anticoagulation table has 15 rows, not 16 as an earlier commit message and report said.
- 2026-11-30 (3rd): this run's environment reached neither acgme.org nor rapm.bmj.com nor doi.org (connection refused);
  PubMed via its connector works but lists the ASRA 5th edition without full text. Sources for Phase V need the
  research environment or files in the studio Drive.
- 2026-11-30 (3rd): stored case records keep the refurbishment's requirement ids (p12, bypass, block …); map them to
  rule ids (content/cases.ts) rather than renaming, or saved cases lose their credits.
- 2026-11-30 (3rd): expo-router tab folders were renamed with `git mv`; the route strings live in app/, components/,
  features/ and content/routes.ts. `content/routes.ts` + `app/+native-intent.tsx` map the pre-2.0 paths.
- 2026-11-30: the v1 screens are converted with `useLegacyStyles(makeStyles, CONTROLS)` (components/ui/legacyPalette.ts):
  the v1 colour names resolve to tested tokens, and CONTROLS lists the screen's own tap targets for 48/64 pt sizing.
  Content hex colours (crisis protocols) go through `resolveV1Color`; content files stay verbatim. Prove each screen
  with the contrast audit and a text diff of the before and after web builds (both were identical on all six).
- 2026-11-30: with a Pressable, set `onLongPress` when holding should repeat; otherwise `onPress` also fires on release.
- 2026-11-30: the owner merged the 2.0 branch into `main` (PR #7, 3a6fb9c); the branch was fast-forwarded to `main`
  and work continues on it. `main` now holds the 2.0 tree; the v1.0.0 root-level source is in history (e2ff2c7).
- 2026-11-29 (2nd): B-26 said review badges were removed, but the refurbishment screens still had "CLINICAL REVIEW
  BUILD", "PENDING REVIEW" and "Review build". Trust a test, not a commit message: `tests/product-copy.test.ts` now
  scans every product source file.
- 2026-11-29 (2nd): expo.dev and docs.expo.dev are not reachable from the cloud environment (connection refused);
  developer.apple.com, claude.com and nodejs.org are. EAS prices are therefore unverified in ADR-004.
- 2026-11-29 (2nd): Anthropic prices for the cost model came from claude.com/pricing (opened 29 Nov 2026):
  Haiku 5.5 $0.10/$0.50, Sonnet 5.5 $2/$10, Opus 5.5 $4/$20 per million tokens; batch 50% off; web search $10/1,000.
- 2026-11-29 (2nd): `npm audit fix` without `--force` is safe here (lockfile only, expo patch bump); everything left
  needs an Expo SDK major (B-06a).
- 2026-11-29: the v1.0.0 app has **13** crisis protocols, not 26: `grep -c "title:"` also counts `subtitle:`. Count by
  `id:` or by importing the data in a test (`tests/appstore-parity.test.ts`).
- 2026-11-29: the v1 screens were tab screens with no header; under `app/appstore/` they need the stack in
  `app/appstore/_layout.tsx` for a back button.
- 2026-11-29: tool catalog entries must resolve to a tool definition or a route (`tests/content.test.ts`); new routed
  tools go in `appstoreRoutes` (or a successor map).
- 2026-11-29: the refurbishment had changed the bundle ID to `app.anesthassist-medical-suite`; it was set back to the
  App Store's `app.rork.anesthassist-medical-suite`. Check `expo/app.json` after any merge from old branches.

- 2026-11-28: the owner restored `main` to the 25 Feb 2026 snapshot the same day this session began; the prompt
  described the refurbishment layout (`expo/`), which is now only on `backup/pre-appstore-rollback` and
  `codex/gas-refurbishment`. Always check `git log main` before trusting a path in a prompt.
- 2026-11-28: the Default environment allowed only package registries; this session's environment
  "Anesthesia studio (research access)" adds capnolog.com, acgme.org, apps.apple.com, chromewebstore.google.com,
  fda.gov, developer.apple.com, supabase.com, firebase.google.com, developers.cloudflare.com and others. apps.acgme.org
  is **not** allowed (do not add it: Gas must not access ACGME systems from a server, and a cloud session is one).
- 2026-11-28: apps.apple.com returns HTTP 429 after a few quick requests; wait a few seconds and send a browser
  user-agent.
- 2026-11-28: lag-anesthesia-subi uses Cloudflare Workers with Durable Objects, not D1.

- 2026-12-16 (run 144): **a v1 value is corrected in `content/drugChecks.ts`, never in `content/appstore/drugs.v1.ts`.**
  The v1 file is history and `tests/drug-checks.test.ts` pins it verbatim; `corrections` on the check is what the
  screens render. Editing the v1 file directly looks right and fails the parity test. A corrected dose field also
  needs `doseSources`, or the D-86 source-line test fails ("a corrected dose names its source"), and the drug's name
  must be added to the expected list in "only the contradicted v1 values change".
- 2026-12-16 (run 144): **a date inside new library text can break `eval:deid`.** The false-positive counter is pinned
  (82 spans then, 60 now, after E-03f), and "16 December 2026" in a drug note flagged as a DATE, taking it to 83. Put
  the date in the source registry (`checked:`) and say "when this page was checked" in the body. When the count moves
  because a detector changed, re-pin it with the measurement in the comment; never raise the pin to fit new text.
- 2026-12-16 (run 144): **the de-identifier runs on the server too.** `expo/utils/deidentify.ts` is copied into
  `supabase/functions/_shared/` by `npm run gen:case-build`; change the app copy and test E-33c fails until the copy is
  regenerated, and the function needs a redeploy before the hosted route behaves like the app.
- 2026-12-16 (run 144): a de-identification false positive on the library text is worth reading, not just counting.
  The 22 "dobutamine" spans had been inside the pinned 82 since the drug page was written, and they meant a pasted plan
  lost the word. Ask what each flagged span is before accepting the pin.
- 2026-12-16 (run 144): a Python heredoc that inserts a "Gas follows" section must replace the `],` that closes the
  `textbook` array as well, or the file gets a second array terminator; `npx tsc --noEmit` catches it at once.
- 2026-12-16 (run 144): a drug check's new section may or may not reach the catalog hash. A drug with a refurbished
  twin (rocuronium, droperidol, naloxone) renders its check through `features/DrugDetail.tsx`, outside the hash; one
  without a twin (vecuronium, promethazine) also gets an `rx-` catalog page, which the hash covers. Diff the catalog
  JSON before updating the hash either way.
- 2026-12-16 (run 144): DailyMed's `spls.json?drug_name=` search returns oral and combination products first. Filter
  the titles for INJECTION, or ask for the injectable name ("promethazine hydrochloride injection"), and expect some
  drugs to have no current US label at all (pancuronium returns nothing).
- 2026-12-16 (run 144): a subagent's label read is a report, not a record. Three of the six opioids were re-read in the
  main tree before any edit; the other three became rows V-D52v and V-D52w, marked unverified, rather than content.
- 2026-12-25 (craft C0b): `npx expo prebuild` runs its own `pod install`, which fails with "Unicode Normalization not
  appropriate for ASCII-8BIT" when the shell has no locale. Run `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 pod install`
  in `expo/ios` afterwards and export `LANG` for every `xcodebuild` call.
- 2026-12-25 (craft C0b): `npx expo install <packages>` exits 1 in this project because it cannot write plugins into
  the dynamic `app.config.ts`; the packages are installed all the same. Read `package.json`, not the exit code.
- 2026-12-25 (craft C0b): Metro started with `CI=1` serves its cache and never rebuilds after a file edit. A Metro
  that agents edit against is started without it.
- 2026-12-25 (craft C0b): one Mac with 16 GB runs two simulators well and three badly. A lock folder per device
  (`mkdir` as the lock, at most two held) kept eleven agents from driving one device at once; a Metro log shared by two
  spikes cannot say which device wrote a line, so each agent copies its own line range as it goes.
- 2026-12-25 (craft C0b): build the native candidate once in one worktree (prebuild, pods, Debug and Release apps) and
  put spike JavaScript in a second worktree served by Metro; a spike that needs no new native code then costs no
  build. The three Release apps of S1 are one binary with three bundles, so they compare bundles, not binaries.
- 2026-12-25 (craft C0b): on a Debug development client the launch link leaves a "Page not found" screen at the
  bottom of the stack, and a share from a killed app did not land on its route (one try each on iOS 26.2 and 27.2;
  cause not isolated: the client's launcher, or the app's cold-start routing). Quick actions and App Intents did
  arrive from a cold start there, because they are read after mount. A Release build decides the share-in case.
- 2026-12-25 (craft C0b): a spike protocol's pass numbers are proposals until the lead accepts them, and the record
  must say which was applied. Two checkers caught a no-go resting on an unaccepted number and a "applied as written"
  that was true for a different strategy than the one chosen. Every result here was read by a second agent told to
  refute it; six of the nine candidate-build results (S2, S3 sheets, S4, S7, S8, S11) did not hold as written and
  were recorded in the checker's corrected form.
- 2026-12-25 (craft C0b): look at the simulator before a lock or app-switcher check. Gas SE had the app lock off, which
  would have made every switcher result on it meaningless; and Face ID enrolment set after the app launches brings up
  the system passcode prompt instead of a match.
- 2026-12-26 (craft C1): a unit that changes how text is drawn needs its close test written as what may differ,
  not "screenshots differ only in leading". C1.4's shots differed in weight, size and two shapes, all intended; the
  ledger says so in those words because a reviewer asked.
- 2026-12-26 (craft C1): run every browser script of §3 at each END, not only the gate. Two had gone stale days
  earlier (S-864) and nobody had run them; a failing script that nobody runs reads as a pass.
- 2026-12-26 (craft C1): a builder's "nothing changes" is a claim to test. C1.3 failed review five times on untrue
  record statements, never on behaviour; C1.4's brief forbade the phrase unless checked and passed on its second read.
- 2026-12-26 (craft C1): when a unit's review loop runs out, a second small workflow (fix, then an independent verify)
  closes it faster than restarting the unit.

## 7. Open questions

See [owner review](OWNER-REVIEW.md) and the session log `ops/audits/ultracode-s1-needs-owner.md`. **New in UltraCode session 2:** the "Asked at the pause" list and GAS2-S2-1 to GAS2-S2-8 (Today's Preferences entry, the first-screen budgets of Today and the case page, the colour of three warnings, rebuilding units after a failed review, the dose size, no large number on inhaled agents, Crisis from the native sheet); GAS2-U16-1 is built with its default (a). **New in UltraCode session 1:** GAS2-HQ-2 (urgent: the repository is public and holds about 313 textbook Drive IDs since D-94; restrict the files in Drive first), GAS2-U16-1 (title caps at accessibility sizes; default a), GAS2-U18-1 (rebuild U1.8 next session; default yes), GAS2-S1-1 (three readings to confirm, low), and hold GAS2-HQ-1 step 2 (studio-hq still holds S-01 to S-05 and the textbook guide, S-104). GAS2-SMTP-1 is done (the Gmail sender was saved; C-32 waits on a code in a real inbox). New in run 146: GAS2-Y05B-1 (two long lap chole Watch for items; default leave them whole). Open after 15 Dec: GAS2-SMTP-1 (custom SMTP so the sign-in email carries a
code), GAS2-PROD-2 (set up gas-prod before any production build), the throwaway-account delete test on gas-dev,
GAS_ALLOW_EVAL_TOKEN on gas-dev, the written ZDR confirmation (D-67), GAS2-S007-1 (explained in plain words), D-31 after
V2 (D-73). GAS2-S004-1 keeps Full until the training-year mapping is confirmed. The owner runs the signed TestFlight
build (`testflight` profile).
Y-16 asks for comments on the six scenes. X-14 asks which V3 themes should advance. J-K33a and X-10 retain their
defaults. Keep D-52 recommendations in place, including the GAS2-07 thresholds. Faculty review and names are due
before public launch under D-25 and D-32. Free offline access, the App Store identity and v1 availability stay intact.

## 8. Files to know

| File | What it is |
|---|---|
| `ops/BATON.md`, `scripts/pickup.py` | Live edge of the run in hand; pick-up report after a model switch (`ops/guides/MULTI-MODEL.md`) |
| `ops/RUNLOG.md` | Per-run history (newest first) |
| `ops/v3/`, `ops/prompts/V3-PLAN.md`, `ops/prompts/V3-INTAKE.md` | Gas 3.0 planning: brief, plan inbox, roadmap, prompts |
| `ops/LEDGER.md` | Source of truth for remaining work (874 rows on 13 Dec 2026) |
| `ops/PLAN.md` | Goals, phases, build order, risks |
| `ops/DECISIONS.md` | Owner decisions; never re-ask |
| `ops/OWNER-REVIEW.md` | Open questions; §E paid-features list |
| `ops/PARITY.md` | Feature matrix vs Capnolog and others, sourced |
| `ops/ACGME-RULES.md` | ACGME terms, minimums, counting rules, form field list |
| `ops/adr/ADR-001-acgme-filing.md` | Filing architecture |
| `ops/adr/ADR-002-privacy-phi.md`, `ops/THREAT-MODEL.md` | Privacy, de-identification, threats |
| `ops/adr/ADR-003-backend-accounts.md` | Backend choice |
| `ops/adr/ADR-004-build-release.md`, `ops/guides/BUILD-MIGRATION.md` | Build and release on EAS; the owner's step-by-step |
| `ops/adr/ADR-005-ai-features-budget.md` | AI features, model routing, per-user and agent budgets, evidence scale |
| `ops/design/IA.md` | Tabs, tap budgets, route map |
| `ops/REGULATORY.md` | FDA CDS and App Store fit per feature |
| `ops/FEEDBACK.md` | Feedback log (empty) |
| `expo/docs/REFURBISHMENT.md`, `CLINICAL_REVIEW.md` (D-12 note at the top), `HISTORICAL_DRUGS.md`, `IMPLEMENTATION.md`, `VERIFICATION.md` | Earlier audit, review notes, drug inventory, verification record |
| `expo/content/appstore/` | v1.0.0 content verbatim (drugs, crisis protocols, ACGME rows, types) and `library.ts` (catalog entries, routes) |
| `ops/knowledge/anesthesia/FEATURE-MINING.md` | Textbook chapter → feature table and catalog |
