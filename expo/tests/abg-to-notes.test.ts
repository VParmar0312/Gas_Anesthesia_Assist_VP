// S-054: the ABG worksheet's typed values copied, as typed, into the open case's notes. Synthetic values only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { abgNoteLine, ABG_NOTE_FIELDS, addLineToNotes, lineOnNotes, addDoseToNotes, doseNoteLine } from "../content/caseNow";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { drugReferences } from "../content/drugs";

const read = (...p: string[]) => readFileSync(join(__dirname, "..", ...p), "utf8");
const now = new Date("2027-01-10T12:00:00Z");
const draft = draftFromTemplate(starterTemplates.find((t) => t.id === "gi-mac")!, {
  today: "2027-01-10",
  yearInProgram: 2,
  site: "Synthetic General",
  attending: "Dr Test",
});
const base = (): GasCase => newCase("case-abg", draft, "name", "synthetic", now);
const full = { ph: "7.31", paco2: "48", hco3: "24", pao2: "92", fio2: "50", sodium: "140", chloride: "104", serumCO2: "23", albumin: "3.1" };

test("S-054: the line lists the sample's own values as typed, in worksheet order", () => {
  assert.equal(
    abgNoteLine(full),
    "ABG values (Gas worksheet): pH 7.31, PaCO₂ 48 mmHg, HCO₃ 24 mmol/L, PaO₂ 92 mmHg, FiO₂ 50%, Na 140 mmol/L, Cl 104 mmol/L, serum CO₂ 23 mmol/L, albumin 3.1 g/dL",
  );
  assert.equal(abgNoteLine({ ph: "7,31", paco2: "48" }), "ABG values (Gas worksheet): PaCO₂ 48 mmHg", "the worksheet refuses a decimal comma, so the line does too");
});

test("S-054 review: a value the worksheet would refuse is left off, never corrected", () => {
  // FiO₂ as a fraction, a slipped pH decimal, a zero: each outside the worksheet's limits.
  assert.equal(abgNoteLine({ fio2: "0.5" }), null);
  assert.equal(abgNoteLine({ ph: "74", paco2: "48" }), "ABG values (Gas worksheet): PaCO₂ 48 mmHg");
  assert.equal(abgNoteLine({ pao2: "0" }), null);
  assert.equal(abgNoteLine({ fio2: "21", ph: "6.5", albumin: "7" }), "ABG values (Gas worksheet): pH 6.5, FiO₂ 21%, albumin 7 g/dL", "limits inclusive");
  // The limits are the worksheet's own: every read(id, min, max) in utils/acidBase.ts for a field on the line.
  const src = read("utils", "acidBase.ts");
  const limits = Object.fromEntries([...src.matchAll(/read\("(\w+)", ([\d.]+), ([\d.]+)\)/g)].map((m) => [m[1], [Number(m[2]), Number(m[3])]]));
  for (const [id, , , min, max] of ABG_NOTE_FIELDS) assert.deepEqual([min, max], limits[id], id);
});

test("S-054: nothing typed, or nothing numeric, gives no line; reference inputs never reach it", () => {
  assert.equal(abgNoteLine({}), null);
  assert.equal(abgNoteLine({ ph: " ", paco2: "abc", hco3: "-3" }), null);
  const ids = ABG_NOTE_FIELDS.map(([id]) => id);
  for (const ref of ["normalAlbumin", "normalGap", "normalHco3"]) assert.ok(!ids.includes(ref), ref);
  assert.equal(abgNoteLine({ ph: "7.4", normalAlbumin: "4", normalGap: "12", normalHco3: "24" }), "ABG values (Gas worksheet): pH 7.4");
  // Every worksheet input that is not a reference is on the line: the two lists cannot drift apart.
  const sheet = read("features", "AcidBase.tsx");
  const inputs = [...sheet.matchAll(/\["(\w+)",\s*"[^"]+",\s*"[^"]*",?\s*\]/g)].map((m) => m[1]);
  assert.deepEqual(inputs.filter((id) => !/^normal/.test(id)).sort(), [...ids].sort());
});

test("S-054: the values reach the notes unchanged through the de-identifier, once, after the resident's notes", () => {
  const line = abgNoteLine(full)!;
  let c: GasCase = { ...base(), notes: "Synthetic note: arterial line in the left radial" };
  const r = addLineToNotes(c, line, now);
  assert.ok(r.added);
  assert.equal(r.case.notes, `Synthetic note: arterial line in the left radial\n${line}`, "the de-identifier changed the values");
  assert.ok(lineOnNotes(r.case, line));
  c = r.case;
  assert.equal(addLineToNotes(c, line, now).reason, "already");
  // A second, different reading is a new line.
  const later = abgNoteLine({ ...full, ph: "7.36" })!;
  assert.equal(addLineToNotes(c, later, now).case.notes, `${c.notes}\n${later}`);
});

test("S-054: the dose path is the same line path (unchanged behaviour)", () => {
  const d = drugReferences[0];
  assert.deepEqual(addDoseToNotes(base(), d, now), addLineToNotes(base(), doseNoteLine(d), now));
});

test("S-054: the ABG page offers the values while a case is open, not the arithmetic", () => {
  assert.match(read("features", "AcidBase.tsx"), /<ReadingToNotes line=\{abgNoteLine\(values\)\} \/>/);
  const ui = read("features", "case", "DoseToNotes.tsx").replace(/\s+/g, " ");
  assert.match(ui, /export function ReadingToNotes\(\{ line \}: \{ line: string \| null \}\) \{ return \( <Private fallback=\{null\}>/);
  assert.match(ui, /if \(!line\) return null;/);
  assert.match(ui, /title=\{`Values to case notes · \$\{name\}`\}/);
});
