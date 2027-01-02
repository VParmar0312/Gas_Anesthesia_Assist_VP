# Handoff: Gas 2.0

Rewritten 31 December 2026 (row S-964). What a new session or another model needs and cannot see in the code. Overwrite it, never append:
only the newest numbers stand here, and a lesson stays only while it can still bite. At most 3,600 words (`ledger.py check`). Older text is in git.

## 1. Where to start

Read `AGENTS.md`, `ops/BATON.md` (what is in hand, the next step), `ops/ROADMAP.md`, sections 3 and 6 here, and your own rows: `python3 scripts/ledger.py show K1`.
The run plan is `ops/prompts/CRAFT-PROGRAM.md`; it runs on sections 4 and 5 of `ops/prompts/ULTRACODE-PROGRAM.md`. The prompt for a session, and the one after a
switch of model: `ops/guides/MULTI-MODEL.md`.

**The craft program is frozen, so it names old papers.** Read: OWNER-REVIEW and OWNER-LIST as `ops/FOR-REVIEW.md` (answers in `ops/FEEDBACK-LOG.md`); FINISH-LINE-MAP as
`ops/ROADMAP.md`; TESTFLIGHT-REVIEW as `ops/CLINICAL-REVIEW.md` and `ops/guides/PHONE-PACK.md` (the item numbers are kept). RUNLOG is in git only:
`git show 04f099c:ops/RUNLOG.md`, as is every paper deleted that day. `ops/v3/PLAN-INBOX` is made by the first plan put into it.

## 2. Where things stand

The branch in hand and what is not merged are in the baton. What the code does not tell at a glance:

- **Two motion engines, one kit (C3.1).** `GAS_MOTION_ENGINE` is `legacy` (default) or `reanimated`, chosen when the bundle is made. Every named motion is in
  `components/ui/Motion.tsx`. Reanimated, Worklets and gesture-handler are imported in `components/motion/` only. The owner's measurement picks the engine
  (`ops/guides/MEASURE-ENGINES.md`).
- **Crisis.** Nothing that leads to Crisis mounts a motion engine (`StaticScope`, `features/CrisisWay.tsx`). `components/ui/Pressable.tsx` follows every finger by its
  number, so Crisis opens while other fingers rest on the glass (S-895, confirmed on the owner's phone). A save that ends as Crisis is pressed never takes it away
  (S-898). While iOS slides a sheet (0.5 to 0.6 s) no app gets a touch; Gas cannot cure that (S-899).
- **Sheets.** Starting totals, Wrap up and About your training are the iPhone's own sheets and routes (`features/useSheetRoute.ts`). `content/sheetHold.ts` holds what was
  typed in memory for half an hour of the same day.
- **expo-router keeps a stale copy of a route's parameters (S-900).** `expo/scripts/patch-router.js` mends it after `npm ci`. Run it once where `node_modules` was copied.
- **Crash texts.** `expo/index.ts` loads `services/crashGate` before the router. A crash reports its kind and place, never the words (S-821).
- **Built and switched off:** the system's own bar items (`NATIVE_BAR_ITEMS`, S-878: after a change of light and dark Crisis stood at 1.4 to 2.3:1); a dose for the typed
  weight (S-098); dictation (D-82).
- **Deployed.** App Store: v1.0.0. gas-dev: `case-build` v13 (22 Dec 2026). Its de-identifier is older than the repository's, so it can refuse text that Gas now allows
  (HTTP 422). D-166 holds test server changes and paid checks. gas-prod must be set up before a store build (L-27).
- **Not tried yet:** iOS 18 (no runtime on this Mac, S-840); what `ops/guides/PHONE-PACK.md` lists; the live ACGME form (row D-31, with a resident, after C7).

**Risks still open:** ACGME changes its form (structure check, then copy the fields by hand: ADR-001 sections 5 and 7). App Review 1.4.2 on dose features
(`ops/REGULATORY.md`).
The de-identifier misses a name (K1). Nobody has filed on the live form with Gas yet. No clinical reviewer is named yet (D-25).

## 3. Starting checks

K1 lead on 2 January 2027. App unchanged since 578a029f. Node here and on EAS is 22.23.5.
The private T-K1.1 trial passed 5,141 tests and failed independent review. Never apply v23. Start at S-1021 in `ops/audits/craft-k1/recovery.md`.

| Command | Expected |
|---|---|
| `cd expo && npm ci` | exit 0; prints "S-900 put right" or "already put right" |
| `npm run check` | types and lint 0 problems; 5,057 of 5,057 tests; content valid |
| `npm run test:e2e` | 208 of 208 on both engines |
| `npx expo export --platform web` | exit 0 |
| `npm run eval:deid` | 252 of 252, 0 missed, 0 false positives |
| `npm audit` | exit 1, 10 moderate, 6 high, 0 critical (S-848, S-999) |
| from the root: `python3 scripts/ledger.py check` | exit 0 |
| `python3 -B scripts/test_testflight.py` and `python3 -B scripts/test_ledger.py` | 28 and 9 OK |
| `python3 scripts/testflight.py check` | exit 0 on the clean lead. No mock origin in 105 files. No update or build sent. |
| `bash scripts/gate.sh . <out dir> [legacy or reanimated]` | GREEN 13 of 13, journeys 20 OK, 0 stopped; about 14 minutes alone on the Mac |
| `python3 scripts/pg-migration-check.py` | needs PostgreSQL 16, which this Mac lacks; last run 45 ok lines, 10 migrations |
| GitHub "Verify app" | K1 green at 51ace723 (53260294357). Main green since 31 Dec 2026 (S-826). |
| `node ops/audits/craft-k1/kit/case-replay.cjs` | Known exit 1. On the lead 37 of 297 checks fail. In private v23, 81 fail. See S-996, S-1018 and S-1020 to S-1025. |

Inside the gate: accessibility 0 on 28 routes, swipes 48 of 48, 278 doses in the unit-wrap check with 0 misses, surface budget 0 enforced failures.
Beside another server give the gate `GATE_PORT_BASE=8411`. `npm run release:check` exits 1 by design (665 entries lack approval and matching fixtures, D-12).

**Browser scripts outside the gate.** Run all at session end. The first K1 run at 836d03cf passed 44/48.
All four failures passed on targeted reruns (S-1011 to S-1013). Both engines then passed at 578a029f.
From the root, with `export NODE_PATH="$PWD/expo/node_modules"`, `D=expo/dist`, `O=<scratch folder>`:

```sh
for n in note favorites add-to-case section-state checklists checklist-versions case-list-edits board-staff prefs-entry \
  file-screen item-tools header-title-fit shared-values or-dim-tool s4-f3 s4-w2 s4-g3 s6-crisis-dose s6-crisis-age dose-for-weight \
  not-my-case s7-dose-jump offline-crisis second-tap bug-bash-taps tool-tray capsule header-crisis; do node scripts/$n-check.js $D; done
for n in editor shift states; do node scripts/$n-audit.js $D; done; OUT=$O node scripts/case-stage-audit.js $D
node scripts/surface-budget.js $D --ax5; node scripts/screenshots.js $D --port 0 --out $O; node scripts/style-inventory.js $D
node scripts/render-check.js $D --port 0 /today /plan /or /log /library /library/drug-1 /library/setup-lap-chole /capture /or/crisis/mh
OUT=$O node scripts/contrast-audit.js $D standard; OUT=$O PREFS='{"contrast":"increased"}' node scripts/contrast-audit.js $D increased
node scripts/dynamic-type-check.js $D --port 0 --route /log --text "Resident case log" --scale 3.571   # also /library/drug-1 "Dosing context"
node scripts/crisis-large-text-check.js $D --port 0 --check sources
(cd expo && npm run readability -- --json $O/blocks.json); node scripts/line-audit.js $D $O/blocks.json $O/lines.json   # 10 minutes
node scripts/quick-lines-check.js $D $O/blocks.json; node scripts/notice-count.js $D --out $O/notices.json
(cd expo && EXPO_PUBLIC_GAS_CRASH_PROBE=1 npx expo export --platform web --output-dir $O/probe); node scripts/safety-net-check.js $O/probe --port 0   # 34 of 34
node scripts/perf-check.js $D --port 0 --cases 0,300,1000   # alone. Log with 1,000 cases 1,173 ms, Plan 595 ms
```

All exit 0. **Known exit 1:** `crisis-large-text-check.js` with no `--check` and with `--check fold` (S-192, C9.3), and `dynamic-type-check.js --words all --scale 3.571`
on
`/or/crisis/mh` (30 of 261 words split, S-199); with `--app-scale` also on `/library/setup-lap-chole` (24 of 504) and `/catalogue` (2 of 1,034).

## 4. Builds, updates and the backend

- `ops/guides/TESTFLIGHT-LOOP.md` holds the rule for builds and over-the-air updates. The runtime strings are in `expo/tests/runtime-version.test.ts`: append an entry,
  never edit one. The owner signs out of Expo after every build or update (D-165).
- Updates are on only in a build EAS makes with the `testflight` or `development` profile. A build or export made on the Mac has them off.
- `expo/utils/deidentify.ts` is copied to `supabase/functions/_shared/` by `npm run gen:case-build`. Regenerate locally. Keep gas-dev unchanged (D-166).
- Supabase commands run from the repository root. A deploy by an agent needs the owner's yes for that function and that project; only then `--yes`.
- In a cloud session every request to gas-dev carries the evaluation token: a 200 costs money. Stay local during the hold.
- Save every paid answer (`npm run eval:ai -- --save <file>`); `--replay <file>` scores it again for nothing.

## 5. Reading sources

- Textbooks: `ops/knowledge/anesthesia/HOW-TO-READ.md`. Never open `FEATURE-MINING.md` or `REFERENCE-INDEX.md` whole.
- FDA labels: `curl` on `dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=...`, then `/spls/<setid>.xml`. Filter titles for INJECTION. Some drugs have no US
  label (pancuronium).
- `ahajournals.org`, `cpr.heart.org`, `journals.lww.com` and `pubs.asahq.org` refuse scripts. The AHA 2025 sheets are in the Drive folder. For papers use the PubMed
  connector: a PMC article comes whole, others as an abstract. An abstract that does not state the claim is not a source for it, and abstracts rarely give a label's
  maximum.
- Jaffe: a section can run into the next file, and often points to an anesthetic plan printed elsewhere. Read that one and cite both. A procedure without a plan borrows
  none.

## 6. Lessons that still bite

**Simulator**
- Look with your own hands first, then run the gates. Two green gates do not show what a finger does.
- Three simulators at once are one too many for 16 GB. Shut idle ones down; no Xcode build while builders run.
- Any Release build made here opens the live ACGME site on `/file`, whatever the mock variable says. Build simulator Release apps only in a throwaway worktree with
  `acgmeHostMode` off, and let no driver tap by a loose name.
- A cold start is `xcrun simctl launch --terminate-running-process <device> <app>`, the option before the device. After it nothing restarts. Log the process ids.
- Start Metro with `npm run sim:metro`, never with `CI=1` (it then serves its cache for ever). Relaunch the app before judging an edit: Fast Refresh keeps old styles.
- The app lock is on by default. Enrol before Gas starts: `simctl spawn <id> notifyutil -s com.apple.BiometricKit.enrollmentChanged 1`, then `-p` the same name. Match
  with `-p com.apple.BiometricKit_Sim.pearl.match` (SE: `fingerTouch.match`). Before a switcher check, make sure the lock is on.
- Pro Max (27.2): enrol again just before, start the match in a loop, then tap Unlock. If the passcode sheet comes, close it and repeat; a picture of that sheet proves
  nothing.
- A headless simulator hides the software keyboard until `AutomaticMinimizationEnabled` is false and Gas is started again.
- Launch the development client before `simctl openurl`, or it times out. It leaves "Page not found" under the first page. Only a Release build shows how a link or a
  share opens a killed app.
- S-1029. The 51 K1 frames at 5077dd98 match 42 unlocked routes in `scratch/ultracode/c0b/native/baseline`.
  Compare against that folder. The two iOS 26.2 simulators ran the 578a029f app code. See the recovery audit.
- Look at every picture of a matrix. One run shot a stuck sheet 51 times. States a unit adds (an answered score, an open sheet) are on no route: open them by hand.
- Let a driver's resting finger tremble by 1 to 3 pt, and let two fingers land in one frame. `tests/random-fingers-s895.test.ts` found in seconds what four hand-written
  lists had missed.
- Test a bar after a change of light and dark, by hand drags, on the SE, the 17 Pro and iOS 27, beside a build of `main`.
- After `npm ci`, run `LANG=en_US.UTF-8 APP_VARIANT=development EAS_BUILD_PROFILE=development pod install` in `expo/ios`.
  S-1006 traced missing PrivacyCover and PhoneBackup types to stale Pods (0 → 4 references each). For simulator Debug use
  `CODE_SIGN_IDENTITY=-`. Disabling signing broke Keychain access. `npx expo install` exits 1 here though it installs. Read `package.json`.
- iPhone Duo: `simctl io <id> screenshot --display=1` is the closed screen, `--display=3` the open one.

**React Native and iOS**
- The web export hides: where iOS breaks a line (after a slash: "2 mg/" then "kg"), the font scale (always 1), the keyboard, and a `<View>` inside `<Text>` (drawn too
  high and clipped; use a nested `<Text>`).
- A child whose flex changes with the text size takes `rowFill` (`constants/theme.ts`). A growing box with `flexBasis: "auto"` needs a `minWidth`. Full-width items go in
  a column, not a wrapping row.
- React replays events: a state set while drawing can come back old. Keep in the state what it belongs to and compare (`tests/set-while-drawing.test.ts`).
- `useState(prefs.x)` reads the default before the store has loaded. Derive it from the store until the user picks.
- A notice inside a part that a store change removes is gone at once. Draw the result from the store.
- A blurred screen still renders when the path changes: whoever reads `usePathname()` checks `navigation.isFocused()`.
- Use the kit's `ScrollView`; iOS leaves the offset alone when a page gets shorter.
- Never lay OR's page under the crisis list: Back returns to the page Crisis was opened from (S-314, S-884).
- A line added to a card on Today is paid for by what stands below. Look at the SE in glove mode and at 1.24x text.
- Scripts for the ACGME page are strings; Hermes drops the source of functions.
- Two files whose names differ only in case break the Mac build (`tests/file-name-case.test.ts`).

**Cases, storage and filing**
- A new store needs `services/data.ts`, the backup format (an optional field) and export and restore in `about.tsx`. A new private field on a case needs the validator,
  `draftFromCase`, the template strip list and the export's private columns.
- A page and a log row that ask the same thing get the answer in one write (`answerLogged`). Two writes: the copy first, the removal second (ADR-007 section 10).
- Prove a storage change with a kill at chosen moments (`scripts/kill-test.py`) and with storage that refuses. A refused write leaves the typed text on the screen and
  says so.
- Anything that drops a lock round a value split over several Keychain items must queue by key. Test with a slow store.
- Submit is saved before it is sent and never sent again by itself. A row missing on ACGME's list does not prove that nothing arrived. A value ACGME's page chose by
  itself is nobody's answer: hold and ask.
- "Same day" and "same id" are weak keys. Test a hold over two phones, a backup and a pasted CSV. Walk every state in a small model (`tests/filing-mark-s655.test.ts`),
  not a list of cases.
- Nothing saved for reuse (template, set) may carry a patient's part to the next case.

**Gate and Mac load**
- One heavy command at a time, a gate alone. Over a load of 100 a good commit goes red. Time tests count the processor's work (`tests/helpers/speed.ts`).
- Read the result before the commit. `echo` or `;` after a check hides its exit code, and a wait that timed out is not a finished gate. Use `R=$?` and `[ $R -eq 0 ] &&`.
- Do not export while an audit serves `expo/dist`. Journeys that time out under load: run them again by group (`review-journeys.js <dist> --only logger`).
- A script nobody runs reads as a pass; five went stale unseen. After a change to presses run `second-tap-check.js` and `bug-bash-taps-check.js`; after dates or Start a
  case, `overnight-audit.js`.
- A check can pass on a broken app: one counted words that the page underneath supplied. Show each new check failing with the fault put back, and run new tools on the
  real thing.
- Gas ignores a second tap that comes within a moment of the first; scripts tap at a person's pace. A built-in starter asks for ASA and age first
  (`scripts/answer-starter.js`, `answeredStarters` in the fixtures).
- In Playwright the page underneath stays in the DOM: use `input:visible` and assert the address. Drive swipes with touch events. Seed storage as
  `{"version":1,"data":{...}}`; a bare object is ignored.
- Before changing a line, search the tests for it. Prefer tests of what is drawn over tests of source text.
- A Python heredoc turns `\b` and `\"` in TypeScript into other characters. Use a raw string.

**Typed text and its readers**
- Three answers: right, wrong, cannot tell. After a "no" or a "possible", or when two numbers disagree, leave the field blank and ask. A wrong field on the ACGME form is
  worse than an empty one.
- Before changing a rule, run old against new on thousands of made-up lines, both ways, and read each change. Versions that passed every test still had severity 4 faults.
  The kit's own lines repeat: "0 lines worse" there proves little. Give each reader a generator, keep every reader's lines, score each later rule on all of them.
- Mending one privacy fault has made new ones. A new removal rule runs after the old ones, so it can only take more away; an early rule that takes part of a name blocks
  the one that takes it whole.
- A short saved surname sits inside words ("Lee" in "sleeve"), and some surnames are words (Stone, Long). They need a title or a cell of their own.
- A held-out set is honest once. Write the label rule, then the answers, commit, run once; the first run is the real number. List what you looked at while designing and
  drop it.
- The de-identifier may flag at most 60 spans in Gas's own Library text. New text that trips it is often a date, an author's surname or "miss": read the span, then mend
  the rule or the wording. Never raise the pin.

**Subagents and worktrees**
- Four builders at once is the useful limit. Two units that touch one file: land the larger first, then the other by hand; tell each builder the other's files.
- Copy `node_modules` (`cp -Rc`), never link it: a link once put a second React in the bundle, or built the main checkout's `app/`.
- A report is a claim. Read every changed assertion in a patch (one agent lowered a floor), open each number again, and test sentences such as "nothing changes".
- Who did not build it reads it, with lines of their own; that found a fault in every unit of C3. A mend made after the last review is new code and is read again. Read
  the merged units together too: faults stood between two that had each passed.
- Stop after the third fix of one fault and take the older way. If a review keeps finding small things, settle the safety core and make rows of the rest.
- Agents have committed in the main checkout, dropped a stash that was not theirs, deleted others' scratch and left stray files. Look at `git status` and `git reflog`
  before every commit.

**Clinical pins**
- A v1 drug value is corrected in `content/drugChecks.ts` (`corrections`, `doseSources`) and in the expected list of `tests/drug-checks.test.ts`, never in `drugs.v1.ts`.
  Crisis steps and calculators were corrected in their own v1 files; only the lead does that. Each change has a line in `ops/CORRECTIONS.md`.
- Checklist wording is pinned in four places: `content-hash.test.ts`, `curated-labels.test.ts`, `fixtures/todo-labels.json` (text only, never the labels),
  `case-checklists.test.ts`. The same sentence can stand in two setups. Diff all lines before and after.
- Compare the catalog JSON before touching the content hash. A drug with a newer page draws through `features/DrugDetail.tsx`, outside the hash; one without also gets an
  `rx-` page, inside it.
- Never say what a page shows from the code. Open the section on the export and read it; `DrugDetail` puts the label's fact before the v1 field.
- A split or a cut can change meaning ("Hold:" lost from "Low dose: at least 36 hours"). At 393 px a checklist line holds 32 to 36 characters: measure wordings with
  `scripts/try-lines.js`.
- The citation rule stands in `tests/content.test.ts` and `content/validate.ts`: change both. Product text and code comments may not say "withheld" or name a review
  status (`tests/product-copy.test.ts`).
- Never copy a number that looks misprinted. Check a planned tool against its source before building it. A tool's result copied into notes passes the tool's own input
  reader.
- Look at every probe photo full size for badges and wristbands. "Free to use" on a site is not a licence: read its licence page (D-10).
- A new summary or alias can push another page down in search. Run the whole suite, make the alias narrower, and leave the other page's test alone.

**Papers**
- Write what is on HEAD, not what was planned. A row or a commit message has claimed more than the code did several times.
- Measured numbers come from a full run after the last commit. For a unit that redraws text, the close test names what may differ.
- A rule kept only in a scratch folder is lost: put it in the repository.

## 7. Open questions

For the owner: `ops/FOR-REVIEW.md`. For a physician, before launch: `ops/CLINICAL-REVIEW.md`. Any session that adds or questions clinical content adds a line there
(D-32); it never blocks a row.

## 8. Files to know

| File | What it is |
|---|---|
| `ops/BATON.md`, `scripts/pickup.py` | The run in hand; the report after a switch of model |
| `ops/ROADMAP.md` | Sessions, status, what waits for whom. Made by `scripts/ledger.py` |
| `ops/LEDGER.md`, `ops/LATER.md`, `ops/archive/LEDGER-DONE.md` | Open rows of 2.0; later rows; done rows. Rules: `ops/standards/LEDGER-SPEC.md` |
| `ops/DECISIONS.md`, `ops/FEEDBACK-LOG.md` | The owner's decisions, never asked again; the notes given and what was done |
| `ops/CORRECTIONS.md` | Every change to clinical wording, with its source |
| `ops/prompts/CRAFT-PROGRAM.md` | The run plan. Never edited (D-123); old names in section 1 here |
| `ops/design/FLOWLINE-2.md` section 13, `ops/audits/craft-k1/decisions.md`, `ops/audits/craft-k2/` | The lead's rulings by unit: read the unit's part before you change its files |
| `ops/ACGME-RULES.md`, `ops/adr/ADR-001-acgme-filing.md` | ACGME terms, minimums, form fields; how filing works |
| `ops/adr/ADR-002-privacy-phi.md`, `ops/THREAT-MODEL.md` | Privacy, de-identification, threats |
| `ops/adr/ADR-005-ai-features-budget.md`, `ops/adr/ADR-007-one-record-per-case.md` | AI routes and budgets; the case store |
| `ops/design/IA.md`, `ops/design/FLOWLINE-2.md` | Tabs, tap budgets, routes; surfaces, type and colour |
| `ops/v3/README.md` | Planning of 3.0, and the competitors with their links |
