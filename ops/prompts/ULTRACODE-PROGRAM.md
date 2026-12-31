# Gas 2.0 to a final test build: UltraCode program (9 sessions, about 1.5 weeks)

**Written:** 17 Dec 2026 by the planning session (Claude Fable) for Claude Opus sessions run with UltraCode on the
owner's Mac. **Replaces** `ops/prompts/ULTRACODE.md` as the run plan.
**Basis:** nine read-only audit agents (ledger, owner queue, design system, every screen, competitors, code, test
harness), first-hand reads of the shell code and installed packages, then four independent checkers who tried to
break a first draft (rules and decisions, technical feasibility, scope and schedule, executability). Their 4 blockers
and 39 major findings are folded in. Nothing was built or run; numbers are the repository's recorded ones.

## One-screen summary

- **Goal.** Bring Gas 2.0 to a final test build that logs and files with the least effort, feels native on iOS, is
  proven on a simulator and on your phone, and has a written release path. In about 1.5 weeks.
- **Finding 1: the code side of the finish line is nearly spent.** Of 89 open 2.0 rows, about 12 can be built
  without a phone, a live service, you or a clinician. What is left is proof, polish and features.
- **Finding 2: Gas has never run on iOS under test.** No session has compiled it or opened a simulator. This Mac can
  (Xcode 27.2, iOS simulators, CocoaPods).
- **Finding 3: it reads as a web page.** The 2.0 screens have no system navigation bar (only the v1 screens do), the
  tab bar is the JavaScript one, every control is a bordered button, 3 text sizes carry 94% of text, one 160 ms fade
  is the only motion. expo-router 58 already ships native tabs, native headers and sheets with detents.
- **Finding 4: five defects lose data or misdate a case** (§1). Three are fixed in session 1.

| # | Session (8 units at most) | Outcome | You |
|---|---|---|---|
| 1 | Preflight and foundation I | First native build; baselines; data-loss fixes; type roles; primitives; native shell | Stay for the first 30 minutes (permission prompts) |
| 2 | Foundation II, flagship screens, **pause** | Capture as a native sheet; motion; Today, case page and drug page rebuilt | **Build A**, a 10-minute phone look, go or notes, module answers |
| 3 | Core flow I | Mock ACGME in the simulator; Capture; log sheet; filing; Log tab; onboarding | |
| 4 | Core flow II and reference I | Plan; OR and in-room; search; crisis; calculators | |
| 5 | Proof 1 (first sitting done, rest open) | Largest text; smoke flows; kill and upgrade tests; performance; bug bash | **Build 1**, one phone sitting |
| 6a | The case store (D-118) | Filing receipts in the backup; one record per case; kill and upgrade proof; a typed note kept | A build after round 1, if you want testers to have the full backup |
| 6b | Counting (D-118) | The Progress count put right; cases already on ACGME; starting totals; deficit guidance; crisis pages | |
| 7a | Progress and daily use | Progress screen; backup as a file; the small safety rows | |
| 7b | Filing and features, then freeze | ACGME's own spelling; dose arithmetic behind a switch; attending card; reminder; recap | |
| 8 | Proof 2, trust and release | Everything from 6 and 7 re-proven; release rows closed on evidence; final reviews | **Build 2**, second sitting, residents invited |
| 9 | Launch prep | Store screenshots; listing; icon; finish-line map | Final test build, then the release steps (§8) |

- **Not in the nine sessions.** A Lock Screen widget and Live Activity. You put native extras in scope; the checkers
  and I recommend 2.1, because they need an app extension, your Apple credentials and their own phone sitting, and
  would land after the last proof session. They stay available as an optional track (§7) if you say so at the pause.
- **Cost to expect.** Three or four TestFlight builds; each round of three units runs a dozen or more agents
  (scouts, builders, critics, reviewers).
- **Start.** After approval this planning session copies the plan into the repo. Then open a new Opus session in this
  folder and paste the prompt in §12.

## 1. Context

**Why now.** Gas 2.0 stands at 764 of 1,028 ledger rows, 1,688 tests, 17 of 17 mock ACGME e2e. On 17 Dec 2026 the
owner asked for the roadmap to continue plus significant improvements to design, UI/UX, features, flow and usability
over the next 1.5 weeks, with a V3 planning session after launch.

**What the earlier prompt missed.** `ops/prompts/ULTRACODE.md` was written for a cloud session: it skips every row
that needs a Mac or phone and forbids rows outside the finish line. On this Mac the simulator makes S-013, S-014,
Y-11b, B-09, Y-02a, Z-02d, L-01, L-02, L-04, L-06, P-04 and K-53 workable.

**Measured state** (web export at 375×667, recorded numbers):

| Area | Now | D-61 budget (report-only on tab roots) |
|---|---|---|
| Today fold: controls / words | 12 / 60 | 7 / 40 |
| Log fold (seeded) | 13 / 57 | 7 / 40 |
| Plan fold controls | 14 | 7 |
| OR fold (with a case) | 14 / 32 | 10 / 30 |
| Library fold | 18 / 33 | 8 / 30 |
| Case page fold controls | 13 (D-75 accepts the SE overage) | 7 |

Chrome alone is 6 controls on Today, OR and Library and 7 on Plan and Log (5 tabs, Preferences, header Crisis), so
the budgets are not reachable targets on tab roots. A unit's close-test number is its target; the budget is recorded
beside it and never raised.

| Other measures | Now | Program target |
|---|---|---|
| Screens enforced within budget | 5 of 14 | grows only when measured within |
| First real case | 7 taps, 18 typed characters (site and attending, once) | ≤ 5 taps plus those names typed once |
| Note → prepared → logged → filed | about 8 taps (summed, mock) | 6 taps |
| Search: first result top | about 431 px (inferred) | ≤ 300 px |
| Crisis protocols within 2 taps | 7 of 13 | 13 of 13 |
| Screens showing two primaries | 3 of 13 | 0 |
| Runs on iOS under test | never | every session |

**Severity 4 defects** (three fixed in session 1, all by session 4):
- "Delete this case" deletes at once (`expo/features/case/CasePage.tsx:506-513`).
- Case notes are lost unless "Save notes" is tapped (`CasePage.tsx:969-1003`).
- Capture dates every path Tomorrow, including "Just log it" (`expo/content/serviceDay.ts:16`).
- Log confirm rows cannot be corrected (`expo/components/flow/LogConfirmCard.tsx:8-11`).
- Library type chips sit between the search field and its results (`expo/features/Discovery.tsx:298-339`).

**Three facts that shape the schedule.**
- A TestFlight-profile build runs on gas-dev and is never the store binary (`ops/guides/TESTFLIGHT-LOOP.md:54-56`).
  The store binary is a production-profile build on gas-prod, which is empty today (GAS2-PROD-2). The program ends at
  a final test build; §8 is the owner's release path.
- D-59 puts one supervised live ACGME filing on the finish line. The program cannot do it or waive it.
- This folder is the TestFlight checkout: `scripts/testflight.py` refuses a dirty tree. Every session ends on `main`,
  clean (`python3 scripts/testflight.py check` exits 0).

## 2. Decisions

**Owner's answers in this planning session (17 Dec 2026).** Session 1 records each in `ops/DECISIONS.md` under the
next free D-number, quoting these words:

| Topic | Owner's words | Built as |
|---|---|---|
| Scope | "Plan for as much improvement as you think can be done within the next 1.5 weeks. Even if they are in the V3 roadmap. I will run another V3 planning session once the V2 version has been launched where you and I can ideate on any new features relative to the latest build." Chosen: small on-device features, native extras, clinical-adjacent features | D-59's limit is widened to the units this program names, and D-62's for the workday-gap line of K-36. K-41 and background refresh stay in 3.0-1 (D-63). Ideas beyond the program go to `ops/v3/PLAN-INBOX/` |
| Where | "New session on this Mac" | Sessions run locally. A simulator result is recorded as "simulator", never as a phone check |
| Native modules | "Allow expo-symbols only" | `expo-symbols` is added in session 1. Every other module is asked at the pause and waits |
| Checkpoint | "Pause once after the foundation" | Session 2 ends with a gallery and a phone build, and stops. Session 3 starts on the owner's word |
| Design brief | "significant improvements to its design, UI/UX, features … so that it's the best anesthesia application on the app store" | §3 and the unit tables |

**Approved by approving this plan.** The session 1 prompt carries one sentence saying so, and session 1 records each
item as "approved with the program plan" with that sentence, never as an invented quotation. Strike any you do not
want:
1. Commit the uncommitted `ITSAppUsesNonExemptEncryption: false` in `expo/app.json` as the owner's change.
2. Download Playwright's Chromium on this Mac (`cd expo && npx playwright install chromium`; the cache holds revision
   1259, Playwright 1.63.0 wants 1243, so e2e and every browser audit fail without it).
3. Reopen Y-11a (native tab bar, expo-router only). Large titles stay cut (Y-11d): the compact bar of 04 §3, already
   built for the v1 screens, is extended to every screen.
4. A dark splash: add the `expo-splash-screen` plugin entry with a dark variant to `app.json` (installed but not
   configured today).
5. In the development variant only, `app.config.ts` hides the dev menu's launch sheet and floating button, so they do
   not sit in screenshots.
6. A development-only mock ACGME site so filing runs inside the simulator's web view. It exists only when `__DEV__`
   is true and a loopback origin is set; a development bundle without it shows the copy-fields fallback and can no
   longer load live ACGME. Threat-model row and release-bundle test included.
7. Gate grouping: up to three units with disjoint files are gated together before `main` moves (§4.5).
8. Cross-tool patient values (U4.8), as the design note `ops/standards/PRIVACY-SECURITY.md` §1 requires: off until
   the resident turns on "Offer these values in other tools"; each value offered as a chip with its entry time and
   filled only on a tap; memory only; cleared by Reset, on lock and on close; never on a crisis page.
9. Dose arithmetic for the case weight (U7.1) ships behind a switch that is off until the attending's review of the
   weight-basis map is recorded (packet 016). This is an exception to D-57; say so if you want it on in TestFlight.
10. Session 9 works the existing store rows L-17a, L-13, C-19 and L-11 as build work. D-92 holds for everything else.
11. Session 1 fills the ledger table and starts building in the same session (AGENTS.md Part 2 §8 asks for a
    separate plan session; this was it, but plan mode could not write the ledger).

**Asked at the pause** (session 2 writes each into `ops/OWNER-REVIEW.md` with its default):
- Modules: `expo-keep-awake` declared (already in the binary; used on crisis and in-room pages; default yes),
  `expo-store-review` (U7.7; default no), `expo-quick-actions` (U7.6; default no), `expo-widgets` (optional track;
  default 2.1).
- The recap memo `ops/design/RECAP.md` (U7.5 builds only if approved).
- GAS2-PROD-2: who sets up gas-prod. It must be done before session 9.
- GAS2-L17-1: the listing's filing wording before a live filing exists.
- D-73: may a consenting resident try the read-only half of the filing walkthrough on build 1? Default: D-73
  stands (after the final test build), and a field-map fix then needs a follow-up session.
- May a CA-year chip set a 1 July residency start? Default yes, editable.
- The standing defaults of GAS2-31, GAS2-S007-1, GAS2-S030-1, GAS2-Y05B-1, GAS2-D91-1, GAS2-K31-1.

**Standing answers that do not change:** D-05, D-07, D-12, D-13, D-14, D-51, D-60 (no live model evaluation; colour
meaning), D-61, D-63, D-72, D-74, D-75, D-76, D-77, D-79, D-82, D-86, D-88, D-92, D-93.

## 3. Design direction: Flowline, native

`ops/v3/fable/04-DESIGN-SYSTEM.md` is the specification and stays. It is about one third adopted: `roles()` is used
by 10 components, `textRoles` by no 2.0 route, `CaseCard` by one tab, `NumberChip` once, `EvidenceBadge` and
`DeepDive` only on `/catalogue`. The work is to finish it and put it in a native shell.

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

**Since 24 Dec 2026 the sessions that run on §4 and §5 are the craft program's** (`ops/prompts/CRAFT-PROGRAM.md`, D-123):
keys `c0a`, `c0b`, `k1`, `c1` to `c15`, `k2`. Session C0a edited both sections as that plan's §5 asks; each changed
point is marked "(craft)". A session's **key** is its name in lower case; where an older line says "session <N>", read
the key. Sessions 1 to 11 ran on the text as it stood at commit 9226b725.

### 4.1 Terms and roles
- **SCRATCH** is `/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/` (git-ignored, never under `expo/`, kept
  between sessions): `baseline/web`, `baseline/native` (session 1, never overwritten), `<key>/shots/<unit>`,
  `<key>/native/<round>`, `<key>/patch`, `<key>/gate`, `wt/<unit>`, `logs/` (craft: `<key>` is the session's key; earlier
  sessions used a folder per session number). No textbook text goes there.
- **Lead** (the main Opus loop) owns git, every file under `ops/`, `expo/package*.json`, `app.json`, `app.config.ts`,
  `eas.json`, `supabase/**`, the pinned tests (content hash, curated labels, de-identification pin), `expo/ios`, the
  simulators, Metro and the fixed audit ports. It applies patches, runs gates and commits. It writes no feature code
  beyond conflict fixes and Step 0.
- **Scouts** (read-only), **builders** (one unit, one worktree), **design critics** and **adversarial reviewers**
  (fresh context, read-only), a **completeness critic** at session end. For units marked ◆ in the craft program:
  three **design-variant** agents and a judge (§4.3).

### 4.2 Session start (lead)
1. **Read:** `AGENTS.md` whole; `ops/BATON.md` whole; `ops/DECISIONS.md` whole; in `ops/HANDOFF.md` the newest block of
   §2 and §3 "Starting checks" only (changed by craft session C0a from "lines 1 to 415": the owner's session prompts
   say not to read the handoff whole, and the newest state is its first block); this program's §4 and §5; (craft) the craft program's §1 to §5, §8, §9 and the
   section for the session BATON names. Never open `ops/LEDGER.md`, `ops/OWNER-REVIEW.md` or
   `ops/TESTFLIGHT-REVIEW.md` whole: use `python3 scripts/ledger.py summary`, `python3 scripts/finish_line.py --list`
   and `grep -n '^| <id> '`. This is how AGENTS.md Part 2 §1 step 1 is met here.
2. **Recover** (§4.7) if the last session was cut off. Otherwise fetch and branch `claude/craft-<key>` from `main`
   (craft).
3. **START checks:** `cd expo && npm ci && npm run check && npm run test:e2e && npx expo export --platform web`; from
   the root `NODE_PATH="$PWD/expo/node_modules" node scripts/review-journeys.js expo/dist`,
   `python3 scripts/ledger.py check`, `python3 -B scripts/test_testflight.py`. Compare with BATON. Skipped on this
   Mac and recorded as skipped: `pg-migration-check.py` (no PostgreSQL) and `eval:ai` (a live call). A number that
   differs only because of the Mac is recorded as the Mac value; a failing test stops the session.
4. **Owner input first:** list open `feedback` issues (R-04, every session); notes and answers since the last session
   become rows and decisions (D-19). Severity 3 and 4 findings from a sitting are fixed first. **Round 1 of every
   session (craft):** the owner's notes, any severity 3 or 4 row found since, and the last session's papercut list
   (ten small imperfections found by one read-only agent on the last native matrix, each under 30 minutes) as one unit.
5. **Cap (craft):** a session starts at most 8 units, counting the one round-1 unit (fixes and papercuts together).
   Each session table has a "Rounds" line; units that share a file run in the order given, one worktree at a time.
   Rows exist before any builder starts: ledger Phase T holds one `T-<unit>` row per unit, with its close test.
6. Print the ledger summary and one line naming the session and round.

**Facts for the first hour.**
- Node v22.18.0, eas-cli present, CocoaPods 1.17, no Maestro, no PostgreSQL, 16 GB RAM, 10 cores.
- Ten root scripts `require("playwright")` bare: prefix them with `NODE_PATH="$PWD/expo/node_modules"`.
- Never set `EXPO_PUBLIC_SUPABASE_URL` for a simulator build: without it the app has no backend, so no sign-in and
  no model call (rule 3).
- Ledger rows are added by hand (four cells, no `|` inside a cell; `finish_line.py` silently skips a row with one).
  Run `python3 scripts/ledger.py` to recount. `ledger.py done` replaces the Evidence cell: pass old plus new.
- "B-14b" names two rows; give `ledger.py` enough of the Item text to match one.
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
  `native-only API with no web fallback; a react-native-reanimated import; review-status or model names in copy; ` +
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
The reviewer's Reanimated line above changes only in the commit of craft unit C3.1.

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
  Take `before` from an export made before your first edit. (`--port` arrives in Step 0.4.)
- **A test that pins source text and breaks because a file moved** is fixed through `tests/helpers/source.ts` (U1.1):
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
| `question` | If `ops/DECISIONS.md` or this program answers it, re-run the unit alone with the answer in its spec. If it is the owner's: write it to `ops/OWNER-REVIEW.md` with the default, build the safe default if one was named, otherwise mark the row `blocked`. Continue |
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
- root, each with the `NODE_PATH` prefix: `review-journeys.js expo/dist` (19 OK and no "STOP" in the output; 17 before session 3) ·
  `surface-budget.js expo/dist` (0 enforced failures) · `flow-audit.js expo/dist` (29 of 29; 26 before session 3) ·
  `a11y-audit.js expo/dist` (axe 0, small targets 0) · `case-stage-audit.js` for screen changes ·
  `overnight-audit.js expo/dist` (with `TZ=America/New_York`) in any round that touches dates, Start a case or Quick Log (session 2 and 3 lessons) · `date-text-check.js expo/dist --port 0` (0 numeric dates) in any round that touches dates or a screen that shows one (session 3) · `prefs-entry-check`, `favorites-check`, `note-check`, `editor-audit`, `states-audit` in any round that changes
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
closed by the last unit that names it; earlier units write "part: <what>" in its Notes; the lead reads each row with
`grep -n '^| <id> '` and appends the row's own close test to the unit's. A row that is already done is never reopened:
the unit's `T-` row cites it. A row's `[Place: …]` tag (C0a triage) names its unit first and other units after "also".

### 4.6 Native loop (lead only)
- **Build** (background command; a foreground call stops at 10 minutes): `export LANG=en_US.UTF-8; cd expo &&
  APP_VARIANT=development npx expo run:ios --device "iPhone 17 Pro" --no-bundler > <SCRATCH>/logs/build-<n>.log 2>&1`.
  After any change to `app.json`, `app.config.ts` or a config plugin, first
  `APP_VARIANT=development npx expo prebuild --platform ios --clean` (`run:ios` regenerates `expo/ios` only when it
  is missing). `expo/ios` is git-ignored and must stay untracked. Record the wall time; a first build has never been
  measured (estimate 10 to 20 minutes).
- **Metro** (one background instance): before U3.1, `APP_VARIANT=development npx expo start --dev-client`; after
  U3.1, only `npm run sim:metro` (starts the mock ACGME server on 127.0.0.1:8137 and Metro with the mock origin).
- **Devices:** small = `xcrun simctl create "Gas SE" com.apple.CoreSimulator.SimDeviceType.iPhone-SE-3rd-generation
  com.apple.CoreSimulator.SimRuntime.iOS-26-2` (375×667, the budget size; if it fails use iPhone 16e and record it);
  standard = iPhone 17 Pro (iOS 26.2); large = iPhone 18 Pro Max (iOS 27.2). Install the built `.app` with
  `xcrun simctl install`. Record the iOS version with every native result.
- **Settings:** `xcrun simctl ui <udid> content_size accessibility-extra-extra-extra-large` · `appearance dark|light`
  · `increase_contrast enabled|disabled`. Reduce Motion: Settings, Accessibility, Motion inside the simulated phone.
  Face ID: the Simulator's Features menu (needs the owner or the computer-use tool).
- **Matrix as a loop:** seed once per device with `xcrun simctl openurl <udid> "gas-anesthesia://dev/seed?scene=demo"`
  (U1.2), then per route `xcrun simctl openurl <udid> "gas-anesthesia://<route>"` and
  `xcrun simctl io <udid> screenshot <file>`. Taps (the built-in simulator tool, by accessibility label) only where a
  state needs them.
- **Filing on a simulator.** Never open `/file` before U3.1 lands. After it: Metro only through `npm run sim:metro`,
  and before any step that opens `/file`, open Preferences, About this build and continue only if it reads
  "ACGME host: mock". Never open `/file` in a Release-configuration build (U5.5): there the web view loads live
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
  <R-1>. Blocked: <units or none>", or "Craft session <next key>", or, at the end of C3, "Craft session k2 (runs during
  the pause; the pause list stays open). Then paused for the owner, then c4". Uncommitted
  intentions: patch files not yet applied, with their paths. Session 1's first commit notes that Y-05b batch 2 is on
  the overflow list, not the next step.
- **Recovery, before branching.** If `git status --porcelain` is not empty (in session 1: beyond `expo/app.json` and
  the program file), or a `claude/craft-*` branch is ahead of `origin/main` (craft), or `git worktree list` shows more
  than one tree, the last session was cut off. Check out that branch. If BATON names an applied patch and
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
- Worktrees: `git worktree remove --force` each folder under `<SCRATCH>/wt`, `git worktree prune`,
  `git branch -D` each `wt/*`; `git worktree list` shows one line.
- Checkout `main`; `python3 scripts/testflight.py check` exits 0.
- **Phone looks (craft; C4 to C10, which make no native change).** After each END gate the lead prepares, and the
  owner publishes, one update to Build A (`python3 scripts/testflight.py update`); the final message names three
  screens for a ten-minute look. A new surface outside the app never ships over the air. An update that adds a stored
  field is never rolled back, only fixed forward.
- Final message per AGENTS.md §3 step 7, with the before and after design numbers and build advice (D-45).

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
6. Never import react-native-reanimated (metro.config.js stubs it; the screen goes blank). Use RN Animated,
   LayoutAnimation with useReducedMotion, and components/flow/SwipeRow.tsx. (This rule holds until the commit of
   craft unit C3.1, which replaces it with: import Reanimated, Worklets, gesture-handler hooks and
   keyboard-controller only inside expo/components/motion/.)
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
    Give it a long timeout or run it in the background. Single test files need no queue.
29. Stop only the processes you started, by their id. Never pkill by a pattern another agent's process could match.
30. Disk is short. Make at most two copies of the packages, delete each copy's node_modules as soon as you are done
    with it, and end every process and browser you started. Under 8 GiB free (df -h /System/Volumes/Data): make no
    new copy and say so.
31. Write nothing in the repository's own folders unless your brief makes you a builder in a worktree: no test
    output, no scratch file, no file named by a shell mistake (C0a found a stray file named "-" in the root).
```

Items 18 to 25 were added by craft session C0a (D-123); items 26 to 31 are the working rules sessions 6 to 10 kept
only in `scratch/ultracode/rules.txt`, brought into this file so that the scratch copy can be made again from it:
`awk '/^## 5\./{s=1} /^## 6\./{s=0} s&&/^```text$/{f=1;next} s&&/^```$/{f=0} s&&f' ops/prompts/ULTRACODE-PROGRAM.md > scratch/ultracode/rules.txt`.

## 6. Session 1: preflight and foundation I

### Step 0 (lead). Never `git add -A` in Step 0.
| # | Step | Done when |
|---|---|---|
| 0.1 | §4.2 start (recovery does not apply: `expo/app.json` and the program file are expected). Create SCRATCH; save the start time | START checks recorded; Chromium installed first (`cd expo && npx playwright install chromium`) |
| 0.2 | Commit the owner's change alone: `git add expo/app.json`, message "chore: export-compliance flag (owner's change)" | One commit |
| 0.3 | Commit the program: `ops/prompts/ULTRACODE-PROGRAM.md`; `ops/prompts/ULTRACODE.md` and `ops/HANDOFF.md` §1 become pointers to §12; `ops/PLAN.md` §5 points here, its items 1a and 5 no longer place the pulled rows in 3.0-1, and its line 34 reads SDK 58, RN 0.88.2; BATON as §4.7; add `export NODE_PATH=…` ("Mac only") to the root block of HANDOFF §3 | One commit |
| 0.4 | Scripts: `screenshots.js`, `a11y-audit.js`, `perf-check.js`, `line-audit.js`, `render-check.js`, `try-lines.js` accept `--port <n>` (default unchanged; 0 means any free port). Record Node, npm and `npm audit --json` counts (X-13); time `npm run check`, e2e and the export | One commit; X-13 done; timings in HANDOFF §3 |
| 0.5 | Decisions of §2 into `ops/DECISIONS.md` | The five answers quote the owner; each approved item cites the approval sentence of the session 1 prompt |
| 0.6 | **Ledger, whole table.** Phase S rows from S-070: first "S-070 UltraCode session 1: preflight, baselines, gate log" (holds the Step 0 numbers), then one row per unit of sessions 1 to 9 that has no row (status todo; Notes = session and close test), and one per severity 4 defect no row names. **Re-tag** to `[D-59: 2.0 finish line (D-nn, was <old place>)]` at the very start of Notes: Y-11a, K-29, F-09, F-09a, K-20, K-21, K-24, P-06, P-09e. **Lettered child rows** tagged 2.0, parents unchanged: K-36a (workday-gap line), K-29a (milestone line), K-23a (rules wrap-up), P-09a1 (expected-id labels). Do not re-tag F-11 (dictation, D-82) or K-37 (its reminder is feed-driven; U7.4 is a new row). **Hygiene:** remove the pipes from Y-05b's Notes; close Y-05a on its evidence; correct S-004's stale "Left"; E-06a to `[D-59: Moved to 3.0-1 (D-82)]`; correct P-09a's tag to `[D-59: Moved to 2.x]`; fix the V-D52f note; renumber the lap chole item at `ops/TESTFLIGHT-REVIEW.md:429` to 391 (388 to 390 stay as cited); add an AI-consent-withdrawal check there | `ledger.py check` and `finish_line.py` exit 0 |
| 0.7 | **Finish-line map.** `ops/release/FINISH-LINE-MAP.md` from `finish_line.py --list`: one line per open 2.0 row with exactly one place (a unit of this program · owner's phone list · consenting resident · attending, D-93 · owner in App Store Connect, Supabase or Anthropic · stays "in testing" under D-60 · after launch, with the reason). Rows that block App Store submission are marked | Rows with no place: 0 |
| 0.8 | Web baseline into `<SCRATCH>/baseline/web`: screenshots (3 sizes, 2 schemes), a11y, flow, surface-budget JSON, contrast standard and increased, journeys JSON, style inventory, `perf-check.js --cases 0,300,1000` (median of three; the new Mac baseline) | Files exist; numbers in S-070 |
| 0.9 | **Native changes in one commit, then the first build:** `npx expo install expo-symbols`; the splash plugin entry with its dark variant; the development-only dev-menu keys. Then prebuild and build (§4.6). Make the first simulator-tool call now, while the owner is present. After Metro has started once, run `npx tsc --noEmit` again: if typed routes changed the result, each worktree also gets `expo/.expo/types/router.d.ts` and `expo/expo-env.d.ts`; if tsc or eslint walk `expo/ios`, add `ios` and `android` to their excludes | "Gas (dev)" opens on three simulators with nothing floating over it; build time recorded |
| 0.10 | **Shell spike** in a throwaway worktree, never merged: `NativeTabs` with five triggers over the existing tab stacks, one screen with the native header and a rose `headerRight`, `/capture` as a `formSheet`. Run on the small device and iPhone 17 Pro, default and largest text | Go or no-go per API in the Y-11 row. A no-go changes U1.8 or U2.2 before any builder starts |
| 0.11 | Read-only agents beside 0.9: (a) stranger review of the commits since BATON's last reviewed commit plus runs 143 and 144; (b) `ops/design/WIDGETS.md`, the P-06 memo (what a next-case widget and a case Live Activity need on SDK 58 with `expo-widgets`: App Group, config plugin, EAS credentials, data path without SQLite, minimum iOS, review surface; go or no-go); (c) `ops/design/RECAP.md`, the K-29 memo (privacy, what counts, formats). After the native matrix exists: (d) a design critic on both baselines against §3 and `ops/design/DESIGN-AUDIT.md`, findings ranked by taps and reading cost and compared with this program's units | Findings are rows; memos committed |

If no simulator build runs after two attempts: record the error, do rounds 1 to 4, skip U1.8, and end the session
asking the owner for `eas build --profile simulator`.

### Session 1 units (five rounds; boundaries A after Step 0, B after round 2, C after round 5)
| Round | Unit | Row | What changes | Main files | Close test |
|---|---|---|---|---|---|
| 1 | U1.1 Test source reader | new | Tests that pin source text read an explicit list of files per feature through one helper, with `whereIs(pattern, feature)` for path pins, so later splits do not break them. Order assertions keep reading the single file that holds both anchors | `expo/tests/helpers/source.ts` (new); the tests naming `components/ui/index.tsx`, `today/index.tsx`, `CasePage.tsx`, `CaptureSheet.tsx`, `QuickLog.tsx`, `log/index.tsx`, `plan.tsx`, `or/index.tsx`, `Discovery.tsx`, `DrugDetail.tsx`, `library/[id].tsx`, `file/[id].tsx` | 1,688 tests; every regex and count unchanged; only the file argument becomes a helper call |
| 1 | U1.2 Demo scene and dev loader | new | One deterministic synthetic scene (a CA-2, about 120 cases, two deficits, a lap chole tomorrow, one case ready to file) and a second holding a v1.0.0 store, for the web scripts and a `__DEV__`-only `gas-anesthesia://dev/seed` route | `scripts/synthetic-lists.js`, a new dev route, `content/appLock.ts`, `tests/app-lock.test.ts` (route list) | `npx expo export --platform ios` (a production-mode bundle): the loader's label is absent from it (test); the matrix loop of §4.6 works. **Then the lead takes the native "before" matrix:** Today, Plan, case page, Log, Library, a drug page, Capture, a crisis page × 3 devices × light and dark × default and largest text (about 96 PNGs) |
| 1 | U1.3 Flags wired | new | Flags are read at run time for the first time: a stored override through `resolveFlags`, and one switch per flag on `/catalogue`, shown only on development and TestFlight builds (the build check that shows Feedback, D-80). All defaults stay off (`tests/flow-model.test.ts:90`). Adds `classicShell` | `content/flags.ts`, the preferences store, `app/catalogue.tsx` | A test proves the production profile hides the switches; a stored non-boolean is dropped |
| 2 | U1.4 Kit split and theme context | new | One file per kit component, re-exported from `components/ui/index.tsx`; theme from a root context with a selector hook, so a preference write no longer re-renders every text node | `expo/components/ui/*`, `services/data.ts`, `app/_layout.tsx` | Re-renders of Today on `recordRecent`, before and after (Playwright probe); gate green |
| 2 | U1.5 Data-loss fixes | new | Delete asks first (a system confirm; U2.7 replaces it with Undo); case notes save on blur and before navigation, as packet 001 did for attending and site; a log draft is dated today | `features/case/CasePage.tsx`, `features/capture/CaptureSheet.tsx`, `content/serviceDay.ts` and its callers | One unit test each; journeys 17 OK; Logger 4 no longer needs "When: Today" |
| 3 | U1.6 Text roles and Dynamic Type | S-013 part | `Txt role=`; add `numeralHero` (34/41, 700, tabular); flow components, `Heading`, `Panel` take `textRoles` (600 where 04 says); per-role `maxFontSizeMultiplier` (04 §2.4); titles wrap at word boundaries | every file the scout's `rg` for raw `fontSize` lists (kit, `components/flow/*`, `plan.tsx`, `catalogue.tsx`, others) | Raw `fontSize` literals outside the scale → 0 by the scout's count rule (new test); emulated largest text: "Resident case log" no longer breaks mid-word |
| 4 | U1.7 Primitives | B-15 | `PressableScale` (a press state everywhere), `Row` and grouped list, `Chip`, `Segmented`, `Toast` (the one floating shadow; Undo and one action; announced to VoiceOver), `Skeleton`, `EmptyState` with an action, `Icon` (SF Symbol through `expo-symbols` on iOS, Lucide on web; sizes 20/24/28, stroke 2). Glyph controls replaced where no gate script names them; `‹ Back` goes in U1.8 | `components/ui/*` (new files), `icons.ts`, `components/flow/*`, `app/catalogue.tsx` | Each on `/catalogue`, axe 0; Pressables without a press state → 0 (test); native check of SF Symbols |
| 5 | U1.8 Native shell | Y-11, Y-11a | **Header:** the v1 screens' pattern (`app/appstore/_layout.tsx`: native header, back, the rose Crisis button in `headerRight`; `features/V1Frame.tsx`: title in the page, shown in the bar once scrolled) is extended to every 2.0 stack through `MotionStack` and `Screen`. Crisis sits in the bar only where `headerCrisisOnRoot` is true; Today, OR, the Library root and the crisis list get none (D-74). The in-scroll "‹ Back" row and "GAS / COMPANION" on tab roots go. **Tabs:** `NativeTabs` with SF Symbols and a count badge on Log when `Platform.OS === "ios"`, glove mode is off, the constant `NATIVE_SHELL` (new `content/shell.ts`) is true and the tester switch `classicShell` is off; otherwise the JavaScript tabs, with real safe-area insets. The shell is chosen once per launch, after preferences load, and kept in a ref; changing glove mode shows "The larger tab bar applies the next time Gas opens." Footers get a bottom inset | `components/ui/MotionStack.tsx`, `components/ui/Screen.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/plan/*` (new stack; URL stays `/plan`), `app/(tabs)/today/about.tsx`, `features/V1Frame.tsx`, `content/shell.ts` (new) | Simulator, three devices, light, dark, largest text: a protocol within 2 taps from every tab root; the bar Crisis visible at any scroll offset on Plan, Log and three pushed screens; edge swipe-back works on a page with `SwipeRow`; Preferences opened from Plan returns to Plan; toggling glove mode keeps the screen and its unsaved state; first-content y on the small device recorded per tab root; with `classicShell` on, the JavaScript shell shows and journeys pass. Web: `crisis-chip` and `or-compact` tests unchanged; flow audit 29 of 29; the bar adds no control on a tab root |

**Notes for U1.8** (API facts read from `node_modules/expo-router/build`, not run):
- OR icon: rose when selected through `selectedColor`. Unselected colour is navigator-wide; try a rose image
  (`src`, `renderingMode="original"`) in light, dark and increased contrast; if it does not hold, record that the
  unselected icon is the system colour.
- A screen that passes `onBack` (Preferences) hides the system back button, shows a left bar button that calls
  `onBack`, and sets `gestureEnabled: false`.
- `<MotionStack />` stays prop-less in `app/_layout.tsx` and the four tab layouts (two tests pin the literal).
- `tests/heuristic-consistency.test.ts:45-46` and `scripts/prefs-entry-check.js:18` pin "‹ Back" and
  "GAS / COMPANION": both go through the table procedure of §4.4.
- Fifteen tests read the kit, `MotionStack` or the tab layout as text (`account-delete`, `case-view`, `catalogue`,
  `crisis-chip`, `favorite-icon`, `feedback`, `haptics`, `heuristic-consistency`, `increased-contrast`, `microcopy`,
  `nav-theme`, `prefs-entry`, `reduced-motion`, `schedule-feed`, `voiceover-states`).
- Y-11 and Y-11a stay open until the phone look at the pause.

**Session 1 ends** with §4.8. Build advice: a new TestFlight build is needed (`expo-symbols`, splash), made at the
pause after session 2. No pause here.

## 7. Sessions 2 to 9

For sessions 2 to 9 the scout computes each unit's file list; units whose lists intersect do not share a round.

### Session 2: foundation II, flagship screens, then the pause
| Round | Unit | Row | What changes | Close test |
|---|---|---|---|---|
| 1 | U2.1 Case page split | new | `CasePage.tsx` (1,141 lines) behind `caseView`: inner components to `features/case/*`, `LogTodayButton` to `features/log/`. No behaviour change. `tests/dictation-off.test.ts:107` uses `whereIs` | Same tests; `case-stage-audit` unchanged; no file over 400 lines |
| 1 | U2.2 Capture as a native sheet | Y-11b part | iOS, when `NATIVE_SHEET` in `content/shell.ts` is true: only `/capture` becomes a `formSheet` (grabber; start with one full detent, add a medium detent only if the pinned primary shows at it). Its content renders nothing while `useScreenCover()` is true, as `GuardedModal` does. Unsaved edits use `usePreventRemove`. The primary is pinned (JS layout). Editor and log sheets keep `GuardedModal`. Web keeps the Modal. Reviewer is mandatory | `tests/app-lock.test.ts` gains: every file setting a `presentation` other than `card` uses the cover guard. Simulator with synthetic text: backgrounding shows the cover, not the note, in the app switcher; with the lock on the note is unreadable before unlock; on the small device the primary is visible with the keyboard up |
| 1 | U2.3 Colour meaning | new | `categoryTone` returns slate with a section icon; 14 `tone="purple"` props and 5 content tones go (the `/catalogue` Suggested sample may stay); a guard test forbids purple and rose outside `roles()` | Count 19 → 0 or 1; contrast audit 0 failures; content hash unchanged |
| 2 | U2.4 Motion and haptics | new | Tokens `expand` 200, `fill` 240, `assemble` 60 ms stagger; the rail fills; chevrons rotate; a completed section folds after 600 ms; sections assemble once after capture. Haptics: `sectionComplete`, `caseBuilt`, `filingMismatch`; `answerChosen` becomes a selection tick | Haptics table test; reduced-motion test; `perf-check` Today first content within 5% (lead, median of three) |
| 2 | U2.5 Safety net | new | An error boundary at the root and tab layouts that keeps Crisis and storage recovery reachable; the splash held until preferences load; `askToFinish` removed (`flow-model.test.ts:93-94` rewritten on `orDim`, by the table procedure) | New test; a dark-mode cold-start recording shows no white frame |
| 3 | U2.6 Today | S-006 | The hero opens today's case at its In-room stage; a filing pill whenever one case is ready (the weekly notification rule stays); the duplicate Preferences button goes (its pinned title string stays on the entry that remains); the bar reads "Paste or type a case" (D-82); first-run cards leave the fold; skeleton while loading; an SVG pace ring and week bars in numeral roles | Fold 12 / 60 → ≤ 9 / ≤ 40 with no case ready, ≤ 10 with the pill; recorded against 7 / 40; next case still 1 tap |
| 3 | U2.7 Case page | S-004 | Stages as a `Segmented` built from three controls still titled Prep, In room, Log; one footer action, always "Case done · log it"; delete with Undo in a toast; feedback in the viewport; friendly date; "Prepared" only after a tick; an action on the empty checklist; a "suggestions pending" line. The tool row stays in place (D-75) | Controls 13 → ≤ 9 with the tool row, or the overage recorded; delete is restorable (test); Planner journey taps no worse |
| 3 | U2.8 Drug and library page | S-008 follow-on | Doses in `NumberChip` and numeral roles; one style for the folds that exist today; no dose, maximum or caution line behind a fold; actions under the dose; the same layout for `rx-*` pages; favourite and note in the bar | Content hash unchanged; text styles 9 → ≤ 7; chips on 27 pages; first content higher than 231 px |

**Checkpoint package (lead).**
- `ops/audits/shots/ultracode/`: 12 before and after pairs from the simulator (Today with the tab bar in view, the
  case page, a drug page, Capture; each in light, dark and largest text), 24 images, each downscaled with
  `sips -Z 1300`, and an `index.md` showing the pairs side by side. Web pairs and one screen recording (capture →
  sections assemble → tick → rail fills) stay in SCRATCH and are named by path.
- `ops/design/WIDGETS.md`, `ops/design/RECAP.md`, and the "Asked at the pause" list of §2 in `ops/OWNER-REVIEW.md`.
- Commit; send `index.md` and its images to the owner with the session's file-sending tool; set BATON's next step to
  "Paused for the owner, then session 3"; do §4.8; **stop**.

**The owner, at the pause.** Run `python3 scripts/testflight.py build` (build A). On the first build after `expo/ios`
exists, confirm the EAS log shows bundle ID `app.rork.anesthassist-medical-suite` and the name without "(dev)". Then
ten minutes on the phone: five tabs and re-tap to top · edge swipe back on a page with swipe rows · Crisis from each
tab root · Capture with the keyboard up · glove mode on: bar height and OR tint (Y-11a) · titles at the largest text
size · Face ID lock while Capture is open. If the shell misbehaves, turn "Classic shell" on in `/catalogue`, note
what failed, and say so.

### Session 3: core flow I
| Round | Unit | Row | What changes | Close test |
|---|---|---|---|---|
| 1 | U3.1 Mock ACGME host | new | `content/acgme/devSite.ts` (loopback host, the mock's entry and list paths, `allowHttp`), returned only inside `if (__DEV__ && process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN)`. `AcgmeTab` (start URL, `originWhitelist`, navigation and message guards) and the base site in `app/file/[id].tsx` read it. A development bundle with no mock origin renders the fallback and never loads live. `isAcgmeHost` and `liveSite` are not edited. About this build shows "ACGME host: mock <origin>" or "live". Server `expo/scripts/mock-acgme-serve.ts` on port 8137; `npm run sim:metro`. First step: row T21 in `ops/THREAT-MODEL.md` and one line in ADR-001. Reviewer is mandatory | With the env set, `npx expo export --platform ios --no-bytecode`: `grep -rl 127.0.0.1:8137` prints nothing; no store profile in `eas.json` sets the value; a test that About reads "live" when unset. Simulator: one synthetic case filed on the mock inside the web view with read-back; e2e 17 of 17 |
| 1 | U3.2 Capture | S-003 follow-on | Yesterday and date chips; When, Read as and Suggestions in one chip row; starters behind one row; the system paste control (`expo-clipboard`, installed) | A clean note is still 3 taps; yesterday's case can be dated; fold within 9 / 30 (enforced) |
| 1 | U3.3 Log sheet | S-005 | Confirm rows are tappable and reopen that field's question; "Log and file now" beside "Log" when filing is possible (D-49); a logged case can be edited; an edited filed case follows rule 13; animated count line; the one-technique shortcut stays (D-76) | Every row changeable (test); logged → file screen in 1 tap; the mock counts no new submission after an edit to a filed case (e2e) |
| 2 | U3.4 Filing | S-058 | The first-run coach's copy and layout (the "This is the case entry form" tap stays until U7.8 confirms a sign-in signal on the live page); Submit pinned; the procedure in the title; a run summary; confirm on Forget; Submit all driven end to end on the mock. Reviewer is mandatory | e2e 17 → ≥ 19 (4 of 4 filed; a failed read-back stops at "1 of 4"; the mock counts exactly n submissions); simulator: Submit all inside the web view on the mock host |
| 2 | U3.5 Log tab | S-007 | One primary "Log a case" that opens Capture in log mode; three lists (To finish, Ready to file, Logged) on `CaseCard`; one queue name everywhere; the v1 history folded; Undo on every receipt; date chips in the quick-log sheet; `QuickLog.tsx` split and its helpers moved to `features/log/` | Fold 13 / 57 → ≤ 10 / ≤ 40 (3 content controls), recorded against 7 / 40; one filled button; microcopy test for the single name |
| 3 | U3.6 Wrap-up | K-23a | Wrap-up for any day; several questions answered in place | 5 cases over 3 days logged in 2 taps plus one per question (journey) |
| 3 | U3.7 Onboarding and the sample case | S-010 follow-on | One sheet after the demo: role, CA-year chips, site and attending typed once. The demo continues through "Case done · log it" to a count line marked "Sample". The demo case carries a sample flag: it never counts in Progress, never appears in To finish, Ready to file, Submit all, export, backup or recap, and is removed when the resident logs a real case or dismisses it | One test per exclusion; the sample logged in ≤ 5 taps and 0 typed characters; a new "First run" journey measures the first real countable case (today 7 taps, 18 characters) |
| 4 | U3.8 Dates, states, weekly review | new | "Fri 18 Dec" everywhere; load gates so no false "0 logged"; "File all ready" files all; to-finish chips reused | Playwright: no `YYYY-MM-DD` text on core routes |

### Session 4: core flow II and reference I
| Round | Unit | Row | What changes | Close test |
|---|---|---|---|---|
| 1 | U4.1 Plan | new | The embedded library browser becomes one "Find a setup" row; planned cases on `CaseCard`; the board manager folds in; Remove has Undo; its internal links point at final routes | Fold controls 14 → ≤ 9 (2 content controls); whole screen 60 → ≤ 25; text styles 10 → ≤ 7; Planner journey still 13 taps |
| 1 | U4.2 OR tab and in-room | new | The Crisis chip stays the first control (D-74); the glove switch and OR-dim share one control after it; case picker on `CaseCard`; OR-dim on with system dark; in-room rows larger; keep-awake on in-room and crisis pages only if approved at the pause; if the installed API allows, a tab-bar accessory showing the case in the room, never the only way to reach it | `or-compact` test unchanged; `/or` joins ENFORCED only if measured within 10 / 30, otherwise the miss is recorded; contrast audit on `/or` in OR-dim; flow audit 29 of 29 (26 when written) |
| 1 | U4.3 Search engine | new | Pure logic: synonyms, brands and abbreviations, each alias row carrying its source (a Gas file and line, or a DailyMed set ID and revision date); an abbreviation with two drug meanings returns both; transposed letters count as one edit; ties rank crisis, then drug, then tool. A golden set of 60 queries written first, 20 held out blind | hit@1 and hit@3 before and after; "TXA", "Precedex", "porpofol" resolve; held-out scored once |
| 2 | U4.4 Library root and search | new | Results first (chips hide while typing); clear button; Search key; autofocus from Today's bar; favourites and recents under the field; tiles for setups, blocks, calculators and crisis; a block facet | First result top ≤ 300 px at 375×667; Today → dose 3 → 2 taps; fold 18 / 33 → ≤ 12 / 30 (6 content controls) |
| 2 | U4.5 Crisis | new | **First commit, before any layout change:** `tests/crisis-page-pins.test.ts` hashes `content/crises.ts` and asserts the page still carries "CRISIS REFERENCE · CALL FOR HELP", the scope notice, "Action acknowledged (clinical reassessment still required)", "Elapsed wall-clock time, not a dosing alarm", "Confirmed patient weight", the confirm tick, the explicit Calculate button and "A vial count is not the dose to administer". Then: one list of 13 (the six v1-only protocols as rows with aliases, routes and screens unchanged, D-12); larger step text; tick without Start; a pinned elapsed timer; the dantrolene helper under its step with all three gates kept; a copied summary of step titles and clock times, nothing new stored | 13 of 13 within 2 taps (flow audit extended); crisis pins, content hash and parity green |
| 3 | U4.6 Calculators | new | Live result where the tool defines no confirm (never the dantrolene helper); the result stays in view; formula open (D-14); one source line (D-86); a Done key; "Result to case notes" | apfel: result visible without scrolling, 5 → 4 taps; tool unit tests untouched |
| 3 | U4.7 Tools | new | Tools grouped by question; no type chips; `?tab=` links into the v1 calculators | `/or/tools` fold 17 → ≤ 11 (≤ 10 when written; restated by the lead, session 4: the third tool row shows once the subtitle and eyebrow went); Drip, MAC and Antibiotic open from search; parity green |
| 4 | U4.8 Shared patient values | new (decision of §2 item 8) | Weight, height, age and sex typed in one tool are offered in the others as tap-to-fill chips with their entry time, after the resident opts in, with the "check against the chart" notice; memory only | Off by default; after opt-in a typed weight is offered with its time in fluid, EBV and local-max and fills on one tap; a storage spy shows no write; gone after Reset, lock and relaunch; absent on `/or/crisis/*` |

### Session 5: proof 1, then build 1
| Unit | Row | What changes | Close test |
|---|---|---|---|
| U5.1 Largest text | S-013, B-09, Y-02a, Z-02d | Real Dynamic Type through `simctl`; `--ax5` in `surface-budget.js`; confirms U1.8's first-content table and fixes what changed since | An action above the fold on Today, Plan, Log, Library and the case page on the small and large devices; the phone half stays open |
| U5.2 Reach | B-11 | A bottom-third measure in `review-pack.js`; primaries moved where they fail | Every primary measured, before and after |
| U5.3 Smoke flows | S-014, L-01, L-02 | Six flows as `.maestro/*.yaml` by visible label and `ops/guides/DEVICE-SMOKE.md` (new). Run with Maestro if installed; otherwise driven with the simulator tool and the rows stay in progress. Flow 6 targets the development bundle ID and asserts "ACGME host: mock" before any tap on Submit. Flow 1 also runs once on an iPad simulator in compatibility mode | 6 of 6, command and output committed |
| U5.4 Kill, background and upgrade | L-06 | Terminate mid-log, and mid-filing on the development build with the mock only; background and return. Upgrade rehearsal on a store-variant simulator build (no `APP_VARIANT`): load the v1.0.0 scene, relaunch, record that older cases are offered once, Progress is unchanged and nothing is lost | 0 duplicate submissions, 0 inconsistent cases; recorded as simulator results; faults become rows |
| U5.5 Performance | L-04, P-04 | A Release-configuration simulator build (never open `/file` in it): cold start, time to log; 1,000 synthetic prepared cases through the workspace store; cap history or add a list-backed screen only where measured slow | Numbers with device, iOS version and build, marked as simulator numbers |
| U5.6 Probes | K-53, B-14b | Calendar redirect against a local 302 server; simulated Face ID enrol, match and cancel | Results in the rows; phone halves stay open |
| U5.7 Bug bash | new | Finders by persona (a CA-1 on day one, a senior with a backlog, a student, a glove user, a largest-text user) drive the web export on their own ports; loop until two dry rounds; batch verify. The lead walks the same journeys natively | Every confirmed defect is a row; severity 3 and 4 fixed this session |
| U5.8 Phone pack | M-09 | Two ordered lists. **Owner alone:** everything needing no ACGME account (items 174, 197, 210, 287, 334, 382, the C-06a steps, this program's new checks), and for item 176 only "ACGME's sign-in page opens inside Gas; note the host if it redirects". First step: if tabs, headers or sheets misbehave, turn Classic shell on, note it, continue. An upgrade step: install the build over v1.0.0 holding three synthetic cases and check them and Progress. **With a consenting resident:** items 176, 178, 188 and the walkthrough's five checks | Every step names its row |

Then the owner runs `python3 scripts/testflight.py build` (build 1) and does the sitting. Findings become rows.

### Order of sessions 6a to 7b since D-118 (this table wins over the unit order below)
The owner approved eight larger changes on 21 December 2026. With them session 6 held 30 units against a cap of 8, so
sessions 6 and 7 are each split in two (D-119). Plans, corrections and close tests:
`ops/design/APPROVED-CHANGES.md`. The rest of session 5 comes first: S-338 with S-341, s5-g, s5-h, s4-t1 (one after
the other), S-342, S-363 and S-365, then U5.5, the second bug bash, the native matrix and the gate.

| Session | Round | Units | Why here |
|---|---|---|---|
| 6a, the case store | 1 | S-344 (design note), S-238 (receipts in the backup), S-237 | The backup is safe before any data moves. Offer the owner a TestFlight build after this round |
| | 2 | S-345 (scripts), S-346 (typed note; only once S-338 is done) | S-346 and S-348 both edit `app/_layout.tsx` |
| | 3 | S-347 (the store and the move) | Alone |
| | 4 | S-348 (one write per case) | Alone |
| | 5 | S-349 (proof, lead) | `main` does not move and no build is made between S-347 and the end of S-349 |
| 6b, counting | 1 | S-343 with S-240 and S-245 (one builder); S-350 (bold crisis doses); S-460 (names: an unknown word beside a removed name goes too, one tap puts it back, D-121; measured before it is kept) | The count is right before totals and guidance use it |
| | 2 | S-351 (on ACGME, by your word); S-352 (tap to the first drug) | |
| | 3 | S-353 (the import question); S-354 (counting rule) | One after the other if the scout finds a shared file |
| | 4 | S-355 (the totals sheet) | |
| | 5 | U6.3 | |
| 7a, progress and daily use | 1 | U6.4; U6.6; S-243 | |
| | 2 | S-356 (one set of details); S-241 with S-242 | Kill tests again after S-356 |
| | 3 | S-239; S-244; S-246 | S-246 lands before the match card work |
| 7b, filing and features, then freeze | 1 | S-357 (reading the page again); S-361 with S-335 (one row per use on drug pages) | S-361 before U7.1: both change dose lines (D-119) |
| | 2 | S-358 (spelling pairs); U7.1 | |
| | 3 | S-359 (notes still open); U7.2; U7.4 | |
| | 4 | S-360 (the one tap) | Alone, adversarial review, mock only |
| | 5 | U7.3 | The freeze follows |

If 6a runs short of time, S-346 and S-237 move out, never S-349. U6.1, U6.2, U6.5 and U6.7 go to Overflow. U7.5 to
U7.8 stay conditional. S-247 is in session 8, whose U8.1 also covers the new store, the word state, the totals, the
spellings and the kept note. U8.1 covers the drug pages of S-361 too.

### Session 6: reference II and progress (sitting fixes first)
| Unit | Row | What changes | Close test |
|---|---|---|---|
| U6.1 Library pages | M-12, S-008 | Add-to-case and the note move out of the reading path; block pages lead with the image; `DeepDive` and `EvidenceBadge` adopted; glance chips for duration and blood loss on a fresh blind set | Blind precision ≥ 95% or the chip stays off; readability report before and after |
| U6.2 Small batch | new | `Field` types (email, one-time code, autocorrect on notes); residency date without typing; a searchable block chooser; buttons on dead ends; an emergency-contact prompt on the crisis list; the Anticoagulation answer card first; My checklists as rows | Code autofill offered (simulator); axe 0; no clinical string changed |
| U6.3 Deficit guidance | new (packet 017), K-36a | Each deficit lists the rotations and setups that fill it, with pace and forecast; with a connected feed, "n workdays without a case logged" | Every deficit shows ≥ 1 thing that fills it; Progress equals fileable cases (D-88) |
| U6.4 Progress screen | new | Rings and bars in numeral roles, deficits first, a year heatmap of days with cases, no streak pressure | Fold measured; axe 0; first content with 1,000 cases within the session 5 number |
| U6.5 Milestones | K-29a | One line in the toast, once: "Minimum met", "100th case" | Unit test over a synthetic year |
| U6.6 Backup | new | Export as a file through the share sheet; last-export age in Preferences; a monthly nudge | 1,000 synthetic cases exported and restored twice with identical hashes |
| U6.7 Draft message | K-21 | "Text my attending": a plan message from the case, to copy or share, never sent by Gas | De-identified output (test); 2 taps from the case page |

### Session 7: features, then freeze. No feature unit starts after this session.
| Unit | Row | What changes | Close test |
|---|---|---|---|
| U7.1 Dose arithmetic for the case weight | new (packet 016) | Only where Gas's cited source gives a per-kilogram dose and states the weight to use. The line names it: "2–2.5 mg/kg × 70 kg (actual weight, as entered) = 140–175 mg", same source tag. No stated basis, no product. Each row of the weight-basis map cites its source. Pediatric outputs come only from the existing v1 functions (D-12, D-30). No rounding beyond the source; a maximum the source states caps the product; nothing on crisis pages. The weight is typed on the page or tapped from the case's value or the U4.8 chip, never filled in unasked. Behind flag `doseForWeight`, default off; on by default only in the commit that records the attending's review. One line in `ops/CONSIDERATIONS.md` (App Review 1.4.2) | A hand-worked fixture per drug and a second independent computation agree; every product shows its weight basis; with the flag off no computed dose appears in the web export (test); the map and feature are one item in "Final attending review" (D-93) |
| U7.2 Offline accuracy | P-09a1, P-09e | A blind first-detail set first, then rules (anesthesia 22/24, ASA 20/24, emergency 22/24 today); expected-id labels for `prepare` and `calculators`; Wilson bounds in `ops/evals/accuracy.md`; the "in testing" sentence on the E-23 "About suggestions" details sheet only (D-51) | Blind set scored once; `eval:compare` shows no drop |
| U7.3 Attending card | F-09, F-09a, K-24 | A private card per attending; a post-log prompt "Anything Dr X prefers?" with an identifier and tone check on each entry; the field says not to enter patient details; preferences appear as to-dos on the next case with that attending. First step: row T22 in the threat model | An entered preference appears on the next case (journey); the store is in the backup format and nowhere else; a test shows no request carries it |
| U7.4 End-of-shift reminder | new | One opt-in local notification at a time the resident picks (default 17:00 on weekdays), counts only | Fires on the simulator; off by default |
| U7.5 Recap (only if `RECAP.md` was approved) | K-29 | A weekly and monthly in-app card. The shared image shows counts only: no date or week label, site, attending or case label; a category with fewer than 3 cases is folded into "Other"; app-use counters stay on the in-app card (D-60 FR3); the resident sees the exact image before the share sheet opens | A synthetic week holding one rare-category case yields an image that does not name it (test) |
| U7.6 Quick actions (only if approved) | new | Long-press the icon: Log a case, Paste a plan, Crisis | Each opens its screen from a cold start |
| U7.7 Rating prompt (only if approved) | new | The system rating dialog once, after the tenth filed case | Never shown before; never twice (test) |
| U7.8 Field map from a resident's notes (only if notes arrived) | D-31 | Field map v2 and the coach's sign-in detection from what the resident saw on the live form | Mock e2e updated; the row says what is still unverified |

### Session 8: proof 2, trust and release, then build 2
| Unit | Row | What changes | Close test |
|---|---|---|---|
| U8.1 Proof 2 | S-013, S-014, L-06 | U5.1, U5.3, U5.4 and one bug-bash round re-run over every screen and store changed in sessions 6 and 7 (kill tests include the attending card store; a session 5 backup restores into this build); the phone pack regenerated | Same pass marks as session 5 |
| U8.2 Close on evidence | C-22, C-20, P-07, L-23, L-03, L-05 | The 2.0 rows an agent can close: the meter's unit evidence; the security and privacy remainders; L-23 wording in the policy draft; the simulator halves of L-03 and L-05; App Review notes and the privacy-label draft updated for reminders, the attending card and backup | Each row closed with evidence or its remaining half named |
| U8.3 Final reviews | Z, C-20 | A completeness critic over every row this program closed; a security and privacy pass over the whole diff since 257700f (identifier paths, new stores in the backup format, the mock-host guard, consent, the sample flag); `ops/THREAT-MODEL.md` re-read as its §4 asks; the "Final attending review" list complete and numbered, nothing marked reviewed | Findings are rows; severity 3 and 4 fixed |

Then build 2 and a 20-minute second sitting; residents are invited to this build (L-12, Y-14).

### Session 9: launch prep
Before U9.2: what ASRA and MHAUS answered (S-362).

| Unit | Row | What changes | Close test |
|---|---|---|---|
| U9.1 Store screenshots | L-17a | Six frames from the demo scene on the simulator at the sizes App Store Connect asks for (confirm there): note → checklist; log in two taps; what you are short on; file from Gas (only if the live filing is recorded); crisis in two taps; free and private | Synthetic data only; each caption backed by an evidence row |
| U9.2 Listing, privacy, What's New | L-13, L-17a, C-19, L-11 | Final listing text; privacy-label answers; App Review notes; What's New rewritten from the rows this program closed, its filing line following the owner's answer to GAS2-L17-1; policy and support pages ready for the owner to publish | 0 claims without evidence; no Siri, dictation, AI accuracy or vendor names claimed |
| U9.3 Icon | K-39, K-40 | When the owner's art exists: layered light, dark and tinted variants, recompressed (the PNG is 1.38 MB) | Icon on the simulator home screen in three appearances |
| U9.4 Finish-line map and hand-over | L-12 | `FINISH-LINE-MAP.md` regenerated; the exact production-profile build command written into `ops/guides/TESTFLIGHT-LOOP.md`; `ops/guides/RELEASE-RECOVERY.md` columns prepared; full gate and smoke 6 of 6 | Rows with no place: 0 |

Then the final test build, if this session changed the app (the icon does).

### Optional track: Lock Screen widget and Live Activity (only on the owner's word at the pause)
Runs on branch `claude/ultracode-extras`, never fast-forwarded to `main` until the owner has completed one EAS build
with the extension from that branch, and ships only after its own phone sitting. Otherwise 2.1.
- **Widget (K-01):** next case, to finish, ready to file. Counts by default; case titles opt-in; no age, attending or
  note text; a snapshot in an App Group with complete file protection. Threat-model row first.
- **Live Activity (K-03):** "Case in room", elapsed time, checklist progress; the title only under the same opt-in;
  never a drug prompt (D-05).

### Overflow (only when a session finishes early; each already has a row)
First: U6.2, U6.1, U6.7, U6.5 (moved here by D-118; 2.1 if no session ends early) · Handoff card (K-20) · learned templates and multi-case edit · Y-05b batches from setup-cesarean, one setup per
commit with a `TESTFLIGHT-REVIEW` line each (the lead runs `line-audit.js`) · the V-D52f1 statements from DailyMed.

## 8. Release steps (the owner; not a session)
1. gas-prod set up per GAS2-PROD-2, and its sign-in email carries the code.
2. A production-profile build from a clean clone of `main` (command in `ops/guides/TESTFLIGHT-LOOP.md` after U9.4;
   `scripts/testflight.py` builds the testflight profile only).
3. A 15-minute sitting on that binary: About this build names the production backend; email-code sign-in; one
   suggestion on a synthetic plan; Delete account with a throwaway address; the weekly reminder fires; upgrade in
   place over v1.0.0.
4. The candidate and last-working columns of `ops/guides/RELEASE-RECOVERY.md` filled.
5. Listing, privacy label (L-13), policy page published (C-19), review account entered.
6. Submit only when one supervised live filing is recorded (ledger row D-31, the Phase D live-form check), or you
   have recorded a decision that changes D-59.

## 9. Verification

- **Per unit:** its close test, measured before and after by the scout's count rule, in the ledger row.
- **Per round:** the ROUND gate, then the native check (§4.5).
- **Per session:** the END checks, the native matrix against the baseline, a stranger review, a completeness critic.
- **The program is done when** (measured, not asserted):
  1. The sample case is logged from a fresh install in ≤ 5 taps and 0 typed characters; the first real countable
     case in ≤ 5 taps plus site and attending typed once.
  2. Note → prepared case in ≤ 3 taps; prepared → logged → filed in ≤ 6 on the mock, inside the simulator web view.
  3. Three cases wrapped up in ≤ 5 taps; Submit all files n of n; 0 cases `filed` without read-back; a sample or
     changed-since-filing case never submitted.
  4. One filled primary per screen; every tab root at its unit target with the budget recorded; no budget raised.
  5. axe 0; contrast 0 under 4.5:1 in light, dark, OR-dim and increased; at the largest text size an action above
     the fold on five screens, on the small and large simulators.
  6. 13 of 13 crisis protocols within 2 taps; a dose in 2 taps from Today; the crisis pins green.
  7. Every deficit shows pace, forecast and something that fills it.
  8. Six smoke flows pass on the simulator; kill tests show 0 duplicates; the v1.0.0 upgrade loses nothing; cold
     start recorded.
  9. De-identification still 252 of 252 with 0 false positives; content hash changed only by Corrections rows.
  10. Both phone sittings have no open severity 3 or 4 finding.
  11. Every open 2.0 row has a place in `ops/release/FINISH-LINE-MAP.md`.
  12. The state is then "ready for the release steps", not shipped: the live filing and the production binary are §8.

## 10. Risks

| Risk | Mitigation |
|---|---|
| The native shell breaks on a phone | Spike in Step 0.10; U1.8 alone in its round; chosen once per launch; a `classicShell` switch on TestFlight builds; the phone look at the pause before anything is built on it |
| The 116 tests that match JSX text | U1.1 first; the table procedure of §4.4; decision and safety assertions never rewritten |
| Xcode 27.2 with RN 0.88.2 and Expo 58 has never been built here | Step 0.9 comes before any native unit; without a build, native units do not start and the owner is asked for an EAS simulator build |
| A native sheet shows private text above the lock | U2.2's cover guard, the extended B-14b test, the reviewer, a phone check |
| Live ACGME opened from a simulator | Rule 3; U3.1 fails closed; the About line checked before every filing step; never `/file` in a Release build |
| A fictitious or edited case reaches ACGME | The sample flag (U3.7); rule 13; both in the reviewer's list and the e2e |
| Clinical drift from design work | Rule 1; UI units cannot touch the content hash; crisis pins before the crisis redesign; dose arithmetic behind a switch |
| A long session loses detail | 8 units at most; the reading bound of §4.2; stop rules; BATON in every commit; scratch that outlives a session |
| 16 GB RAM | Three builders at most; no Xcode build during a round; audits one at a time |
| The schedule slips (ten working days, no slack) | Sessions are in priority order; the conditional units of session 7 go first, then session 6's U6.5 to U6.7; proof sessions 5 and 8 are never cut |
| No resident is available for the live filing | The program does not waive it: §8 step 6. The listing says "designed to" only on the owner's answer to GAS2-L17-1 |
| "Releasable" is misread | After every session `main` has a green gate and passing simulator checks; it is App Store-ready only after a sitting on that commit and §8 |

## 11. The owner's list

**Before session 1.**
- Stay through the first native build (about 30 minutes) to answer permission and simulator-access prompts, or
  choose the session's permission mode yourself; a session never changes it.
- Optional, about 2 minutes: Maestro makes the six smoke flows a repeatable command. Without it the flows are written
  and driven by the simulator tool, and S-014 stays in progress. Check the command against Maestro's install page:

```bash
brew tap mobile-dev-inc/tap
```

```bash
curl -fsSL "https://get.maestro.mobile.dev" | bash
```

**At the pause (after session 2).** Build A and the ten-minute phone look; go or notes; the "Asked at the pause"
list of §2.

**After session 5.** Build 1 and the first sitting (30 to 45 minutes plus a one-hour wait for the session check).

**After session 8.** Build 2 and the second sitting (20 minutes); invite residents.

**When convenient.** Icon candidates from `ops/design/icon/PROMPTS.md` (K-38). GAS2-HQ-1: add the plugin marketplace
on claude.ai so builders get the Expo and React Native skills.

**After session 9.** §8.

## 12. Run it

**Hand-off by this planning session, right after approval:** copy this file to `ops/prompts/ULTRACODE-PROGRAM.md` in
the working tree, uncommitted. Nothing else is changed.

**Session 1.** New session in `/Users/viren/Developer/Gas-TestFlight`, model Opus, then paste:

```text
ultracode

Gas 2.0, VParmar0312/Gas_Anesthesia_Assist_VP (app in expo/), on this Mac. I approved the program in
ops/prompts/ULTRACODE-PROGRAM.md, including the eleven items under "Approved by approving this plan" in its §2.
Record this sentence as my words in ops/DECISIONS.md with today's date.

Read AGENTS.md, ops/BATON.md and the program's §1 to §6. The program file and one line in expo/app.json are
uncommitted in the working tree; Step 0 commits them. Do not read ops/LEDGER.md or ops/HANDOFF.md whole; §4.2 says
what to read instead. Run Session 1 only: Step 0, then the five rounds in its table, using the roles, round
workflow, gates, native loop and boundaries of §4 and the rules block of §5 verbatim in every agent brief. Stop at
the boundaries §4.7 names. End with AGENTS.md "End of every session" and §4.8, on main and clean, and tell me the
build advice and the next session.
```

**Sessions 2 to 9.** New session each time:

```text
ultracode

Continue Gas 2.0 from ops/prompts/ULTRACODE-PROGRAM.md. Read AGENTS.md, ops/BATON.md and the program's §1 to §5 and
the section for the session BATON names. Do not read ops/LEDGER.md or ops/HANDOFF.md whole. Run the one session
BATON names as the next step; if BATON says a session is part-done, finish only that session from the round it
names, then stop. If BATON says the program is paused for me, this message is my go; my answers and notes follow
this line, and anything I do not mention takes its written default. Turn each note into a row before building.
```

## 13. Assumptions (correct any that are wrong)

- "1.5 weeks" is about ten working days at one session a day with no slack; two sessions fit in a day when limits
  allow. The pause, build processing and sittings are yours and take calendar time.
- The owner runs every TestFlight and production build; sessions prepare and advise.
- Opus sessions inherit this Mac's network, so DailyMed and Drive are reachable for sourced units. A blocked host
  marks that unit blocked and the session continues.
- Session sizes are estimates against the repository's own yardstick (6 to 8 commits a session, 6 to 10 units a
  batched run). A session that runs short stops at a round boundary and BATON carries the rest.
- Unit numbers quoted from the audit (literal counts, fold numbers) are starting points; the scout's measured
  baseline is the one recorded.
