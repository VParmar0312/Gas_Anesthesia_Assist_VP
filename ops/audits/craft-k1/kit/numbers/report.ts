/** tsx report.ts <set.json> <result.jsonl> [--lines <field>|names|lost] [--row S-000]: the score of one checkout on one set. */
import { readFileSync } from "node:fs";
import { FIELDS, grade } from "./grade";
import type { Item } from "./types";
const [set, res, ...flags] = process.argv.slice(2);
const items: Item[] = JSON.parse(readFileSync(set, "utf8")).items;
const rs = readFileSync(res, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const flag = (f: string) => { const i = flags.indexOf(f); return i < 0 ? undefined : flags[i + 1]; };
const by: Record<string, Record<string, number>> = {};
const count = (k: string, g: string) => { ((by[k] ??= { right: 0, blank: 0, wrong: 0 })[g] += 1); };
let names = 0, kept = 0, keptLines = 0, named = 0, words = 0, lost = 0, errors = 0;
const show = flag("--lines"), only = flag("--row");
for (const r of rs) {
  const x = items[r.n];
  if (r.id !== x.id) throw new Error(`the result is of another set: ${r.id} is not ${x.id}; run compare.sh again`);
  if (only && x.row !== only) continue;
  if (r.error) errors++;
  const g = grade(x, r);
  for (const k of FIELDS) if (g[k]) { count(k, g[k]!); count(`  ${k} on ${x.shape}`, g[k]!); if (show === k && g[k] !== "right") console.log(`${g[k]} [${x.shape}] ${JSON.stringify([x.first, x.text].filter(Boolean))} want ${JSON.stringify(x.truth[k as "kg"])} got ${JSON.stringify(r[k])}`); }
  if (x.names?.length) { named++; names += x.names.length; kept += r.names.length; if (r.names.length) { keptLines++; if (show === "names") console.log(`kept ${r.names} [${x.shape}] ${JSON.stringify(x.text)} -> ${JSON.stringify(r.clean)}`); } }
  if (x.words?.length && r.lost) { words += x.words.length; lost += r.lost.length; if (r.lost.length && show === "lost") console.log(`lost ${r.lost} [${x.shape}] ${JSON.stringify(x.text)} -> ${JSON.stringify(r.clean)}`); }
}
if (!show) {
  const pc = (n: number, of: number) => `${n} (${((100 * n) / of).toFixed(1)}%)`;
  console.log(`| field | lines | right | blank | wrong |\n|---|---:|---:|---:|---:|`);
  const keys = [...FIELDS.flatMap((f) => (by[f] ? [f, ...Object.keys(by).filter((k) => k.startsWith(`  ${f} on `)).sort()] : []))];
  for (const k of keys) { const c = by[k], n = c.right + c.blank + c.wrong; if (!k.startsWith(" ") || flags.includes("--shapes")) console.log(`| ${k.trim()} | ${n} | ${pc(c.right, n)} | ${pc(c.blank, n)} | ${pc(c.wrong, n)} |`); }
  if (names) console.log(`\nNames: ${kept} of ${names} name words kept, on ${keptLines} of ${named} lines with a name.`);
  if (words) console.log(`Clinical words lost: ${lost} of ${words}, ${((1000 * lost) / words).toFixed(2)} per 1,000.`);
  console.log(`Lines ${rs.length}, errors ${errors}.`);
}
