// S-054: a drug page's dose line copied, word for word, into the open case's notes. Synthetic case only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { textOf } from "./helpers/source";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { addDoseToNotes, doseNoteLine, doseOnNotes, MAX_NOTES } from "../content/caseNow";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { drugReferences } from "../content/drugs";

const read = (...p: string[]) => textOf(join(...p));
const now = new Date("2027-01-10T12:00:00Z");
const draft = draftFromTemplate(starterTemplates.find((t) => t.id === "gi-mac")!, {
  today: "2027-01-10",
  yearInProgram: 2,
  site: "Synthetic General",
  attending: "Dr Test",
});
const base = (): GasCase => newCase("case-dose", draft, "name", "synthetic", now);

test("S-054: every drug's dose line reaches the notes unchanged, through the de-identifier", () => {
  assert.equal(drugReferences.length, 28);
  for (const d of drugReferences) {
    const r = addDoseToNotes(base(), d, now);
    assert.ok(r.added, d.name);
    assert.equal(r.case.notes, doseNoteLine(d), `${d.name}: the de-identifier changed the dose text`);
    assert.ok(r.case.notes!.endsWith(d.dose), "word for word");
    assert.ok(doseOnNotes(r.case, d));
  }
});

test("S-054: the dose goes on a new line after the resident's notes, once only", () => {
  const [a, b] = drugReferences;
  let c: GasCase = { ...base(), notes: "Synthetic note: room 4 has the video laryngoscope" };
  c = addDoseToNotes(c, a, now).case;
  c = addDoseToNotes(c, b, now).case;
  assert.equal(c.notes, `Synthetic note: room 4 has the video laryngoscope\n${doseNoteLine(a)}\n${doseNoteLine(b)}`);
  const again = addDoseToNotes(c, a, now);
  assert.equal(again.added, false);
  assert.equal(again.reason, "already");
  assert.equal(again.case, c);
});

test("S-054: full notes are left as they are", () => {
  const c: GasCase = { ...base(), notes: "x".repeat(MAX_NOTES - 10) };
  const r = addDoseToNotes(c, drugReferences[0], now);
  assert.equal(r.added, false);
  assert.equal(r.reason, "full");
  assert.equal(r.case, c);
});

test("S-054: drug pages carry the dose button, shown only while a case is open and the app is unlocked", () => {
  assert.match(read("drug"), /<DoseToNotes drug=\{drug\} \/>/);
  const ui = read("features", "case", "DoseToNotes.tsx");
  assert.match(ui, /<Private fallback=\{null\}>/);
  assert.match(ui, /if \(!loaded \|\| error \|\| !c\) return null;/);
  assert.match(ui, /title=\{`Dose to case notes · \$\{name\}`\}/);
});
