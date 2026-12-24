/** S-641: a case started from a few words gives its age and weight to the calculators, and is named by its operation alone. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { caseMeasures, caseToolLinks } from "../content/caseSizing";
import { isGasCases, startFromText, withTyped } from "../content/caseWorkspace";
import { readCapture } from "../features/capture/readCapture";
import { fileText } from "./helpers/source";

/** "Start the case", as CaptureSheet saves it. */
function started(text: string) {
  const { kind, parsed } = readCapture(text, []);
  assert.equal(kind, "detail", text);
  const made = startFromText(parsed.clean, "2026-12-23", { yearInProgram: 2, site: "Main OR" }, [], "c1", new Date(0), () => undefined, (id) => id, () => [], text);
  return withTyped(made!.case, parsed.fields);
}

test("S-641: the pediatric page opens with the typed age and weight, and the case is named by its operation", () => {
  const c = started("4 yo 17 kg tonsillectomy GETA ASA 1");
  assert.equal(c.draft.procedure, "tonsillectomy GETA");
  assert.equal(c.draft.kind === "procedure" && c.draft.asa, 1);
  assert.deepEqual(caseToolLinks(caseMeasures(c)).find((l) => l.toolId === "pediatric-setup")?.params, { age: "48", weight: "17" });
  assert.ok(isGasCases(JSON.parse(JSON.stringify([c]))));
});

test("S-641: pounds, grams and a second unit leave the name too, and read back as the same weight", () => {
  for (const [text, name, kg, months] of [
    ["TKA 72F 180 lb spinal", "TKA spinal", 81.6, 864],
    ["TKA wt 81.6 kg (180 lb) 60M", "TKA", 81.6, 720],
    ["6 wk pyloric 4.1 kg GETA", "pyloric GETA", 4.1, 1],
    ["preemie 900 g PDA ligation", "preemie PDA ligation", 0.9, undefined],
    // Two weights: none is kept, and the words stay where the resident can read them.
    ["45M lap chole 82 kg 70 kg", "lap chole 82 kg 70 kg", undefined, 540],
  ] as const) {
    const c = started(text), m = caseMeasures(c);
    assert.deepEqual([c.draft.procedure, m.weightKg, m.ageMonths], [name, kg, months], text);
  }
});

test("S-641: an age over 89 is kept nowhere on the case", () => {
  for (const text of ["92 yo hip fx 50 kg spinal", "92F hip fx 50 kg GETA"]) {
    const c = started(text);
    // The case number is drawn at random and held "92" in 25 of 4,000 cases (G-RPQ92), so it is read by its form alone.
    assert.match(c.draft.caseId, /^G-[0-9A-Z]{5}$/, text);
    assert.doesNotMatch(JSON.stringify({ ...c, draft: { ...c.draft, caseId: "" } }), /92/, text);
    assert.deepEqual([caseMeasures(c).ageMonths, caseMeasures(c).weightKg], [undefined, 50], text);
  }
  // The function alone, given the words as typed.
  const raw = startFromText("92 yo hip fx 50 kg", "2026-12-23", { yearInProgram: 2, site: "" }, [], "c1", new Date(0), () => undefined, (id) => id, () => []);
  assert.equal(raw!.case.typed, "50 kg");
});

test("S-641: a parent's weight and age never reach a baby's or a child's case, also when a name was taken out", () => {
  for (const text of [
    "gastroschisis, mom 31F 82 kg", "pyloric 6 wk, mom 31F 82 kg", "VP shunt 3 mo, mom 31F 82 kg", "hernia repair 6 wk, mom 31F 82 kg",
    "6 wk M pyloric, dad 40M 90 kg", "Dad 90 kg and son 8 yo 28 kg appy", "6 yo T&A, mom 31F, 82 kg", "6 yo T&A, 82 kg mom", "dad 40M, 110 kg, MH. 6 yo T&A",
  ]) {
    const m = caseMeasures(started(text));
    assert.ok(m.weightKg === undefined || m.weightKg === 28, `${text}: ${m.weightKg} kg`);
    assert.ok(m.ageMonths === undefined || m.ageMonths < 18 * 12, `${text}: ${m.ageMonths} months`);
  }
  // Her own case keeps her age and weight.
  const hers = caseMeasures(started("C/S, mom 31F 82 kg"));
  assert.deepEqual([hers.weightKg, hers.ageMonths], [82, 372]);
  // The sheet hands over the words as typed beside the cleaned ones.
  assert.match(fileText("features/capture/CaptureSheet.tsx"), /fromText\(parsed\.clean, id, text\)/);
});

test("S-641: T&A, D&C and I&D lose the ASA class like any operation, and ounces leave with their pounds", () => {
  for (const [text, name] of [["T&A 4 yo 18 kg ASA 1", "T&A"], ["4 yo T&A 18 kg, ASA 2", "T&A"], ["D&C 30F 64 kg ASA 2", "D&C"], ["I&D 45M 88 kg ASA 3", "I&D"], ["11 lb 6 oz 6 wk pyloric GETA", "pyloric GETA"]] as const)
    assert.equal(started(text).draft.procedure, name, text);
});
