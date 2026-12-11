/** W-06: calculators pre-filled from the case (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { newCase, type GasCase } from "../content/caseWorkspace";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { emptyPlanForm } from "../content/planForm";
import {
  caseMeasures,
  caseToolLinks,
  prefillFor,
  prefillFromParams,
  pediatricPrefill,
} from "../content/caseSizing";
import { toolDefinitions } from "../content/tools";

const now = new Date("2026-12-08T12:00:00Z");
const base = (): GasCase =>
  newCase("case-1", {} as AcgmeCase, "name", "Lap chole", now);
const tool = (id: string) => toolDefinitions.find((t) => t.id === id)!;

test("weight and height come from the plan form's patient note first, then the plan text, with their units", () => {
  const c = base();
  c.planText = "Lap chole, 70 kg, GA with ETT";
  c.planForm = { ...emptyPlanForm(now), notes: { patient: "82 kg, 5'10\"" } };
  const m = caseMeasures(c);
  assert.equal(m.weightKg, 82);
  assert.equal(m.heightCm, 177.8);
  assert.deepEqual(m.evidence, ["82 kg", "5'10\""]);
  const d = base();
  d.planText = "Lap chole, 154 lb, GA";
  assert.equal(caseMeasures(d).weightKg, 69.9);
  assert.equal(caseMeasures(base()).weightKg, undefined);
});

test("a number without a unit is not a weight; the resident's own items count, setup items do not", () => {
  const c = base();
  c.planText = "Room 82, case 3";
  c.checklist = [
    { text: "Child 20 kg", done: false, from: "setup", phase: "Room" },
    { text: "Patient is 60 kg", done: false, from: "mine", phase: "Mine" },
  ];
  assert.equal(caseMeasures(c).weightKg, 60);
});

test("each calculator gets only its own fields, and only values inside the field's range", () => {
  const adult = { weightKg: 82, heightCm: 178, evidence: [] };
  assert.deepEqual(prefillFor(tool("body"), adult), {
    weight: "82",
    height: "178",
  });
  assert.deepEqual(prefillFor(tool("lung-protective"), adult), {
    height: "178",
  });
  // 4–2–1 arithmetic takes 10–80 kg; a child of 3.2 kg fills EBV but not body size (30–250 kg).
  assert.deepEqual(prefillFor(tool("fluid"), adult), {});
  const infant = { weightKg: 3.2, evidence: [] };
  assert.deepEqual(prefillFor(tool("body"), infant), {});
  assert.deepEqual(prefillFor(tool("ebv"), infant), { weight: "3.2" });
  const links = caseToolLinks(adult).map((l) => l.toolId);
  assert.equal(links[0], "body");
  assert.ok(links.includes("local-max") && links.includes("block-plan"));
  assert.deepEqual(caseToolLinks({ evidence: [] }), []);
});

test("a tool link takes only weight and height, plain numbers, in range", () => {
  assert.deepEqual(
    prefillFromParams(tool("body"), {
      id: "body",
      weight: "82",
      height: "178",
      sex: "female",
    }),
    { weight: "82", height: "178" },
  );
  assert.deepEqual(prefillFromParams(tool("body"), { weight: "8e2" }), {});
  assert.deepEqual(prefillFromParams(tool("body"), { weight: "900" }), {});
  assert.deepEqual(prefillFromParams(tool("local-max"), { percent: "2" }), {});
});

test("W-06 age: a written age gives pediatric preparation under 18, the adult tube from 18; age tools get whole years", () => {
  const child = base();
  child.planText = "6 mo old, 7.5 kg, inguinal hernia";
  const m = caseMeasures(child);
  assert.equal(m.ageMonths, 6);
  const links = caseToolLinks(m);
  assert.equal(links[0].toolId, "pediatric-setup");
  assert.deepEqual(links[0].params, { age: "6", weight: "7.5" });
  assert.ok(!links.some((l) => l.toolId === "adult-ett"));
  // Under one year no age is put into an age-in-years field.
  assert.deepEqual(prefillFor(tool("mac-age"), m), {});

  const adult = base();
  adult.planText = "67 yo F lap chole 70 kg";
  const a = caseMeasures(adult);
  assert.equal(a.ageMonths, 804);
  const al = caseToolLinks(a);
  assert.ok(!al.some((l) => l.toolId === "pediatric-setup"));
  assert.equal(al[1].toolId, "adult-ett");
  assert.deepEqual(prefillFor(tool("mac-age"), a), { age: "67" });
  // E-16 (116th run): Cockcroft-Gault's weight field asks for lean body weight, so the measured 70 kg is not put in it
  // (W-06 filled it); the resident takes the lean weight from Adult body size.
  assert.deepEqual(prefillFor(tool("crcl"), a), { age: "67" });
  for (const t of toolDefinitions)
    for (const f of t.fields)
      if (f.id === "weight" && /lean|ideal|predicted|adjusted/i.test(f.label))
        assert.equal(prefillFor(t, a).weight, undefined, t.id);

  // Ages over 89 never reach the case: de-identification replaces them first.
  const old = base();
  old.planText = "[AGE>89] M hip fracture";
  assert.equal(caseMeasures(old).ageMonths, undefined);
});

test("pediatric preparation takes only an age in months under 216 and a weight in range from a link", () => {
  assert.deepEqual(pediatricPrefill({ age: "6", weight: "7.5" }), {
    age: "6",
    weight: "7.5",
  });
  assert.deepEqual(pediatricPrefill({ age: "216", weight: "0.1" }), {});
  assert.deepEqual(pediatricPrefill({ age: "6.5", weight: "abc" }), {});
  assert.deepEqual(prefillFromParams(tool("mac-age"), { age: "67.5" }), {});
  assert.deepEqual(prefillFromParams(tool("mac-age"), { age: "67" }), {
    age: "67",
  });
});
