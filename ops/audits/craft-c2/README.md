# Craft session C2: scout briefs and the lead's decisions

Written 26 Dec 2026 at commit e72a30b8 (before round 1), by read-only scouts. Line numbers are of that commit; round 1
(T-C2.R) moved some of them. Read `decisions.md` first: it wins over a scout brief where they disagree. The plan
(`ops/prompts/CRAFT-PROGRAM.md` §5, C2) and `ops/DECISIONS.md` win over both.

| File | Unit | Round |
|---|---|---|
| `c2-1.md` | C2.1 Icons | 2 |
| `c2-4.md` | C2.4 State kit | 2 |
| `c2-2.md` | C2.2 Controls and pills | 3 |
| `c2-3.md` | C2.3 Notice and Panel (after C2.2) | 3 |
| `c2-5.md` | C2.5 Native bars (alone) | 4 |
| `c2-6.md` | C2.6 Splash and launch | 5 |
| `c2-7.md` | C2.7 Signatures (three design variants and a judge first) | 5 |

`unit-workflow.js` is the script round 1 ran on (build, design critic, adversarial reviewer for each unit); pass it to
the Workflow tool with `args: {units: [{key, row, plan, close, decisions, ui, shots, scout}]}`. It writes to
`scratch/ultracode/c2/` on the Mac.
