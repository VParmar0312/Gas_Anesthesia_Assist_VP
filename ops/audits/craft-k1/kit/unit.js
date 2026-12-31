export const meta = {
  name: 'k1-unit',
  description: 'K1: one unit of typed text or privacy: build, two independent reads with their own lines, mend, read again',
  phases: [{ title: 'Build' }, { title: 'Read' }],
}
// args: { key, lane: 'names'|'numbers', tree, base, rows, rulings }
const ROOT = '/Users/viren/Developer/Gas-TestFlight', S = `${ROOT}/scratch/ultracode`, K = `${S}/k1`
const u = args, W = `${S}/wt/${u.tree}`, PATCH = `${K}/patch/${u.key}.patch`
const BUILD = { type: 'object', additionalProperties: false, required: ['patch', 'files', 'rows', 'scores', 'worse', 'checks', 'tests', 'notes', 'questions'], properties: {
  patch: { type: 'string' }, files: { type: 'array', items: { type: 'string' } },
  rows: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'state', 'rule', 'evidence', 'left'], properties: { id: { type: 'string' }, state: { enum: ['done', 'part', 'not'] }, rule: { type: 'string' }, evidence: { type: 'string' }, left: { type: 'string' } } } },
  scores: { type: 'string' }, worse: { type: 'string' }, checks: { type: 'string' }, tests: { type: 'string' }, notes: { type: 'string' }, questions: { type: 'array', items: { type: 'string' } } } }
const VERDICT = { type: 'object', additionalProperties: false, required: ['pass', 'mustFix', 'rows', 'measured', 'notes'], properties: {
  pass: { type: 'boolean' }, mustFix: { type: 'array', items: { type: 'string' } }, rows: { type: 'array', items: { type: 'string' } }, measured: { type: 'string' }, notes: { type: 'string' } } }
const UNIT = `UNIT ${u.key} of session K1 (typed text and privacy) of Gas 2.0. Worktree ${W}; base commit ${u.base}; patch ${PATCH}. Read ${K}/rules.md first; it binds you. The kit: ${K}/kit/${u.lane} (baseline.md, compare.sh; the kit maker's report with cause and suggested rule for each row: ${K}/kit/${u.lane}-report.json). The other lane works on ${u.lane === 'names' ? 'ages, weights and techniques (parseCaseText.ts, parsePlan.ts, planRead.ts, the age and weight parts of board.ts)' : 'names (deidentify.ts, laterNames.ts, savedName.ts, maskNames.ts, planCheck.ts, the name parts of board.ts)'} at the same time: stay out of those functions; if you must, say so in notes.
ROWS: ${u.rows}
THE LEAD'S RULINGS: ${u.rulings}
`
const build = fixes => agent(`You are the BUILDER of ${UNIT}
${fixes ? `Your earlier work is staged in the worktree. Two readers who did not build it ask for these changes. Make each, or say exactly why one is wrong; then run the kit's comparison and the full checks again:\n${JSON.stringify(fixes)}` : 'Start from the kit maker\'s causes, but check them. Work row by row; after each rule run compare.sh and read every changed line. Write one new test file for the unit with every row\'s own lines, the lines that must stay, and the general cases; show each new test red on the old code.'}
Before you hand over: compare.sh on rows and open, hang.ts, npm run eval:deid, and the full checks once through heavy.sh. Report scores old against new by field, and every line that got worse, by kind and count.`, { label: `${fixes ? 'mend' : 'build'}:${u.key}`, phase: 'Build', schema: BUILD })
const read = (b, lens, asked) => agent(`You did not build this. READER (${lens.name}) of ${UNIT}
Change nothing in ${W} or in the kit; write only in a folder made with mktemp -d under ${S}/nx.noindex/rev and remove any copy of node_modules after. No full suite; single test files and your own scripts are fine, four processes at most.
The builder's report: ${JSON.stringify(b)}
${asked ? `This is the second read. These changes were asked for: ${JSON.stringify(asked)}. Check each, then look for new faults in what changed since.` : ''}
YOUR LENS: ${lens.what}
mustFix: only what this unit made worse or claims and does not do, or a severity 4 fault (a kept name, a wrong number given as the patient's) in the rows of this unit; each with the line that shows it, old result and new result. Older faults outside the unit go to rows, one line each with a severity. Pass only when mustFix is empty.`, { label: `read:${lens.key}:${u.key}`, phase: 'Read', schema: VERDICT })
const LENSES = [
  { key: 'lines', name: 'fresh lines', what: `write your OWN generator, with your own sentence shapes, word lists and typing habits (at least 5,000 lines; residents' shorthand, boards, notes, dictation, odd spacing, capitals, mixed case, other alphabets), without reading the kit's sentence frames first. Run old and new on it and read every line whose result changed; sort them into better, worse, neutral, with counts. Then run the kit's held-out set once, counts only.` },
  { key: 'code', name: 'code and guards', what: `read the whole diff. For each new rule: what is the plain line a resident types that it breaks? Try at least ten for each rule. Does each new test fail on the old code; is any pinned, golden or never-rewritten test weaker; does every door (typed line, board, note, plan form, own note, Siri, CSV, the server copy) agree; can any pattern hang (10,000 letters, commas, spaces, digits, "is "); are the notes, titles and stored records of cases made by older versions still read the same; is a word a doctor needs (a drug, an allergy, an operation, a device, a number with its unit) lost anywhere?` },
]
phase('Build')
let b = await build()
let verdicts = [], asked = null
for (let round = 0; b && b.patch && round < 3; round++) {
  verdicts = (await parallel((round < 2 ? LENSES : LENSES.slice(1)).map(l => () => read(b, l, asked)))).filter(Boolean)
  asked = verdicts.flatMap(v => v.pass ? [] : v.mustFix)
  log(`${u.key} round ${round + 1}: ${verdicts.map(v => v.pass ? 'pass' : `${v.mustFix.length} to mend`).join(', ')}`)
  if (!asked.length || round === 2) break
  b = await build(asked)
}
return { key: u.key, build: b, verdicts, open: asked }
