export const meta = {
  name: 'gas-c2-units',
  description: 'Craft C2: build units in their own worktrees, critique UI units on screenshots, adversarially review each patch',
  phases: [{ title: 'Build' }, { title: 'Critique' }, { title: 'Review' }],
}
// args: { units: [{ key, row, plan, close, decisions, ui, shots, scout }] }
const ROOT = '/Users/viren/Developer/Gas-TestFlight'
const S = `${ROOT}/scratch/ultracode`
const BUILD = { type: 'object', required: ['patch', 'files', 'before', 'after', 'checks', 'pinned', 'notes'], properties: {
  patch: { type: 'string' }, files: { type: 'array', items: { type: 'string' } }, before: { type: 'string' },
  after: { type: 'string' }, checks: { type: 'string' }, pinned: { type: 'string' }, shots: { type: 'string' },
  notes: { type: 'string' }, questions: { type: 'array', items: { type: 'string' } } } }
const VERDICT = { type: 'object', required: ['pass', 'mustFix', 'rows'], properties: {
  pass: { type: 'boolean' }, mustFix: { type: 'array', items: { type: 'string' } }, notes: { type: 'string' },
  rows: { type: 'array', items: { type: 'string' } } } }
const make = u => {
  const W = `${S}/wt/${u.key}`, PATCH = `${S}/c2/patch/${u.key}.patch`
  const head = `First read ${S}/rules.txt (the rules block: it binds you)` +
    (u.scout ? `, then ${u.scout} (the scout's brief, files, count rule, baseline, pinned tests, risks)` : '') +
    `. Unit spec: ${u.plan} in ${ROOT}/ops/prompts/CRAFT-PROGRAM.md, with the parts of its section 3 it names. ` +
    `Ledger rows named below: read each with grep -n '^| <id> ' ${ROOT}/ops/LEDGER.md (never open that file whole).\n`
  const build = (fixes, who) => agent(head +
    `You are the BUILDER of UNIT ${u.key} (ledger ${u.row}) of Gas 2.0 craft session C2. Worktree W=${W}. If absent: git -C ${ROOT} worktree add -b wt/${u.key} ${W} HEAD && cp -Rc ${ROOT}/expo/node_modules ${W}/expo/node_modules (never symlink). ` +
    `If it exists, continue in it (it holds your earlier staged work). Your shell starts in the main checkout on every call: use absolute paths under ${W} for every read, edit and command; change nothing outside ${W} except files under ${S}/c2/. ` +
    `Other builders work at the same time in other worktrees: keep to your files.\nClose test: ${u.close}\nThe lead's decisions for this unit (they win over the scout where they differ):\n${u.decisions}\n` +
    `Builder rules: never run npm install, npm ci, npm audit fix, prettier on existing files, pods, expo run:ios or expo prebuild; no new dependency; no change to app.json, app.config.ts, eas.json, package.json or metro.config.js; no react-native-reanimated import. ` +
    `Measure the baseline before your first edit and again after, by the same rule. A pinned assertion changes only by the table procedure (ULTRACODE-PROGRAM.md section 4.4): the new assertion must fail on the old code and be at least as specific; return each such change in "pinned" as file:line | old | new | invariant still guarded. ` +
    `Never rewrite crisis-chip.test.ts, the D-13 read-back tests, D-88 tests, appstore-parity, content-hash, the de-identification pins, the app-lock modal guard or crisis-page-pins.test.ts. Never change a clinical string or a v1 file (expo/content/appstore/*.v1.ts, expo/app/appstore/** strings). Never raise a surface budget. ` +
    `While editing run single test files (cd ${W}/expo && npx tsx --test tests/<file>). Before handing over, through the queue (zsh ${S}/heavy.sh '<command>', with a 600000 ms timeout or in the background): npm run typecheck, npm run lint, npm test, each to its own log under ${S}/c2/logs/${u.key}-*.log with its exit code` +
    (u.ui ? `; then your own web export (npx expo export --platform web) and screenshots from the worktree root: NODE_PATH="${W}/expo/node_modules" node scripts/screenshots.js expo/dist --port 0 --routes ${u.shots} --sizes se,promax --schemes light,dark --text default,largest --out ${S}/c2/shots/${u.key}/after (take "before" the same way into .../before from an export made BEFORE your first edit, keep that export at ${S}/c2/${u.key}-dist-before). ` +
      `Also with NODE_PATH set from the worktree root: node scripts/surface-budget.js expo/dist (0 enforced failures; record each tab root's controls and words before and after), node scripts/unit-wrap-check.js expo/dist --port 0, node scripts/a11y-audit.js expo/dist --port 0 (axe 0, small targets 0), and OUT=${S}/c2/shots/${u.key}/contrast node scripts/contrast-audit.js expo/dist standard` : '') + `. ` +
    (fixes ? `\nThe ${who} asked for these changes. Apply each one, or say in notes exactly why one is wrong; then re-run the checks they touch and the full test suite:\n${JSON.stringify(fixes)}\n` : '') +
    `\nThen: cd ${W} && git add -A && git diff --cached --binary --full-index HEAD > ${PATCH} (staging is not a commit; never commit, never stash). ` +
    `Return: patch path; the patch's file list (git diff --cached --name-only); before and after numbers; each check with its exit code and pass/fail counts; the pinned table ('none' if none); shots folder ('' if none); notes (what you did for each named item, anything left undone with the reason, anything a later unit must know); questions only for what is the owner's (with the safe default you built). Report honestly: a failing check is reported with its output, never hidden.`,
    { label: fixes ? `fix:${u.key}` : `build:${u.key}`, phase: 'Build', schema: BUILD })
  const critique = b => agent(head +
    `You are a DESIGN CRITIC with fresh eyes, read-only (change no file, run no build). Read the ten design rules, rubric and anti-patterns in ${ROOT}/ops/prompts/ULTRACODE-PROGRAM.md section 3 and Flowline 2 in CRAFT-PROGRAM.md sections 3.1 to 3.6. ` +
    `Look at the PNGs in ${b.shots} and its sibling "before" folder (light and dark; SE and Pro Max; default and largest text): open at least 24 pictures covering every route and variant kind, more where something looks off. ` +
    `The unit: ${u.key}. Its close test: ${u.close}. The lead's decisions: ${u.decisions}\nBuilder's numbers: before ${b.before}; after ${b.after}; notes ${b.notes}. Score each rubric line 1 to 5 for what this unit changed (faults that were there before and belong to a later craft unit go under rows, not mustFix). ` +
    `mustFix = one concrete change per line at 3 or below that this unit caused or was asked to fix; pass only if none. rows = pre-existing faults worth a ledger row, one line each with route, variant and file name.`,
    { label: `critic:${u.key}`, phase: 'Critique', schema: VERDICT })
  const review = b => agent(head +
    `You are an ADVERSARIAL REVIEWER, read-only on the worktree (change no file there; you may run single test files with npx tsx --test in ${W}/expo and small node one-liners; no build, no full suite). ` +
    `Read the patch ${PATCH} whole and the changed files in ${W}, and try to break it: a clinical string, dose, maximum or caution changed, moved or hidden; a v1 string or screen changed (D-12); a weakened, skipped or deleted assertion ` +
    `(the builder's pinned table: ${b.pinned}: check each row really fails on the old code and is as specific); a never-rewritten test touched; filed without read-back (D-13); Progress counting unfileable cases (D-88); any identifier path (D-07); ` +
    `a private value stored or shown outside its guard; a native modal or sheet the lock cover does not hide (B-14b); a native-only API with no web fallback or an import that throws on a binary without the module; a react-native-reanimated import; ` +
    `a crisis pin that is green while its sentence is not on screen; a crisis route that now reaches an engine, glass or @expo/ui module; Crisis missing, doubled or hard to reach (D-74); a surface budget raised or its counting changed (D-61); a colour meaning broken (purple only Suggested, red only crisis or destructive); ` +
    `an accessibility regression (contrast under 4.5:1 for text or 3:1 for a control edge, a target under 44 pt, text that no longer scales, a lost label or role); a new dependency or config change; review-status or vendor names in copy; a new test that would pass on the old code; a claim the evidence does not show. ` +
    `Builder's claims: before ${b.before}; after ${b.after}; checks ${b.checks}; notes ${b.notes}. Close test: ${u.close}. The lead's decisions: ${u.decisions}\n` +
    `Write your own probes rather than trusting the builder's tests (for example run the new guard against a deliberately bad sample in a folder under ${S}/nx.noindex/rev made with mktemp -d). pass only if nothing must change. mustFix = concrete changes with file:line. rows = findings that are real but outside this unit, one line each.`,
    { label: `review:${u.key}`, phase: 'Review', schema: VERDICT })
  return { build, critique, review }
}
async function run(u) {
  const { build, critique, review } = make(u)
  let b = await build()
  if (!b) return { key: u.key, status: 'died' }
  if (!b.patch) return { key: u.key, status: 'question', build: b }
  const rows = []
  let c = null
  if (u.ui && b.shots) {
    c = await critique(b)
    if (c) rows.push(...c.rows)
    for (let i = 0; c && !c.pass && i < 2; i++) {
      const nb = await build(c.mustFix, 'design critic')
      if (!nb || !nb.patch) break
      b = nb; c = await critique(b); if (c) rows.push(...c.rows)
    }
  }
  let r = await review(b)
  if (r) rows.push(...r.rows)
  for (let i = 0; r && !r.pass && i < 2; i++) {
    const nb = await build(r.mustFix, 'adversarial reviewer')
    if (!nb || !nb.patch) break
    b = nb; r = await review(b); if (r) rows.push(...r.rows)
  }
  log(`${u.key}: critic ${c ? c.pass : 'n/a'}, review ${r ? r.pass : 'missing'}`)
  return { key: u.key, status: 'built', build: b, critique: c, review: r, rows }
}
const out = await parallel(args.units.map(u => () => run(u)))
return out.map((o, i) => o || { key: args.units[i].key, status: 'threw' })
