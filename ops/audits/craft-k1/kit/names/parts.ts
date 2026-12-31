/** npx tsx parts.ts <checkout> [staff,staff] < lines : for each line, what each rule finds by itself, to see where a fault is. */
import { readFileSync } from "node:fs";
const [root, staffed = ""] = process.argv.slice(2);
const im = async (p: string) => { const m: any = await import(`${root}/expo/${p}`); return { ...(m.default ?? {}), ...m }; };
(async () => {
  const [D, B, P, M, S] = [await im("utils/deidentify.ts"), await im("content/acgme/board.ts"), await im("content/planCheck.ts"), await im("content/acgme/maskNames.ts"), await im("content/acgme/savedName.ts")];
  const staff = staffed.split(",").filter(Boolean);
  for (const raw of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
    const t = raw.replace(/\\n/g, "\n").replace(/\\t/g, "\t"), row = B.parseBoardLine(t, staff);
    console.log(JSON.stringify(t)); const f = (x: any[]) => x.map((y) => `${y.type}:${y.text}`).join(" ; ") || "-";
    console.log(`   deidentify: ${f(D.findIdentifiers(t, staff))}\n   board names: ${B.boardPatientNames(t, staff).join(" ; ") || "-"}   later: ${f(B.namesAfterAge(t, staff, false))}\n   maskNames: ${JSON.stringify(M.maskNames(t, staff))}  cleanText: ${JSON.stringify(P.cleanText(t, staff).text)}\n   people: ${S.readPeople(t, staff).people.map((p: any) => `${p.is} ${t.slice(p.from, p.to)}`).join(" ; ") || "-"}   row: ${JSON.stringify(row && { label: row.label, att: row.attending, age: row.ageBand })}`);
  }
})();
