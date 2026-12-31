/** Called by compare.sh. Prints the lines whose result is not the same, by kind; the held-out set by count only. */
import { judge, load, NAMED } from "./metrics";
import type { Line, Out } from "./types";
const args = process.argv.slice(2), full = args.includes("--all"), sets = args.filter((a) => !a.startsWith("--"));
const FIELDS = [...NAMED, "att", "attBoard", "age", "ageBoard", "ageSiri", "imp", "impSaid"] as const;
const total = new Map<string, number>();
for (const set of sets) {
  const [a, b] = [load(set, "old"), load(set, "new")];
  const kinds = new Map<string, Map<string, string>>(); let changed = 0, better = 0, worse = 0, words = 0, lostOld = 0, lostNew = 0;
  a.forEach(([l, o], i) => {
    const n = b[i][1], [v, w] = [judge(l, o), judge(l, n)];
    if (!l.cell) { words += l.keep?.length ?? 0; lostOld += v.lost.form?.length ?? 0; lostNew += w.lost.form?.length ?? 0; }
    const diff = FIELDS.filter((f) => JSON.stringify(o[f] ?? "") !== JSON.stringify(n[f] ?? "")), again = JSON.stringify(o.again) !== JSON.stringify(n.again) || o.refused !== n.refused;
    if (!diff.length && !again) return;
    changed++;
    const k = new Set<string>();
    const seen = (p: Record<string, string[]>, q: Record<string, string[]>, up: string, down: string) => { for (const r of new Set([...Object.keys(p), ...Object.keys(q)])) { const [x, y] = [p[r]?.length ?? 0, q[r]?.length ?? 0]; if (y < x) k.add(`better: ${up}`); if (y > x) k.add(`WORSE: ${down}`); } };
    seen(v.left, w.left, "a name goes", "a name is kept"); seen(v.lost, w.lost, "a clinical word is back", "a clinical word is lost"); seen(v.rooms, w.rooms, "a room goes", "a room is kept");
    const order = ["wrong", "blank", "right"];
    for (const [name, x, y] of [["attending", v.att, w.att], ["attending on the row", v.attBoard, w.attBoard], ["age", v.age, w.age], ["age on the row", v.ageBoard, w.ageBoard], ["import cell", v.imp, w.imp]] as const) if (x !== y) k.add(`${order.indexOf(y ?? "blank") > order.indexOf(x ?? "blank") ? "better" : "WORSE"}: ${name} ${x ?? "none"} to ${y ?? "none"}`);
    if (w.again.length > v.again.length) k.add("WORSE: a second pass changes it"); if (w.again.length < v.again.length) k.add("better: a second pass changes nothing");
    if (n.refused > o.refused) k.add("WORSE: the server copy refuses the sheet");
    if (!k.size) k.add("read it: changed, and the truth does not say");
    if ([...k].some((x) => x[0] === "W")) worse++; else if ([...k].some((x) => x[0] === "b")) better++;
    const by = new Map<string, string[]>(); for (const f of diff) { const s = `${JSON.stringify(o[f] ?? "")} => ${JSON.stringify(n[f] ?? "")}`; by.set(s, [...(by.get(s) ?? []), f]); }
    const text = `  ${l.id} ${JSON.stringify(l.text)}${l.staff.length ? "" : " (no staff saved)"}\n${[...by].map(([s, f]) => `      ${f.join(",")}: ${s}`).join("\n")}${again ? `\n      second pass ${JSON.stringify(o.again)} => ${JSON.stringify(n.again)}, refused ${o.refused} => ${n.refused}` : ""}`;
    for (const x of k) { total.set(`${set} ${x}`, (total.get(`${set} ${x}`) ?? 0) + 1); kinds.set(x, (kinds.get(x) ?? new Map()).set(l.id, text)); }
  });
  console.log(`\n=== ${set}: ${changed} of ${a.length} lines changed: ${worse} with something worse, ${better} better, ${changed - worse - better} to read. Clinical words lost per 1,000 (form): ${((1000 * lostOld) / words).toFixed(2)} => ${((1000 * lostNew) / words).toFixed(2)}`);
  for (const [k, m] of [...kinds].sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
    console.log(`\n${k}: ${m.size}`);
    if (set === "heldout") continue;
    const rows = [...m.values()]; console.log(rows.slice(0, full ? undefined : 25).join("\n")); if (!full && rows.length > 25) console.log(`  … ${rows.length - 25} more (--all)`);
  }
}
void (0 as unknown as Line | Out);
