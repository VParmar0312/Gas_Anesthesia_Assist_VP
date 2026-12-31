/** tsx changed.ts <set.json> <old.jsonl> <new.jsonl> [--all-text]: only the lines whose result changed, with counts by kind. */
import { readFileSync } from "node:fs";
import { FIELDS, grade } from "./grade";
import type { Item } from "./types";
const [set, a, b] = process.argv.slice(2);
const items: Item[] = JSON.parse(readFileSync(set, "utf8")).items;
const read = (f: string) => readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const [old, now] = [read(a), read(b)];
if (old.length !== items.length || now.length !== items.length) throw new Error(`lines: set ${items.length}, old ${old.length}, new ${now.length}`);
const s = (v: unknown) => JSON.stringify(v);
const counts: Record<string, number> = {}, lines: string[] = [];
let changed = 0;
items.forEach((x, i) => {
  const [o, n] = [old[i], now[i]];
  if (o.id !== x.id || n.id !== x.id) throw new Error(`result ${i} is not of line ${x.id}: the set changed since`);
  const [go, gn] = [grade(x, o), grade(x, n)], said: string[] = [];
  for (const k of [...FIELDS, "names", "lost", "clean", "error", "none"] as string[]) {
    if (s(o[k]) === s(n[k])) continue;
    const [f, t] = [(go as any)[k], (gn as any)[k]];
    let kind = f && t ? (f === t ? `${k}: still ${t}` : `${k}: ${f} -> ${t}`) : `${k}: changed, no truth`;
    if (k === "names" || k === "lost") kind = `${k}: ${n[k].length > o[k].length ? "MORE" : n[k].length < o[k].length ? "fewer" : "others"}`;
    counts[kind] = (counts[kind] ?? 0) + 1;
    said.push(`${kind.replace(/^\w+: /, `${k} `)} ${s(o[k])} => ${s(n[k])}`);
  }
  if (said.length) { changed++; lines.push(`${x.id} [${x.shape}] ${s([x.first, x.text].filter(Boolean))} truth ${s(x.truth)}\n    ${said.join("\n    ")}`); }
});
console.log(lines.join("\n"));
console.log(`\n== ${changed} of ${items.length} lines changed`);
const order = (k: string) => (/right -> wrong|blank -> wrong|MORE|error/.test(k) ? 0 : /right -> blank/.test(k) ? 1 : 2);
for (const [k, n] of Object.entries(counts).sort((p, q) => order(p[0]) - order(q[0]) || q[1] - p[1])) console.log(`${String(n).padStart(6)}  ${["WORSE ", "BLANK?", "      "][order(k)]} ${k}`);
