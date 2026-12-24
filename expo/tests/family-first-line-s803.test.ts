/** S-803, S-805, S-806: whose weight it is in the first line of a case: the woman's own, her family's, a nurse's. */
import assert from "node:assert/strict";
import test from "node:test";
import { weightSaid } from "../content/acgme/parsePlan";
import { measuresRead } from "../content/acgme/board";
import { caseMeasures } from "../content/caseSizing";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { readCapture } from "../features/capture/readCapture";

const weights = (lines: string[]) => lines.map((s) => [s, weightSaid(s)]);

test("S-803: on a woman's own operation the weight of her mother, her parent or her guardian is not hers", () => {
  const lines = ["hysterectomy", "D&C", "C/S", "TL", "retained placenta"].flatMap((op) =>
    ["her mom is 66 kg", "her mother 66 kg", "pt's mom 66 kg", "stepmom 66 kg", "grandma 66 kg", "guardian 66 kg", "mother-in-law 66 kg"].map((w) => `${op} 31F, ${w}`));
  assert.deepEqual(weights(lines), lines.map((s) => [s, undefined]));
  assert.equal(weightSaid("hysterectomy 52F, mother 78F 60 kg"), undefined);
  for (const s of lines.slice(0, 7)) assert.doesNotMatch(measuresRead(s, s, "12 to <65 years"), /kg/);
});

test("S-803: her own weight stays, before and after her family's, and mom is the patient on a birth", () => {
  for (const [s, kg] of [
    ["hysterectomy 52F 70 kg, her mom is 66 kg", "70 kg"], ["C/S 31F 82 kg, guardian at bedside", "82 kg"], ["TL 34F 60 kg mother at bedside", "60 kg"],
    ["C/S, mom 31F 82 kg", "82 kg"], ["C/S mom G2P1 82 kg", "82 kg"], ["mom 31F 82 kg for C/S", "82 kg"], ["C/S 31F, mom 66 kg", "66 kg"], ["hysterectomy 52F 66 kg", "66 kg"],
    ["T&A 4yo 17 kg, dad 90 kg", "17 kg"],
  ])
    assert.deepEqual([s, weightSaid(s)], [s, kg]);
});

test("S-805, S-806: a nurse's or a twin sister's weight is nobody's, and a patient who is a nurse keeps theirs", () => {
  for (const s of ["T&A 4yo nurse 70 kg", "T&A 4yo 70 kg nurse", "T&A 4yo, nurse is 70 kg", "TKA 70M 66 kg twin sister", "TKA 70M, 66 kg sister at bedside", "TKA 70M, 90 kg surgeon"])
    assert.deepEqual([s, weightSaid(s)], [s, undefined]);
  for (const s of ["47M hernia, works as a neonatal nurse, 90 kg", "47F hernia, retired nurse 90 kg", "TKA 70M 90 kg, RN to bring consent", "TKA 70M 90 kg nurse aware"])
    assert.deepEqual([s, weightSaid(s)], [s, "90 kg"]);
});

test("S-803: the capture sheet gives no weight for that line either", () => {
  for (const [s, read, kg] of [["hysterectomy 52F, her mom is 66 kg", "52F", undefined], ["hysterectomy 52F 70 kg, her mom is 66 kg", "52F, 70 kg", 70]] as const) {
    const r = readCapture(s, []);
    assert.deepEqual([s, r.parsed.read, r.parsed.plan.weightKg, r.rows[0].weight?.[0]], [s, read, kg, kg]);
  }
});

test("S-804, S-750: a checklist line or a patient note about a parent gives the child neither her weight nor her age", () => {
  const now = new Date("2026-12-24T08:00:00Z");
  const start = (typed: string, ageBand?: string): GasCase => ({ ...newCase("case-s804", { procedure: "T&A", ageBand } as never, "typed" as never, "", now), typed });
  const line = (c: GasCase, text: string, from: "plan" | "mine"): GasCase => ({ ...c, checklist: [...c.checklist, { text, from, done: false } as never] });
  const says = (c: GasCase) => { const m = caseMeasures(c); return [m.weightKg, m.ageMonths]; };
  for (const from of ["plan", "mine"] as const) {
    assert.deepEqual(says(line(start("T&A 4yo"), "mom 31F 82 kg here", from)), [undefined, 48]);
    assert.deepEqual(says(line(start("", "3 to <12 years"), "mom 31F 82 kg here", from)), [undefined, undefined]);
    assert.deepEqual(says(line(start("T&A 4yo"), "wt 17 kg", from)), [17, 48]);
    assert.deepEqual(says(line(start("T&A 4yo 17 kg"), "mom 31F 82 kg here", from)), [17, 48]);
  }
  assert.deepEqual(says(line(start("hernia 14 mo"), "wt 5.8 kg", "mine")), [5.8, 14]);
  const form = (patient: string) => ({ ...start(""), planForm: { notes: { patient }, chips: {} } }) as unknown as GasCase;
  assert.equal(says(form("6yo T&A, [NAME] 44F 89 kg"))[0], undefined);
  assert.deepEqual(says(form("6yo T&A 20 kg, foster mom 44F 89 kg")), [20, 72]);
  assert.deepEqual(says(form("82 kg, 60 yo")), [82, 720]);
});

test("S-805, S-806: a nurse or a relative who is only there takes nothing away, and never gives the next number on the line", () => {
  for (const [s, kg] of [
    ["C/S 31F 82 kg RN at bedside, mom 60 kg", 82], ["C/S 31F 82 kg brother here, mom weighs 60 kg", 82], ["TKA 70M 84 kg nurse at bedside, preop weight 75 kg", 84],
    ["TKA 70M per RN 84 kg, admission wt 90 kg", 84], ["hip fx 82F SNF resident 60 kg, preop weight 65 kg", 60], ["T&A 4yo 22 kg nurse at bedside, tumor 5 kg", 22],
    ["TKA 58M 84 kg sister at bedside", 84], ["appy 34F 70 kg sister here", 70], ["nursing home resident 70 kg appy 82F", 70], ["T&A 4yo per RN 22 kg", 22],
    ["appy 34F, 70 kg nurse at bedside, preop weight 75 kg", 70], ["T&A 4yo 17 kg, 66 kg sister at bedside", 17], ["34F nurse 70 kg appy", 70], ["appy 28M surgery resident 70 kg", 70], ["hysterectomy 47F, lives with parents, 70 kg", 70], ["C/S 31F first-time parent 82 kg", 82], ["TL 38F new mom 70 kg", 70],
  ] as const)
    assert.deepEqual([s, weightSaid(s)], [s, `${kg} kg`]);
  for (const s of ["TKA 70M 84 kg nurse at bedside, doula 60 kg", "T&A 4yo 22 kg nurse at bedside, FOB 90 kg", "appy 34F, 70 kg sister here, FOB 90 kg"]) assert.doesNotMatch(weightSaid(s) ?? "", /60|90/, s);
  for (const s of ["C/S 31F, FOB 90 kg", "C/S 31F, doula 66 kg"]) assert.equal(weightSaid(s), undefined, s);
});

test("S-805: a long plan is read in a moment", () => {
  const long = "Nurse to bring consent, 84 kg patient, ketamine 1 mg/kg then roc 50 mg and sister at bedside. ".repeat(60);
  const from = process.cpuUsage().user;
  weightSaid(long);
  assert.ok((process.cpuUsage().user - from) / 1000 < 400);
});
