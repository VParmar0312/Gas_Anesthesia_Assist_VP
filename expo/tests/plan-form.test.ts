/** W-07: the plan form inside a case (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addCustomChip,
  applyDrugSet,
  dotMatches,
  dotQuery,
  emptyPlanForm,
  isDrugSets,
  isPlanForm,
  PLAN_SECTIONS,
  planFormBuildText,
  planFormLines,
  saveDrugSet,
  sectionChips,
  setNote,
  stripDot,
  toggleChip,
} from "../content/planForm";
import { drugReferences } from "../content/drugs";
import { sources } from "../content/sources";
import {
  applyPlanForm,
  isGasCases,
  newCase,
  toggleCaseItem,
} from "../content/caseWorkspace";
import { AcgmeCase } from "../content/acgme/caseModel";
import { MyChecklist } from "../content/myChecklists";

const now = new Date("2026-12-07T12:00:00Z");
const draft: AcgmeCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2026-12-08",
  yearInProgram: 2,
  site: "Main OR",
  attending: "Okafor",
  ageBand: "12 to <65 years",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};

test("drug chips are drug-library names only, grouped by the library's own category", () => {
  const library = new Set(drugReferences.map((d) => d.name));
  for (const s of PLAN_SECTIONS.filter((x) => x.drugs))
    for (const c of s.chips) assert.ok(library.has(c), `${s.id}: ${c}`);
  const chips = (id: string) => PLAN_SECTIONS.find((s) => s.id === id)!.chips;
  assert.ok(chips("induction").includes("Propofol"));
  assert.ok(chips("induction").includes("Rocuronium"));
  assert.ok(chips("maintenance").includes("Sevoflurane"));
  assert.deepEqual(chips("emergence").sort(), [
    "Flumazenil",
    "Glycopyrrolate",
    "Naloxone",
    "Neostigmine",
    "Sugammadex",
  ]);
  // J-K35a: the PONV section now shows the antiemetic library (W-07 gap closed).
  assert.deepEqual(chips("ponv"), [
    "Ondansetron",
    "Dexamethasone",
    "Droperidol",
    "Aprepitant",
  ]);
  assert.equal(PLAN_SECTIONS.length, 10);
});

test("J-K35a: antiemetics are in the drug library, categorised and cited", () => {
  const anti = drugReferences.filter((d) => d.category === "Antiemetic");
  assert.deepEqual(
    anti.map((d) => d.name),
    ["Ondansetron", "Dexamethasone", "Droperidol", "Aprepitant"],
  );
  for (const d of anti) {
    assert.equal(d.source, "ponv-2020", d.name);
    assert.ok(sources[d.source], `source ${d.source} registered`);
    assert.ok(/consensus guidelines \(2020\)/.test(d.dose), d.name);
  }
  // The PONV hint no longer says the library is empty.
  const ponv = PLAN_SECTIONS.find((s) => s.id === "ponv")!;
  assert.ok(!/no antiemetics/.test(ponv.hint));
});

test("chips toggle, custom chips are de-identified, and lines read as the plan", () => {
  let f = emptyPlanForm(now);
  f = toggleChip(f, "induction", "Propofol", now);
  f = toggleChip(f, "induction", "Rocuronium", now);
  f = toggleChip(f, "induction", "Rocuronium", now);
  f = addCustomChip(f, "ponv", "Ondansetron", [], now).form;
  const r = addCustomChip(f, "ponv", "MRN 12345678", [], now);
  assert.ok(r.removed.length > 0);
  assert.ok(!JSON.stringify(r.form).includes("12345678"));
  f = setNote(f, "history", "OSA on CPAP\nGERD", [], now).form;
  f = setNote(f, "notes", "Call Okafor before induction", ["Okafor"], now).form;
  assert.ok(sectionChips(f, "ponv").includes("Ondansetron"));
  assert.deepEqual(planFormLines(f), [
    "History by system: OSA on CPAP",
    "History by system: GERD",
    "Induction: Propofol",
    "PONV: Ondansetron",
    "Call Okafor before induction",
  ]);
  assert.ok(isPlanForm(f));
  assert.ok(!isPlanForm({ chips: { nope: [] }, notes: {}, updatedAt: "x" }));
});

test("a note with a patient name or number keeps neither", () => {
  const f = setNote(
    emptyPlanForm(now),
    "patient",
    "MRN 87654321, 80 kg",
    [],
    now,
  );
  assert.ok(f.removed.length > 0);
  assert.ok(!f.form.notes.patient?.includes("87654321"));
  assert.ok(f.form.notes.patient?.includes("80 kg"));
});

test("saving the form keeps its plan items in step and never drops a ticked item", () => {
  let c = newCase("case-1", draft, "name", "from a case name", now);
  let f = toggleChip(emptyPlanForm(now), "induction", "Propofol", now);
  f = toggleChip(f, "destination", "PACU", now);
  let r = applyPlanForm(c, f, now);
  assert.equal(r.added, 2);
  c = r.case;
  assert.deepEqual(
    c.checklist.map((i) => [i.text, i.phase]),
    [
      ["Induction: Propofol", "Your plan"],
      ["Destination: PACU", "Your plan"],
    ],
  );
  c = toggleCaseItem(c, 1, now); // tick "Destination: PACU"
  f = toggleChip(f, "destination", "PACU", now);
  f = toggleChip(f, "induction", "Etomidate", now);
  r = applyPlanForm(c, f, now);
  assert.deepEqual(
    r.case.checklist.map((i) => i.text),
    ["Destination: PACU", "Induction: Propofol, Etomidate"],
  );
  assert.equal(r.removed, 1);
  assert.equal(r.added, 1);
  assert.match(
    r.case.history.at(-1)!.added,
    /plan form saved \(\+1 −1 items\)/,
  );
  assert.ok(isGasCases([r.case]));
  // Saving the same form again adds no history entry.
  const again = applyPlanForm(r.case, f, now);
  assert.equal(again.case.history.length, r.case.history.length);
});

test(". and a word offers My checklists; choosing one strips the word", () => {
  const lists: MyChecklist[] = [
    { id: "l1", title: "RSI", phases: [], updatedAt: "x" },
    { id: "l2", title: "Peds mask induction", phases: [], updatedAt: "x" },
  ];
  assert.equal(dotQuery("Plan GA then .rsi"), "rsi");
  assert.equal(dotQuery("Dr. Okafor"), undefined);
  assert.equal(dotQuery("e.g. this"), undefined);
  assert.equal(dotQuery(".peds"), "peds");
  assert.deepEqual(
    dotMatches("rsi", lists).map((l) => l.id),
    ["l1"],
  );
  assert.deepEqual(
    dotMatches("maskind", lists).map((l) => l.id),
    ["l2"],
  );
  assert.equal(stripDot("Plan GA then .rsi"), "Plan GA then");
});

test("drug sets save per section, replace by name, and switch their chips on", () => {
  let { all, saved } = saveDrugSet(
    [],
    "My RSI",
    "induction",
    ["Propofol", "Succinylcholine"],
    [],
    "s1",
    now,
  );
  assert.ok(saved);
  ({ all } = saveDrugSet(
    all,
    "my rsi",
    "induction",
    ["Ketamine", "Rocuronium"],
    [],
    "s2",
    now,
  ));
  assert.equal(all.length, 1);
  assert.deepEqual(all[0].chips, ["Ketamine", "Rocuronium"]);
  assert.equal(
    saveDrugSet(all, "Empty", "pain", [], [], "s3", now).saved,
    false,
  );
  assert.ok(isDrugSets(all));
  let f = toggleChip(emptyPlanForm(now), "induction", "Ketamine", now);
  f = applyDrugSet(f, all[0], now);
  assert.deepEqual(f.chips.induction, ["Ketamine", "Rocuronium"]);
});

test("plan templates save the whole form and never overwrite a typed note", async () => {
  const { savePlanTemplate, applyPlanTemplate, isPlanTemplates } =
    await import("../content/planForm");
  let f = toggleChip(emptyPlanForm(now), "induction", "Propofol", now);
  f = setNote(f, "intro", "Lap chole, healthy adult", [], now).form;
  f = setNote(f, "notes", "Okafor likes a 6.5 tube", ["Okafor"], now).form;
  f = setNote(f, "patient", "80 kg", [], now).form;
  f = toggleChip(f, "history", "Cardiac", now);
  assert.equal(
    savePlanTemplate(
      [],
      "Only patient",
      setNote(emptyPlanForm(now), "patient", "80 kg", [], now).form,
      [],
      "tp",
      now,
    ).saved,
    false,
  );
  assert.equal(
    savePlanTemplate([], "Empty", emptyPlanForm(now), [], "t0", now).saved,
    false,
  );
  const { all } = savePlanTemplate([], "Lap chole", f, [], "t1", now);
  assert.equal(all.length, 1);
  assert.ok(isPlanTemplates(all));
  // One patient's facts never reach the next case.
  assert.equal(all[0].notes.patient, undefined);
  assert.equal(all[0].chips.history, undefined);
  let g = toggleChip(emptyPlanForm(now), "induction", "Etomidate", now);
  g = setNote(g, "intro", "Lap chole, OSA", [], now).form;
  g = applyPlanTemplate(g, all[0], now);
  assert.deepEqual(g.chips.induction, ["Etomidate", "Propofol"]);
  assert.equal(g.notes.intro, "Lap chole, OSA");
  assert.equal(g.notes.notes, "Okafor likes a 6.5 tube");
  const again = savePlanTemplate(all, "lap chole", g, [], "t2", now);
  assert.equal(again.all.length, 1);
  assert.equal(again.all[0].id, "t1");
});

test("phrases: saved by name, de-identified, offered by the dot word and inserted in place", async () => {
  const { savePhrase, phraseMatches, insertPhrase, isPhrases, phraseKey } =
    await import("../content/planForm");
  assert.equal(phraseKey(".Peds mask"), "peds-mask");
  assert.equal(phraseKey("9 lives"), "");
  let r = savePhrase(
    [],
    "rsi",
    "Suction on, cricoid per attending",
    [],
    "p1",
    now,
  );
  assert.ok(r.saved);
  r = savePhrase(r.all, "peds-mask", "Mask induction, then IV", [], "p2", now);
  r = savePhrase(
    r.all,
    ".RSI",
    "Suction on; video laryngoscope ready",
    [],
    "p3",
    now,
  );
  assert.equal(r.all.length, 2);
  assert.equal(r.all[0].text, "Suction on; video laryngoscope ready");
  const bad = savePhrase(r.all, "mrn", "MRN 12345678 note", [], "p4", now);
  assert.ok(bad.removed.length > 0);
  assert.ok(!JSON.stringify(bad.all).includes("12345678"));
  assert.ok(isPhrases(r.all));
  assert.deepEqual(
    phraseMatches("p", r.all).map((p) => p.key),
    ["peds-mask"],
  );
  assert.deepEqual(
    phraseMatches("mask", r.all).map((p) => p.key),
    ["peds-mask"],
  );
  assert.equal(
    insertPhrase("GA, then .rsi", r.all[0]),
    "GA, then Suction on; video laryngoscope ready",
  );
  assert.equal(insertPhrase(".rsi", r.all[0]), r.all[0].text);
});

test("E-33g: the saved plan form becomes builder text only when it says enough, in whole lines under the limit", () => {
  const now = new Date("2026-12-09T12:00:00Z");
  let f = emptyPlanForm(now);
  assert.equal(planFormBuildText(f), null);
  f = toggleChip(f, "induction", "Propofol", now);
  assert.equal(planFormBuildText(f), null, "one line is not worth a call");
  f = setNote(f, "maintenance", "Sevoflurane, BIS 40-60", [], now).form;
  const text = planFormBuildText(f)!;
  assert.deepEqual(text.split("\n"), planFormLines(f));
  // Whole lines only: a limit that fits the first line and part of the second keeps one line, so nothing is sent.
  const first = planFormLines(f)[0];
  assert.equal(planFormBuildText(f, first.length + 3), null);
  assert.ok(planFormBuildText(f, 6000)!.length <= 6000);
});
