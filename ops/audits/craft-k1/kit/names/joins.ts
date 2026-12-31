/** npx tsx joins.ts <checkout> [n=6000] [seed=5] : S-783. Random joins of parts, cleaned twice; counts the texts whose second pass changes something, for the log's own note (cleanPrivateFields), the case notes (setCaseNotes) and the plan form (setNote). */
const [root, n = "6000", seed = "5"] = process.argv.slice(2);
const im = async (p: string) => { const m: any = await import(`${root}/expo/${p}`); return { ...(m.default ?? {}), ...m }; };
let s = Number(seed); const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const PARTS = ["Hollis, John", "Mr. Hollis", "with Henrik", "Pt Maria Gomez", "MARSH, HELEN", "Tellez 62M", "owen j tellez", "Smith", "Dr. Lee", "Dr. Lee drew the anatomy", "Kim", "attending Walsh", "MRN 1234567", "555-123-4567", "Dec 4", "12/3/26", "94F", "62M", "45 yo F", "from Boston", "lap chole", "TKA", "Ex Lap", "Compazine, Zofran", "Foley is 16 F", "Ross procedure", "Cook", "Stone", "OR 7", "GETA", "asa 3", "Second IV", "for Priya", "Baby boy Osei", "was anxious", "wife", "stepson 40M", "Cards:", "brandt m", "Hill"];
const STAFF = ["Lee", "Kim", "Walsh", "Okafor", "Nguyen"], NOW = new Date(0);
(async () => {
  const [Q, N, F] = [await im("content/acgme/quickLog.ts"), await im("content/caseNow.ts"), await im("content/planForm.ts")];
  const reader: Record<string, (t: string) => string> = { own: (t) => Q.cleanPrivateFields({ note: t }, STAFF).case.note ?? "", notes: (t) => N.setCaseNotes({ id: "c", draft: {}, checklist: [], history: [] }, t, STAFF, NOW).case.notes ?? "", form: (t) => F.setNote(F.emptyPlanForm(NOW), "patient", t, STAFF, NOW).form.notes.patient ?? "" };
  const bad: Record<string, string[]> = { own: [], notes: [], form: [] };
  for (let i = 0; i < +n; i++) {
    const text = Array.from({ length: 2 + Math.floor(rnd() * 4) }, () => pick(PARTS)).reduce((a, b) => a + pick([" ", " ", ", ", ". ", "\n", " | ", " - "]) + b);
    for (const [k, f] of Object.entries(reader)) { const once = f(text), twice = f(once); if (once.trim() !== twice.trim()) bad[k].push(`${JSON.stringify(text)} -> ${JSON.stringify(once)} -> ${JSON.stringify(twice)}`); }
  }
  for (const [k, v] of Object.entries(bad)) console.log(`${k}: ${v.length} of ${n} change on a second pass\n   ${v.slice(0, 12).join("\n   ")}`);
})();
