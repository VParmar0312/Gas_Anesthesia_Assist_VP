/** npx tsx summary.ts <tag> <set>... : the score by field, as Markdown tables. */
import { judge, load, NAMED, TEXTS } from "./metrics";
const [tag, ...sets] = process.argv.slice(2);
const pc = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "-");
for (const set of sets) {
  const all = load(set, tag).map(([l, o]) => ({ l, o, v: judge(l, o) }));
  const named = all.filter((x) => x.l.gone && !x.l.cell), texts = all.filter((x) => !x.l.cell);
  const words = texts.reduce((n, x) => n + (x.l.keep?.length ?? 0), 0), labels = texts.reduce((n, x) => n + (x.l.label?.length ?? 0), 0);
  console.log(`\n### ${set}: ${all.length} lines, ${named.length} with a name, ${words} clinical words\n`);
  console.log("| Reader | Lines that keep a part of a name | Clinical words lost | Lost per 1,000 |\n|---|---|---|---|");
  for (const r of NAMED) { const left = named.filter((x) => x.v.left[r]).length, lost = texts.reduce((n, x) => n + (x.v.lost[r]?.length ?? 0), 0), of = (TEXTS as readonly string[]).includes(r) ? words : labels; console.log(`| ${r} | ${left} of ${named.length} (${pc(left, named.length)}) | ${r === "kept" ? "not scored" : `${lost} of ${of}`} | ${r === "kept" ? "-" : ((1000 * lost) / of).toFixed(2)} |`); }
  console.log("\n| Field | Right | Blank | Wrong |\n|---|---|---|---|");
  const tell = (name: string, f: (x: (typeof all)[number]) => string | undefined) => { const n = { right: 0, blank: 0, wrong: 0 } as Record<string, number>; for (const x of all) { const r = f(x); if (r) n[r]++; } const t = n.right + n.blank + n.wrong; if (t) console.log(`| ${name} | ${n.right} of ${t} | ${n.blank} | ${n.wrong} |`); };
  tell("attending, a doctor is named as his (sheet)", (x) => (x.l.att ? x.v.att : undefined)); tell("attending, a doctor is named as his (board row)", (x) => (x.l.att ? x.v.attBoard : undefined));
  tell("attending, none may be given (sheet)", (x) => (x.l.att === "" ? x.v.att : undefined)); tell("attending, none may be given (board row)", (x) => (x.l.att === "" ? x.v.attBoard : undefined));
  tell("age band (sheet)", (x) => (x.l.age ? x.v.age : undefined)); tell("age band (board row)", (x) => (x.l.age ? x.v.ageBoard : undefined)); tell("import cell", (x) => x.v.imp);
  const rooms = all.filter((x) => x.l.rooms); if (rooms.length) console.log(`| a room gone from form, case notes and message | ${rooms.filter((x) => !Object.keys(x.v.rooms).length).length} of ${rooms.length} | - | ${rooms.filter((x) => Object.keys(x.v.rooms).length).length} |`);
  const again = all.filter((x) => x.l.again); console.log(`| a second pass changes nothing | ${again.filter((x) => !x.v.again.length).length} of ${again.length} | - | ${again.filter((x) => x.v.again.length).length} |`);
  console.log(`| the server copy refuses the cleaned sheet | - | - | ${texts.filter((x) => x.o.refused).length} of ${texts.length} |`);
  const shapes = [...new Set(all.map((x) => x.l.shape))];
  if (shapes.length > 1) { console.log("\n| Shape | Lines with a name | Keep a part (sheet) | Keep a part (form) | Words lost per 1,000 (sheet) | (form) |\n|---|---|---|---|---|---|"); for (const s of shapes) { const a = texts.filter((x) => x.l.shape === s), n = a.filter((x) => x.l.gone), w = a.reduce((k, x) => k + (x.l.keep?.length ?? 0), 0); const L = (r: string) => ((1000 * a.reduce((k, x) => k + (x.v.lost[r]?.length ?? 0), 0)) / w).toFixed(2); console.log(`| ${s} | ${n.length} | ${n.filter((x) => x.v.left.sheet).length} | ${n.filter((x) => x.v.left.form).length} | ${L("sheet")} | ${L("form")} |`); } }
}
