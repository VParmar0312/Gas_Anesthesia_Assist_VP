/** tsx rows-report.ts <rows result.jsonl> [--ok]: for each row, its lines that are not right (and with --ok those that are). */
import { readFileSync } from "node:fs";
import { grade } from "./grade";
import type { Item } from "./types";
const items: Item[] = JSON.parse(readFileSync(`${__dirname}/sets/rows.json`, "utf8")).items;
const rs = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l));
for (const row of [...new Set(items.map((i) => i.row!))]) {
  const mine = items.map((x, i) => ({ x, r: rs[i], g: grade(x, rs[i]) })).filter((a) => a.x.row === row);
  const wrong = mine.filter((a) => !a.x.stay && Object.values(a.g).includes("wrong")).length, blank = mine.filter((a) => !a.x.stay && !Object.values(a.g).includes("wrong") && Object.values(a.g).includes("blank")).length;
  const off = mine.filter((a) => a.x.stay && Object.values(a.g).some((v) => v !== "right")).length;
  console.log(`\n## ${row}: of ${mine.filter((a) => !a.x.stay).length} lines ${wrong} wrong, ${blank} blank; of ${mine.filter((a) => a.x.stay).length} that must stay ${off} not right`);
  for (const { x, r, g } of mine) {
    const bad = Object.entries(g).filter(([, v]) => v !== "right");
    if (bad.length || process.argv.includes("--ok")) console.log(`${x.stay ? "stay " : ""}[${x.shape}${x.door ? ` ${x.door}` : ""}] ${JSON.stringify([x.first, x.from, x.text].filter(Boolean))} ${bad.map(([k, v]) => `${v} ${k}: ${JSON.stringify((x.truth as any)[k])} got ${JSON.stringify(r[k])}`).join("; ")}${r.error ? ` ERROR ${r.error}` : ""}`);
  }
}
