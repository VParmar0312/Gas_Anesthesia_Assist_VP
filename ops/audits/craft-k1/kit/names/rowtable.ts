/** npx tsx rowtable.ts <tag> [row] : the lines of sets/rows.json that do not meet their row's test; with a row, its lines in full. */
import { judge, load, meets, show } from "./metrics";
const [tag, only] = process.argv.slice(2);
const by = new Map<string, string[]>(), n = new Map<string, number[]>();
for (const [l, o] of load("rows", tag)) {
  if (only && l.row !== only) continue;
  const v = judge(l, o), ok = meets(v, l), c = n.get(l.row!) ?? [0, 0, 0, 0]; n.set(l.row!, c); const own = !l.id.endsWith("~"); c[own ? 0 : 2]++; if (!ok) c[own ? 1 : 3]++;
  if (!ok) { const m = [show(v.left) && `kept ${show(v.left)}`, show(v.lost) && `lost ${show(v.lost)}`, show(v.rooms) && `room ${show(v.rooms)}`, v.again.length && `again ${v.again}`, v.imp && v.imp !== "right" && `cell ${v.imp}: "${o.imp}" (${o.impSaid})`, v.att && v.att !== "right" && `att ${v.att}: "${o.att}"${o.asked ? " asked" : ""}`, v.attBoard && v.attBoard !== "right" && `row att ${v.attBoard}: "${o.attBoard}"`, v.age && v.age !== "right" && `age ${v.age}: "${o.age}"`, v.ageBoard && v.ageBoard !== "right" && `row age ${v.ageBoard}: "${o.ageBoard}"`].filter(Boolean).join(" · "); by.set(l.row!, [...(by.get(l.row!) ?? []), `- ${l.id} ${JSON.stringify(l.text)} -> ${m}`]); }
}
for (const [row, c] of n) console.log(`\n${row}: ${c[1]} of ${c[0]} of the row's own lines fail, ${c[3]} of ${c[2]} like them\n${(by.get(row) ?? []).join("\n")}`);
