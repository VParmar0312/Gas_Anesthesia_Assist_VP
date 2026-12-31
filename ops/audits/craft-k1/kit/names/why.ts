/** npx tsx why.ts <tag> <set> <reader> lost|left [n] : where a reader loses words or keeps names, by shape and word, with examples. Not for heldout. */
import { judge, load } from "./metrics";
const [tag, set, reader, kind, n = "25"] = process.argv.slice(2);
if (set === "heldout") throw Error("heldout is never read line by line");
const by = new Map<string, string[]>();
for (const [l, o] of load(set, tag)) { const x = (judge(l, o)[kind as "lost" | "left"] as any)[reader] as string[] | undefined; if (!x) continue; const k = `${l.shape}: ${kind === "lost" ? x.join(" ") : l.gone!.length > 1 ? "full name" : "one name"}`; by.set(k, [...(by.get(k) ?? []), `${JSON.stringify(l.text)} -> ${JSON.stringify((o as any)[reader])}`]); }
for (const [k, v] of [...by].sort((a, b) => b[1].length - a[1].length).slice(0, +n)) console.log(`${v.length} ${k}\n   ${v.slice(0, kind === "lost" ? 2 : 14).join("\n   ")}`);
