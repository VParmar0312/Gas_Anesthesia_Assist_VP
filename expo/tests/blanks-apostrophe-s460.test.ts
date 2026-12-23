/**
 * S-460 (D-07): a saved staff name is kept, and saved as the attending, whichever apostrophe it was typed with, a long run of
 * blanks is read fast with each finding in its place, and the review strip counts what was removed. Synthetic text only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { maskUnknownWords } from "../content/acgme/maskNames";
import { parsePlanText } from "../content/acgme/parsePlan";
import { plannedForLog } from "../content/acgme/planToCase";
import { readCapture, removedShown } from "../features/capture/readCapture";
import { deidentify, describeFindings, findIdentifiers, oneSpelling } from "../utils/deidentify";

const clean = (text: string) => readCapture(text, []).parsed.clean;
const N = "[NAME]";

test("S-460: a saved staff name is kept whichever apostrophe either was typed with", () => {
  for (const [typed, saved] of [["O’Brien", "O'Brien"], ["O'Brien", "O’Brien"]]) {
    for (const text of [`Dr. ${typed} TKA 62M`, `TKA ${typed} 62M`]) {
      const r = readCapture(text, [saved]);
      assert.equal(r.parsed.clean, text);
      assert.equal(r.rows[0].attending, saved);
    }
    assert.equal(deidentify(`Dr. ${typed}`, [saved]).clean, `Dr. ${typed}`);
    assert.equal(maskUnknownWords(`TKA with ${typed}`, [saved]), `TKA with ${typed}`);
  }
  assert.equal(clean("TKA O’Brien 62M"), `TKA ${N} 62M`);
});

test("S-460: the attending the note names is saved, not the usual one, whichever apostrophe either was typed with", () => {
  const usual = { yearInProgram: 1 as const, site: "Example Hospital", attending: "Okonedo", today: "2026-12-23" };
  for (const [typed, saved] of [["O’Shea", "O'Shea"], ["O'Shea", "O’Shea"], ["O`Shea", "O'Shea"], ["O'Shea", "O`Shea"], ["O'Shea", "O'Shea"]]) {
    const note = `62M lap chole GETA asa 2 with Dr. ${typed}, no allergies`;
    const { parsed, removed } = readCapture(note, [saved, usual.attending]);
    assert.deepEqual(removed, []);
    assert.equal(parsed.plan.attending, saved);
    assert.equal(plannedForLog(parsed, {}, usual, "2026-12-23", new Set()).draft.attending, saved);
    const pasted = parsePlanText(note, [saved, usual.attending]);
    assert.equal(pasted.plan.attending, saved);
    // The words shown as the evidence are the typed ones.
    assert.equal(pasted.planEvidence.attending, `Dr. ${typed}`);
  }
});

test("S-460: a line with 2,000 blanks is read in under 100 ms, and each finding keeps its place", () => {
  const gap = " ".repeat(2000);
  readCapture("62M Example lap chole", []);
  // The best of five runs: other work on the computer can slow one of them.
  let best = Infinity;
  for (let i = 0; i < 5 && best >= 100; i++) {
    const from = performance.now();
    assert.equal(clean(`62M Example${gap}lap chole`), `62M ${N}  lap chole`);
    best = Math.min(best, performance.now() - from);
  }
  assert.ok(best < 100, `${best} ms`);
  assert.equal(oneSpelling("a   b\t \tc  d e"), "a  b\tc  d e");
  for (const run of [gap, "\n".repeat(5), " \t \n  "]) {
    const text = `${run}Dr. Example${run}MRN 1234567${run}call 555-010-1234`;
    const found = findIdentifiers(text);
    assert.deepEqual(found.map((f) => f.type), ["NAME", "ID", "CONTACT"]);
    for (const f of found) assert.equal(text.slice(f.start, f.end), f.text);
    assert.deepEqual(found.map((f) => f.text.trim()), ["Dr. Example", "MRN 1234567", "555-010-1234"]);
    assert.equal(deidentify(text).clean, `${run}[NAME]${run}[ID]${run}call [CONTACT]`);
  }
});

test("S-460: the review strip counts what was removed by kind", () => {
  assert.equal(describeFindings([{ type: "NAME" }, { type: "NAME" }, { type: "DATE" }]), "2 names, 1 date");
  // The board reader also takes "kowalczyk nowak" from this line, but the note still shows it: one name, not two.
  const note = readCapture("62M Jane kowalczyk nowak TKA spinal", []);
  assert.equal(note.parsed.clean, `62M ${N} kowalczyk nowak TKA spinal`);
  assert.deepEqual(removedShown(note, false), ["NAME"]);
  assert.deepEqual(removedShown(readCapture("OR 3 0730 Jane Kowalczyk 62M TKA\nOR 4 0800 Clara Lindholm 45F lap chole", []), true), ["NAME", "NAME"]);
  const strip = readFileSync(join(__dirname, "../features/capture/IdentifierStrip.tsx"), "utf8");
  assert.match(strip, /Removed before saving · \$\{describeFindings\(/);
});
