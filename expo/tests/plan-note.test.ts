import { test } from "node:test";
import assert from "node:assert/strict";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { parseBoard, planFromLines } from "../content/acgme/board";
import { emptyPlanForm } from "../content/planForm";
import { planNote } from "../content/planNote";
import type { ProcedureCase } from "../content/acgme/caseModel";

const now = new Date("2026-12-11T12:00:00Z");
const fromLine = (line: string): GasCase => {
  const [p] = planFromLines(parseBoard(line, []), "2026-12-12", {
    yearInProgram: 1,
    site: "Main OR",
  });
  return newCase("case-1", p.draft, "board", "x", now);
};

test("E-28 golden 1: a GA case with plan-form entries reads every section the resident filled, in order", () => {
  const c = fromLine("0730 Lap chole 45 yo F GA");
  const d = c.draft as ProcedureCase;
  const draft: ProcedureCase = {
    ...d,
    asa: 2,
    airwayTechniques: ["Oral ETT", "Video laryngoscope"],
    vascularAccess: ["Peripheral IV"],
    monitoring: ["Standard ASA monitors"],
  };
  const form = emptyPlanForm(now);
  form.chips = {
    induction: ["Propofol", "Rocuronium"],
    ponv: ["Dexamethasone", "Ondansetron"],
    destination: ["PACU"],
  };
  form.notes = {
    pain: "TAP blocks at the end\nAcetaminophen",
    maintenance: "Sevoflurane",
  };
  const note = planNote({ ...c, draft, planForm: form });
  assert.equal(
    note,
    [
      `Summary: ${d.procedure}; ${d.ageBand}; ASA 2`,
      "Plan: General; induction: Propofol, Rocuronium; maintenance: Sevoflurane",
      "Airway: Oral ETT, Video laryngoscope",
      "Lines and monitoring: Peripheral IV; Standard ASA monitors",
      "Analgesia: TAP blocks at the end; Acetaminophen",
      "PONV: Dexamethasone, Ondansetron",
      "Disposition: PACU",
    ].join("\n"),
  );
});

test("E-28 golden 2: an emergency spinal with an anticipated difficult airway; empty sections are left out", () => {
  const c = fromLine("0200 Cesarean 30 yo F spinal");
  const d = c.draft as ProcedureCase;
  const draft: ProcedureCase = {
    ...d,
    asa: 3,
    emergency: true,
    difficultAirway: "Anticipated",
  };
  const note = planNote({ ...c, draft });
  assert.equal(
    note.split("\n")[0],
    `Summary: ${d.procedure}; ${d.ageBand}; ASA 3E`,
  );
  assert.match(note, /^Airway: difficult airway anticipated$/m);
  assert.doesNotMatch(note, /Analgesia|PONV|Disposition|Lines/);
});

test("E-28 golden 3: a pain-service case has a summary and no procedure lines", () => {
  const c = fromLine("0730 Lap chole 45 yo F GA");
  const pain = {
    ...c,
    draft: {
      ...c.draft,
      kind: "pain" as const,
      pain: "New patient evaluation" as const,
    },
  };
  const note = planNote(pain as GasCase);
  assert.equal(note.split("\n").length, 1);
  assert.equal(note, `Summary: ${c.draft.procedure}; ${c.draft.ageBand}`);
  assert.doesNotMatch(note, /ASA/);
});

test("E-28: a pasted plan (no plan form) closes the note with its own lines, as written; suggestions are not included", () => {
  const c = fromLine("0730 Lap chole 45 yo F GA");
  const items = [
    {
      text: "Plan GETA, art line",
      done: false,
      from: "plan" as const,
      phase: "Your plan",
    },
    {
      text: "TAP blocks, PACU",
      done: false,
      from: "plan" as const,
      phase: "Your plan",
    },
    {
      text: "Check glucose",
      done: false,
      from: "plan" as const,
      phase: "p",
      suggested: true,
    },
  ];
  const note = planNote({ ...c, checklist: items });
  assert.equal(
    note.split("\n").pop(),
    "As written: Plan GETA, art line; TAP blocks, PACU",
  );
  const withForm = planNote({
    ...c,
    checklist: items,
    planForm: emptyPlanForm(now),
  });
  assert.doesNotMatch(withForm, /As written/);
});

test("S-339: an ASA class or age band nobody gave is left out of the copied note", () => {
  const c = fromLine("0730 Lap chole GA");
  const asks = [
    { field: "asa" as const, reason: "missing" as const, options: [] },
    { field: "ageBand" as const, reason: "missing" as const, options: [] },
  ];
  const summary = (x: GasCase) => planNote(x).split("\n")[0];
  assert.doesNotMatch(summary({ ...c, asks } as unknown as GasCase), /ASA|years|months/);
  assert.match(summary({ ...c, asks: [] }), /years; ASA 2$/);
});
