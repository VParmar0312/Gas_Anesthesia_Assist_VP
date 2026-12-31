# The UltraCode program: how a session runs, the rules every agent gets, the release steps

Written 17 December 2026, approved as D-100. Its nine building sessions are done or folded into the craft program (`ops/prompts/CRAFT-PROGRAM.md`, D-123),
whose sessions run on §3 to §5 here, end with session 9 and then §8. The order of the work is in `ops/ROADMAP.md`. Section numbers are kept because the craft
program and scripts name them.

## 1. Context, 2. Decisions

Finished; the text is in git (`git show cabeb7f6:ops/prompts/ULTRACODE-PROGRAM.md`). The decisions stand in `ops/DECISIONS.md` (D-101 to D-111 and D-118).

## 3. Design direction: Flowline, native

The specification is `ops/design/FLOWLINE-2.md` with `ops/design/TOKENS.md`; the craft program's section 3 adds design rules 11 to 16.

**Ten rules every UI builder and critic gets:**
1. One focal element per screen; exactly one filled teal primary (none on Library and OR).
2. Grouped lists, not boxes: rows in one surface with hairline separators. A border or a fill, never both. No card
   inside a card.
3. Numbers are the heroes: doses, counts and scores in numeral roles, tabular, unit in a lighter weight.
4. Colour means one thing: teal is the action, purple is "Suggested", red is crisis or destructive (D-60).
   Categories are told apart by icon, in slate.
5. Chrome is native and stays put: Back and title never scroll away. Crisis is pinned in the bar where
   `headerCrisisOnRoot` puts it today (pushed screens, Plan, Log); Today and OR keep the one Crisis chip (D-74).
6. Every touch answers: a press state on every pressable; haptics on commitments only; none on crisis pages.
7. Motion explains: the rail fills, sections assemble, a question advances. Nothing loops. Reduce Motion is instant.
8. Words are budgeted: the surface budgets, the voice of a senior resident, dates as "Fri 18 Dec".
9. Every state is designed: skeleton while loading, an empty state with one action, an error that says what is safe.
10. It holds at the largest text size, in dark, OR-dim and increased contrast, and with gloves.

**Critic rubric** (1 to 5 each; any line at 3 or below is a must-fix): hierarchy · density against the unit's
close-test numbers · typography · colour meaning · native feel · touch and motion · states · accessibility · copy.
**Anti-patterns:** box soup, stacked full-width teal bars, glyph controls (☑, +/−, ‹), ISO dates, two primaries,
text-only loading, a control that looks like every other control.

## 4. How every session runs

A session's **key** is its name in lower case: `k1`, `c4`, `k2`. Points marked "(craft)" were changed by the craft program (D-123).

**One lead, at most two lanes (D-158, 31 December 2026).** It changes the rule that only one chat writes. The lead does all of this section; a side chat
("lane") works on its own branch with its own files and hands over one file, `ops/lanes/<name>.md`. The rule is in `AGENTS.md` Part 1, "Several
chats at once". A lane runs no gate, no simulator and no round of its own.

### 4.1 Terms and roles
- **SCRATCH** is `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/` (git-ignored, never under `expo/`, kept
  between sessions): `baseline/web`, `baseline/native` (never overwritten), `<key>/shots/<unit>`, `<key>/native/<round>`,
  `<key>/patch`, `<key>/gate`, `wt/<unit>`, `logs/`. No textbook text goes there.
- **Lead** (the main Opus loop) owns git, every file under `ops/`, `expo/package*.json`, `app.json`, `app.config.ts`,
  `eas.json`, `supabase/**`, the pinned tests (content hash, curated labels, de-identification pin), `expo/ios`, the
  simulators, Metro and the fixed audit ports. It applies patches, runs gates and commits. It writes no feature code
  beyond conflict fixes.
- **Scouts** (read-only), **builders** (one unit, one worktree), **design critics** and **adversarial reviewers**
  (fresh context, read-only), a **completeness critic** at session end. For units marked ◆ in the craft program:
  three **design-variant** agents and a judge (§4.3).

### 4.2 Session start (lead)
1. **Read,** in this order: what `AGENTS.md` Part 2 §1 step 1 names; then §4.2, §4.5, §4.7 and §4.8 here; then, of the craft program
   (`ops/prompts/CRAFT-PROGRAM.md`), only the table of the session in hand with its "Rounds" line, and its §3.5 if a unit draws a clinical screen. Open §4.3, §4.4, §4.6
   and §5 here when a round starts. The craft program's §5 needs no reading: it is folded in here as "(craft)". Decisions by search, never whole. Never open
   `ops/LEDGER.md` or `ops/archive/LEDGER-DONE.md` whole. L1 and C4.5 are not in the craft program: `ops/guides/MULTI-MODEL.md`, "Running a session".
2. **Recover** (§4.7) if the last session was cut off. Otherwise fetch, read your rows as `main` has them
   (`python3 scripts/ledger.py show <session> --at origin/main`), and branch `claude/craft-<key>` from `main` (craft).
3. **START checks:** the table in `ops/HANDOFF.md` §3; compare with its numbers. Skipped on this Mac and recorded as skipped: `pg-migration-check.py` (no
   PostgreSQL) and `eval:ai` (a live call). A failing test stops the session.
4. **Owner input first:** list open `feedback` issues (R-04, every session); notes and answers since the last session
   (`ops/FOR-REVIEW.md`) become rows and decisions (D-19). Severity 3 and 4 findings from a sitting are fixed first. **Round 1 of every
   session (craft):** the owner's notes, any severity 3 or 4 row found since, and the last session's papercut list
   (ten small imperfections found by one read-only agent on the last native matrix, each under 30 minutes) as one unit.
5. **Cap (craft):** a session starts at most 8 units, counting the one round-1 unit (fixes and papercuts together).
   Each session table has a "Rounds" line; units that share a file run in the order given, one worktree at a time.
   Rows exist before any builder starts: one `T-<unit>` row per unit, with its close test.
6. Print the ledger summary and one line naming the session and round.

**Facts for the first hour.**
- Node v22.18.0, eas-cli present, CocoaPods 1.17, no Maestro, no PostgreSQL, 16 GB RAM, 10 cores.
- Ten root scripts `require("playwright")` bare: prefix them with `NODE_PATH="$PWD/expo/node_modules"`.
- Never set `EXPO_PUBLIC_SUPABASE_URL` for a simulator build: without it the app has no backend, so no sign-in and
  no model call (rule 3).
- Ledger rows go through `python3 scripts/ledger.py` (`add`, `start`, `blocked`, `move`, `done`, `show`, `check`; the format is in
  `ops/standards/LEDGER-SPEC.md`). `done` moves the row to `ops/archive/LEDGER-DONE.md` with its evidence. Never a `|` inside a cell.
- First uses of npm, git, xcrun and the simulator tool may wait for the owner's permission.

### 4.3 One round: scout, build, critique, review (one Workflow call, three units at most)

```js
export const meta = {
  name: 'gas-round',
  description: 'Scout, build, critique and review up to three Gas units in worktrees; returns one patch per unit',
  phases: [{ title: 'Scout' }, { title: 'Build' }, { title: 'Critique' }, { title: 'Review' }],
}
// args: { rules, scratch, session, units: [{ key, row, spec, close, ui }] }   rules = the §5 block, verbatim;
//       session = the session's key, for example 'c4' (craft)
const { rules, scratch, session, units } = args
const ROOT = '/Users/viren/Developer/Gas-TestFlight'
const SCOUT = { type: 'object', required: ['brief', 'files', 'countRule', 'baseline'], properties: {
  brief: { type: 'string' }, files: { type: 'array', items: { type: 'string' } },
  countRule: { type: 'string' }, baseline: { type: 'string' } } }
const BUILD = { type: 'object', required: ['patch', 'files', 'before', 'after', 'checks', 'shots'], properties: {
  patch: { type: 'string' }, files: { type: 'array', items: { type: 'string' } }, before: { type: 'string' },
  after: { type: 'string' }, checks: { type: 'string' }, shots: { type: 'string' },
  pinned: { type: 'string' }, questions: { type: 'array', items: { type: 'string' } } } }
const VERDICT = { type: 'object', required: ['pass', 'mustFix'], properties: {
  pass: { type: 'boolean' }, mustFix: { type: 'array', items: { type: 'string' } }, notes: { type: 'string' } } }
const RO = `${rules}\n\nRead-only: change no file and run no build.\n`
const scout = u => agent(RO +
  `Scout UNIT ${u.key} (ledger ${u.row}). Spec: ${u.spec}\nClose test: ${u.close}\nReturn: brief (25 lines or ` +
  `fewer: what to build, in what order, what to reuse, which tests pin the files); files (every file the close ` +
  `test forces, from a fresh rg, repo-relative); countRule (the exact command or test that yields the baseline ` +
  `number); baseline (that number, measured now).`, { label: `scout:${u.key}`, phase: 'Scout', schema: SCOUT })
const build = (u, key, fixes) => agent(
  `${rules}\n\nUNIT ${u.key} (ledger ${u.row}).\n${u.brief}\nExpected files: ${u.files.join(', ')} (you may change ` +
  `another file the close test needs; list it).\nClose test: ${u.close}\nBaseline rule: ${u.countRule}\n` +
  `Worktree W=${scratch}/wt/${key}. If absent: git -C ${ROOT} worktree add -b wt/${key} "$W" HEAD && ` +
  `cp -Rc ${ROOT}/expo/node_modules "$W/expo/node_modules" (never symlink). Your shell starts in the main checkout ` +
  `on every call: use absolute paths under $W for every read, edit and command.\n` +
  (fixes ? `Apply these fixes, then re-run your checks: ${JSON.stringify(fixes)}\n` : '') +
  `Patch: cd "$W" && git add -A && git diff --cached --binary --full-index HEAD > ` +
  `${scratch}/${session}/patch/${key}.patch (staging is not a commit). Return the patch path, its file list, ` +
  `before and after numbers, each check with its exit code, the screenshot folder ('' if none), and any pinned ` +
  `assertion you changed as a table (§4.4). To stop for a question: patch '' and the question with a safe default.`,
  { label: `build:${key}`, phase: 'Build', schema: BUILD })
const critique = (u, b) => agent(RO +
  `Design critic, fresh eyes. Read the ten rules, rubric and anti-patterns in ops/prompts/ULTRACODE-PROGRAM.md §3. ` +
  `Look at every PNG in ${b.shots} (before and after; light and dark; SE and Pro Max). Unit numbers: ${u.close}. ` +
  `Score each rubric line 1-5. mustFix = one concrete change per line at 3 or below. pass only if none.`,
  { label: `critic:${u.key}`, phase: 'Critique', schema: VERDICT })
const review = (u, b) => agent(RO +
  `Adversarial reviewer. Read ${b.patch} and try to break it: filed without read-back (D-13); a changed-since-` +
  `filing case that can be submitted again; a sample case reaching Progress, Ready to file or Submit all; Progress ` +
  `counting unfileable cases (D-88); any identifier path (D-07); a clinical string changed without a source; a ` +
  `folded tool row or dose line; a weakened or deleted assertion (the builder's pinned table: ${b.pinned || 'none'}); ` +
  `a native modal or sheet the lock cover does not hide (B-14b); an accessibility or budget regression; a ` +
  `native-only API with no web fallback; an import of Reanimated, Worklets, ` +
  `gesture-handler or keyboard-controller outside expo/components/motion/; review-status or model names in copy; ` +
  `a private value stored or shown outside its guard; a crisis pin that is green while its sentence is not on ` +
  `screen; raw text at rest before de-identification; ` +
  `a claim the evidence does not show. Close test: ${u.close}. pass only if nothing must change.`,
  { label: `review:${u.key}`, phase: 'Review', schema: VERDICT })
async function unit(u) {
  let b = await build(u, u.key)
  if (!b) return { key: u.key, status: 'died' }
  if (!b.patch || (b.questions && b.questions.length)) return { key: u.key, status: 'question', build: b }
  let c = u.ui ? await critique(u, b) : null
  for (let i = 0; c && !c.pass && i < 2; i++) {
    const nb = await build(u, u.key, c.mustFix)
    if (!nb) break
    b = nb; c = await critique(u, b)
  }
  let r = await review(u, b)
  if (r && !r.pass) {
    const nb = await build(u, u.key, r.mustFix)
    if (nb) { b = nb; r = await review(u, b) }
  }
  return { key: u.key, status: 'built', scout: { files: u.files, baseline: u.baseline }, build: b, critique: c, review: r }
}
if (units.length > 3) log(`not run this round: ${units.slice(3).map(u => u.key).join(', ')}`)
const scouted = (await parallel(units.slice(0, 3).map(u => () => scout(u).then(s => s && { ...u, ...s })))).filter(Boolean)
const run = [], held = []
for (const u of scouted) (run.some(r => r.files.some(f => u.files.includes(f))) ? held : run).push(u)
if (held.length) log(`held for a later round (shared files): ${held.map(u => u.key).join(', ')}`)
const built = await parallel(run.map(u => () => unit(u)))
return { built: built.filter(Boolean), held: held.map(u => u.key) }
```

The unit tables below give each unit's spec and close test. The scout's file list and measured baseline replace the
table's where they differ, and go into the ledger row. Other workflow shapes: a read-only spike (one agent, a memo),
a bug bash (finders by persona, loop until two dry rounds, batch verify), a stranger review, a completeness critic.

**Design variants (craft; units marked ◆ in the craft program).** After Scout and before Build, three agents that
write only under the session's scratch (hierarchy-first, density-first, motion-first) each get the rules block, the
scout's brief and pinned tests, the unit's row, the named report sections and `ops/design/FLOWLINE-2.md`, and deliver
a static mock: one throwaway HTML file in the session's scratch, rendered to PNG at SE and Pro, light and dark,
synthetic data. One judge scores the PNGs with the §3 rubric and the unit's budget numbers and returns a merged brief
(at most 40 lines) that follows the scout's brief in the builder's prompt. Schema: `{ pick, brief, rejected: [reason] }`.

**Two critics (craft).** In the round the critic scores the builder's web shots (SE and Pro Max, light and dark,
default and largest text: `scripts/screenshots.js --text default,largest`). After apply and gate, the lead's native
check (§4.5) is scored by a second critic.

### 4.4 Builder rules (the lead adds these to every brief)
- Never run `npm install`, `npm ci`, `npm audit fix`, prettier on existing files, pods, `expo run:ios` or
  `expo prebuild`. Run `npx tsc --noEmit`, the tests for your area, your own `npx expo export --platform web`, and
  your unit's check script.
- **Screenshots**, from your worktree root: `NODE_PATH="$PWD/expo/node_modules" node scripts/screenshots.js expo/dist
  --port 0 --routes <unit routes> --sizes se,promax --schemes light,dark --text default,largest
  --out <SCRATCH>/<key>/shots/<unit>/<before|after>`.
  Take `before` from an export made before your first edit.
- **A test that pins source text and breaks because a file moved** is fixed through `tests/helpers/source.ts` so:
  same regex, same count, only the file argument changes.
- **A pinned pattern, count or scripted step that the unit replaces on purpose** may change only when the unit's spec
  names the behaviour it replaces. First try to keep the pinned strings true (for example build the stage switch from
  three controls still titled Prep, In room, Log). Otherwise return a table: file:line, old assertion, new assertion,
  invariant still guarded. The new assertion must fail on the old code and be at least as specific. Scripts under
  `scripts/` that the gate runs count as tests. Removing an assertion with no replacement is an owner question.
  **Never rewritten:** the D-74 crisis tests (`crisis-chip.test.ts`), D-13 read-back, D-88, D-12 parity, the content
  hash, the de-identification pins, the app-lock modal guard and (craft) `crisis-page-pins.test.ts`. Where a unit moves
  a pinned thing to an iOS twin, it adds source tests over the twin beside the old ones (craft).
- **Specs (craft).** The scout pastes the named report sections (`ops/audits/2026-12-24-craft-review/<name>.md`) into
  the builder's brief with the verification rows for them, and lists every test that pins the unit's files.
- Stop and return a question rather than guess when the unit needs a new dependency, an `app.json` change, a clinical
  wording change, or a choice that is the owner's.

### 4.5 Lead: what to do with each result, then gate and commit
**Per result.**

| Status | Action |
|---|---|
| `question` | If `ops/DECISIONS.md` or this program answers it, re-run the unit alone with the answer in its spec. If it is the owner's: write it to `ops/FOR-REVIEW.md` with the default, build the safe default if one was named, otherwise mark the row `blocked`. Continue |
| `died` | Re-run once, then `blocked` |
| `critique.pass` false after two fix rounds | Apply only if no open must-fix concerns rules 1, 4, 5, 9 or 10 of §3. Put each open item in the row's Notes; the row stays in progress |
| `review.pass` false after its fix | Do not apply. Row `blocked` with the reviewer's text |
| built and passed | Apply, below |

**Apply and commit (one unit, one commit).** `git apply --3way --index <patch>`; `git status --short` must list
exactly the files the builder returned; read every changed assertion; `cd expo && npm run check`; commit with
`ops/BATON.md` in the same commit; push the session branch. A patch that does not apply: `git reset --hard HEAD` (the
tree holds nothing else), rebuild that unit once in a fresh worktree keyed `<key>-fix1` from the current HEAD; a
second failure is `blocked`.

**ROUND gate (craft): `scripts/gate.sh <checkout> <out dir> [engine]`** runs the 13 steps and exits 0 only on "GREEN 13
of 13" (typecheck, lint, test, content, e2e, web export, iOS export, journeys, flow-audit, a11y-audit,
surface-budget, overnight-audit, date-text-check). From C3 it runs with both engines and adds a motion check that
samples one mid-state per named motion without reduced motion; from C8 it adds `content:format`. The steps, and the
checks a round adds by what it touches (after the round's commits; browser scripts one at a time):
- `expo/`: `npm run check` · `npm run test:e2e` · `npx expo export --platform web` ·
  `npx expo export --platform ios --output-dir <out dir>/dist-ios` (CI bundles every platform).
- root, each with the `NODE_PATH` prefix: `review-journeys.js expo/dist` (20 OK and no "STOP" in the output) ·
  `surface-budget.js expo/dist` (0 enforced failures) · `flow-audit.js expo/dist` (29 of 29) ·
  `a11y-audit.js expo/dist` (axe 0, small targets 0) · `case-stage-audit.js` for screen changes ·
  `overnight-audit.js expo/dist` (with `TZ=America/New_York`) in any round that touches dates, Start a case or Quick Log · `date-text-check.js
  expo/dist --port 0` (0 numeric dates) in any round that touches dates or a screen that shows one · `prefs-entry-check`, `favorites-check`,
  `note-check`, `editor-audit`, `states-audit` in any round that changes
  `components/ui`, `Screen` or a layout file · each unit's own check script.
- `gh run list --branch <session branch> --limit 1`: a failed CI run for an earlier push is a red gate.

**Green:** fast-forward `main` (D-33) and push. **Red:** `git revert` the offending commit (never reset a pushed
commit, never force-push), send the failure output to one fix builder (`<key>-fix<n>`), gate again. A unit that fails
twice stays reverted and is `blocked`. A blocked unit does not stop the session unless it is C1.0, C1.1, C3.1 or C11.0
(craft).

**Whole-diff read (craft).** After the last apply of a round and before `main` moves, one read-only reviewer reads
the round's whole diff; every edit the lead made after a unit's last review is in it.

**Native check (lead; after the gate, before `main` moves; craft: mandatory for every unit that changes a screen).**
Reload the dev build; capture the touched screens on iPhone 17 Pro (light, default text) and the small device (dark,
largest text) into `<SCRATCH>/<key>/native/<round>`, plus OR-dim for OR-reachable screens, glove mode where the unit
names it, and the iOS 18 device for a unit that names an iOS version; run each simulator close test. The native matrix
also holds Progress, Preferences, the filing screen, the log sheet, a block page, a setup page and a calculator with a
result, with the app unlocked. Pass means: no red error screen, no blank screen, the primary and Crisis visible and clear of the home
indicator, every close-test step done. One design critic, the second of the round (craft), scores those PNGs with §3. A failure goes to one fix
builder with the PNG paths; apply, gate and check again, once. Still failing: the web part stays, the native path
ships switched off (`NATIVE_SHELL` or `NATIVE_SHEET` false in `content/shell.ts`), and the row stays in progress
with the failure text. A native constant is set true only in the commit whose native check passed. If no native
build exists, both stay false and their rows stay in progress.

**Evidence.** Before and after numbers and the commit go into the ledger row. `ledger.py done` only when the close
test is met. **Close-test marks (craft):** S = checked by the session on the web export or simulator; P = phone list;
O = owner; A = attending. A P, O or A check is never marked done by a session (rule 16). The simulator has no
auto-lock, camera, microphone path worth trusting, or haptics: those are P. **Closing an older row (craft):** an id is
closed by the last unit that names it; earlier units write "part: <what>" in its last cell; the lead reads each row with
`python3 scripts/ledger.py show <id>` and appends the row's own close test to the unit's. A done row is never reopened: the unit's `T-` row cites
it. The Where cell names a row's unit first and other units after "also".

### 4.6 Native loop (lead only)
- **Build** (background command; a foreground call stops at 10 minutes): `export LANG=en_US.UTF-8; cd expo &&
  APP_VARIANT=development npx expo run:ios --device "iPhone 17 Pro" --no-bundler > <SCRATCH>/logs/build-<n>.log 2>&1`.
  After any change to `app.json`, `app.config.ts` or a config plugin, first
  `APP_VARIANT=development npx expo prebuild --platform ios --clean` (`run:ios` regenerates `expo/ios` only when it
  is missing). `expo/ios` is git-ignored and must stay untracked. Record the wall time.
- **Metro** (one background instance): only `npm run sim:metro` (starts the mock ACGME server on 127.0.0.1:8137 and Metro with the mock origin).
- **Devices:** small = `xcrun simctl create "Gas SE" com.apple.CoreSimulator.SimDeviceType.iPhone-SE-3rd-generation
  com.apple.CoreSimulator.SimRuntime.iOS-26-2` (375×667, the budget size; if it fails use iPhone 16e and record it);
  standard = iPhone 17 Pro (iOS 26.2); large = iPhone 18 Pro Max (iOS 27.2). Install the built `.app` with
  `xcrun simctl install`. Record the iOS version with every native result.
- **Settings:** `xcrun simctl ui <udid> content_size accessibility-extra-extra-extra-large` · `appearance dark|light`
  · `increase_contrast enabled|disabled`. Reduce Motion: Settings, Accessibility, Motion inside the simulated phone.
  Face ID: the Simulator's Features menu (needs the owner or the computer-use tool).
- **Matrix as a loop:** seed once per device with `xcrun simctl openurl <udid> "gas-anesthesia://dev/seed?scene=demo"`,
  then per route `xcrun simctl openurl <udid> "gas-anesthesia://<route>"` and
  `xcrun simctl io <udid> screenshot <file>`. Taps (the built-in simulator tool, by accessibility label) only where a
  state needs them: the five states are in `ops/guides/DEVICE-SMOKE.md`.
- **Filing on a simulator.** Metro only through `npm run sim:metro`,
  and before any step that opens `/file`, open Preferences, About Gas and continue only if it reads
  "ACGME host: mock". Never open `/file` in a Release-configuration build: there the web view loads live
  `apps.acgme.org`, which automation must never touch (D-13).
- **Memory:** no Xcode build while builders run; shut simulators down when idle.

### 4.7 Boundaries, BATON and recovery
- **At every round boundary:** gate green, pushed, `main` fast-forwarded, BATON updated, nothing uncommitted.
- **Stop at the next boundary, do §4.8 and end,** when any holds: the session's wave is done; your context has been
  compacted once; five hours have passed since the time saved in `<SCRATCH>/<key>/start`; two gates went red; only
  owner, phone, clinician or live-service work remains; C1.0, C1.1, C3.1 or C11.0 is blocked (craft). Never start the next session's
  wave.
- **BATON wording (craft).** Held by: "UltraCode craft program, Claude on the Mac, session <key>". Row in hand: the
  unit being applied, or None. Next step: "Craft session <key>, resume at round <R> (<units>). Pushed: rounds 1 to
  <R-1>. Blocked: <units or none>", or "Craft session <next key>". The order now: k1, k2, l1, c4 (D-123, D-161). Branch: every branch and
  worktree that still holds work, and whether it is in `main`. Uncommitted intentions: patch files not yet applied, with their paths.
- **Recovery, before branching.** If `git status --porcelain` is not empty, or a `claude/craft-*` branch is ahead of `origin/main` (craft), or `git worktree list` shows more
  than one tree, first compare with BATON. **A branch or worktree that BATON names is not a cut-off session:** leave it, and never fast-forward `main`
  to a branch that BATON calls not in main. Only what BATON does not name was cut off. Check out that branch. If BATON names an applied patch and
  `npm run check` is green, commit it as that unit; otherwise `git stash push -u -m 'ultracode recovery'` and name it
  in BATON. Gate the tip: green, push and fast-forward; red, revert the newest commits until green and set their rows
  back to in progress. Then clean the worktrees (§4.8).

### 4.8 Session end
AGENTS.md Part 2 §3 in full, plus:
- **END checks**, once, one at a time: every browser script in `ops/HANDOFF.md` §3; the native matrix retaken and
  compared with the baseline (craft: the C0b baseline); one read-only agent writes the papercut list for the next
  session's round 1 from that matrix (craft).
- A stranger review of the session's commits (findings become rows), then BATON's "Last reviewed commit" set to the
  hash it read; a completeness critic.
- Worktrees under `<SCRATCH>/wt`: remove one (`git worktree remove`, without `--force`; `git branch -d`) only when its `git status --porcelain` is empty
  and its work is merged. List every other one in BATON, with what it holds. Then `git worktree prune`.
- Checkout `main`; `python3 scripts/testflight.py check` exits 0.
- **Phone looks (craft; C4 to C10, which make no native change).** After each END gate the lead prepares, and the
  owner publishes, one update to Build A (`python3 scripts/testflight.py update`); the final message names three
  screens for a ten-minute look. A new surface outside the app never ships over the air. An update that adds a stored
  field is never rolled back, only fixed forward.
- Final message per AGENTS.md Part 2 §3 step 6, with the before and after design numbers and build advice (D-45).

## 5. The rules block (pass it verbatim to every agent)

```text
Gas 2.0, app in expo/. You are a subagent of the lead with one brief, not a session.
0. AGENTS.md Part 1 and Part 2 §4, §6 and §9 bind you. Part 2 §1 (session start) and §3 (session end) are the
   lead's: do not read ops/LEDGER.md or ops/HANDOFF.md, do not fetch, pull, checkout, commit or push, do not run
   npm ci or the starting checks, do not edit anything under ops/. Read only what your brief names. Use absolute
   paths in every command.
1. Clinical values and checklist wording change only with a source read in this session and a Corrections row.
   Never cite from memory. UI units leave tests/content-hash.test.ts and tests/appstore-parity.test.ts untouched.
2. Synthetic data only. No patient identifier anywhere, including screenshots, fixtures, logs and commit messages.
3. No live model call. No Supabase deploy, migration, Auth or email change. Nothing touches gas-prod.
   Never load apps.acgme.org from automation; a simulator files only against the mock host.
4. Never change the bundle ID. Never edit expo/content/appstore/*.v1.ts.
5. No new dependency and no app.json change except by the lead in C0a step 3, C1.0 and C11.0 from the craft
   program's §4 (C0b installs only in throwaway worktrees). Otherwise return a question with a safe default.
6. Import Reanimated, Worklets, gesture-handler hooks and keyboard-controller only inside expo/components/motion/
   (in force since craft unit C3.1). Everywhere else use the named motions of expo/components/ui/Motion.tsx.
7. Native shell, native sheets and SF Symbols switch on only when Platform.OS === "ios", each with a web fallback:
   the automated gate runs on the web export.
8. Never raise a surface budget or change its counting (D-61). ENFORCED only grows (D-77).
9. Purple means Suggested only; red means crisis or destructive only (D-60). One Crisis chip on Today and OR, no
   header Crisis there (D-74).
10. No review-status text, no model or vendor names on everyday screens (D-51). AI-made items say "Suggested".
11. Never weaken, skip or delete a test or lower a pinned number. A pinned assertion changes only through the
    table procedure in the program's §4.4. No prettier --write on existing files.
12. filed only after read-back (D-13). Progress counts only fileable cases (D-88). The lock never gates crisis.
    A native modal or sheet showing private content must be hidden by the lock cover (B-14b).
13. Gas never edits, deletes or re-submits an ACGME entry. An edited filed case becomes "changed since filing",
    shows how to edit it on ACGME, and never re-enters Ready to file or Submit all (ADR-001).
14. Case-page tools stay directly reachable: no Tools button, no fold over the tool row (D-75). The one-technique
    shortcut stays in the log flow (D-76). Every dose keeps its one source line (D-86). On drug pages no dose,
    maximum or caution line goes behind a tap or a fold.
15. Hand labels: write the convention first, one convention for every set, a blind held-out set scored once.
16. Checks a simulator cannot do (VoiceOver, haptic feel, Face ID hardware, a real inbox, TestFlight) go on the
    owner's phone list and are never marked done.
17. No pull request, no force-push, never rewrite main. Only the lead commits.
18. (Craft design rule 11.) A native surface has a web twin, a named switch in content/native.ts, an optional-module
    lookup before any import that would throw on an older binary, and, if it can show private text, the lock cover
    (B-14b).
19. (Craft design rule 12.) Kit components never import expo/components/motion. The root layout installs the engine
    through a MotionProvider; crisis routes (app/(tabs)/or/crisis/**, app/appstore/crisis/**) mount a StaticScope that
    installs none, so the static branch (immediate opacity press, no worklet, no glass, no symbol effect) is the
    default code path of Button, Check, Row, Symbol and Toast. A module-graph test on the reanimated export walks
    every import reachable from those routes and fails on Reanimated, expo-glass-effect, @expo/ui, expo-image effects
    or the provider's engine file; a render test asserts no animated component mounts under StaticScope.
20. (Craft design rule 13.) One sheet primitive, one toast (pinned, with an exit), one skeleton per shape, one empty
    state per list.
21. (Craft design rule 14.) A chart has a headline sentence and one of five forms: ring (Today's pace only), bars,
    bullet bar with a pace tick, sparkline, year grid.
22. (Craft design rule 15.) Every gesture has a button. Nothing important is long-press only.
23. (Craft design rule 16.) Words about progress never punish: "3 short of pace", never a streak, never red.
24. Clinical display contract (craft program §3.5), for every clinical screen: (1) a dose sentence becomes a table
    only through doseRows (rows rejoin to the verbatim string; a v1 line keeps its written word order); every other
    graphic is a second drawing of a string that stays where it is; each drawn dose maps to exactly one visible
    source line equal to today's; one foot only when every row's source is the same string (test over all pages).
    (2) A graphic is drawn from a hand-checked parse table with a test (every drawn
    number equals the number in its source string); a string that does not parse draws nothing; no zone, band or
    colour ramp the source does not define; a ceiling is never the hero; slate marks; never red outside crisis.
    (3) Graphics are hidden from VoiceOver and the words are read; at accessibility text sizes graphics are not
    drawn. (4) Nothing clinical moves behind a tap or fold on a drug page, a tool or the Anticoagulation page;
    v1.0.0 strings are verbatim (D-12); a changed order of clinical statements is a correction and out of scope.
    (5) A format fix found by npm run content:format is a Corrections row, never a rewrite.
25. Over-the-air updates (ops/guides/TESTFLIGHT-LOOP.md, "Updates: the rule"; D-142): only the owner publishes.
    Never run eas update, and never change runtimeVersion, expo/app.config.ts or the update settings: the lead
    raises the runtime string in the same commit as any native change (tests/runtime-version.test.ts). Never call
    reloadAsync, fetchUpdateAsync or checkForUpdateAsync. No new surface outside the app ships over the air.
26. Scratch copies: several agents work at the same time. Make a NEW folder with mktemp -d under
    scratch/ultracode/nx.noindex/rev/ (from the repository root; Spotlight does not index it) and work only there.
    Never write in, copy over or delete a scratch folder you did not make. For packages use
    cp -Rc <worktree>/expo/node_modules <your copy>/expo/node_modules, never ln -s: a second ln -s onto a link writes
    inside the checkout it points to. Never rm -rf or cp through a link.
27. Speed, without fewer checks. Typecheck, eslint and the test suite do not depend on each other: start them
    together in one call, each to its own log, each exit code printed. While editing, run only the test files you
    touch; run the full set once before you hand over. At most one heavy set (full tests, web export, browser) per
    agent at a time. Never drop, sample or shorten an existing check to save time.
28. Every heavy command (the full test suite, tsc or eslint over the project, a web export, any browser or e2e
    script) goes through the queue: zsh scratch/ultracode/heavy.sh '<command line>' (two run at a time on this Mac).
    Give it a long timeout or run it in the background. Single test files need no queue. Where that file is missing
    (it is not in git), run one heavy command at a time.
29. Stop only the processes you started, by their id. Never pkill by a pattern another agent's process could match.
30. Disk is short. Make at most two copies of the packages, delete each copy's node_modules as soon as you are done
    with it, and end every process and browser you started. Under 8 GiB free (df -h /System/Volumes/Data): make no
    new copy and say so.
31. Write nothing in the repository's own folders unless your brief makes you a builder in a worktree: no test
    output, no scratch file, no file named by a shell mistake (C0a found a stray file named "-" in the root).
```

**Rule 25 is relaxed in one place, for the lead only (D-150, 31 December 2026).** App code may check for, fetch and hold an update, and takes it only when no case
is In room, nothing is being filed and no crisis event is running (row S-823). It never reloads Gas by itself. Only the owner publishes. Every other agent
keeps rule 25 as it stands. **Rule 17** holds beside lanes (D-158): a lane commits on its own branch only.

Rules 18 to 25 were added by craft session C0a (D-123), rules 26 to 31 are the working rules of sessions 6 to 10. The scratch copy is made again with:
`awk '/^## 5\./{s=1} /^## 6\./{s=0} s&&/^```text$/{f=1;next} s&&/^```$/{f=0} s&&f' ops/prompts/ULTRACODE-PROGRAM.md > scratch/ultracode/rules.txt`.

## 6. Session 1, 7. Sessions 2 to 9

Sessions 1 to 8: finished; the text is in git (`git show cabeb7f6:ops/prompts/ULTRACODE-PROGRAM.md`).

### Session 9: launch prep
Before U9.2: what ASRA and MHAUS answered (S-362).

| Unit | Row | What changes | Close test |
|---|---|---|---|
| U9.1 Store screenshots | L-17a | Six frames from the demo scene on the simulator at the sizes App Store Connect asks for (confirm there): note → checklist; log in two taps; what you are short on; file from Gas (only if the live filing is recorded); crisis in two taps; free and private | Synthetic data only; each caption backed by an evidence row |
| U9.2 Listing, privacy, What's New | L-13, L-17a, C-19, L-11 | Final listing text; privacy-label answers; App Review notes; What's New rewritten from the rows this program closed, its filing line following the owner's answer to GAS2-L17-1; policy and support pages ready for the owner to publish | 0 claims without evidence; no Siri, dictation, AI accuracy or vendor names claimed |
| U9.3 Icon | K-39, K-40 | When the owner's art exists: layered light, dark and tinted variants, recompressed (the PNG is 1.38 MB) | Icon on the simulator home screen in three appearances |
| U9.4 Finish line and hand-over | L-12 | `ops/ROADMAP.md` made again (`python3 scripts/ledger.py`; it replaces the finish-line map); the exact production-profile build command written into `ops/guides/TESTFLIGHT-LOOP.md`; section 5 of `ops/release/APP-REVIEW-NOTES.md` prepared; full gate and smoke 7 of 7 | Rows with no place: 0 (`python3 scripts/ledger.py check`) |

Then the final test build, if this session changed the app (the icon does).

## 8. Release steps (the owner; not a session)
1. gas-prod set up as in `ops/guides/GAS-PROD-SETUP.md` (GAS2-PROD-2), and its sign-in email carries the code.
2. A production-profile build from a clean clone of `main` (command in `ops/guides/TESTFLIGHT-LOOP.md` after U9.4;
   `scripts/testflight.py` builds the testflight profile only).
3. A 15-minute sitting on that binary: About Gas reads "production build", and item 463 of
   `ops/guides/PHONE-PACK.md` shows that updates are off (L-34); email-code sign-in; one
   suggestion on a synthetic plan; Delete account with a throwaway address; the weekly reminder fires; upgrade in
   place over v1.0.0.
4. The candidate and last-working columns in section 5 of `ops/release/APP-REVIEW-NOTES.md` filled; if something fails, its section 6.
5. Listing, privacy label (L-13), policy page published (C-19), review account entered.
6. Submit only when one supervised live filing is recorded (ledger row D-31, the Phase D live-form check), or you
   have recorded a decision that changes D-59.

## 9. Verification, 10. Risks, 11. The owner's list, 12. Run it, 13. Assumptions

Finished; the text is in git (`git show cabeb7f6:ops/prompts/ULTRACODE-PROGRAM.md`). In their place: the craft program's §10 to §14, whose §13 holds
the prompts to paste, and `ops/FOR-REVIEW.md` for the owner.
