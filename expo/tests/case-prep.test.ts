/**
 * E-30 (D-22): the "Before the case" summary. Each line is read from what is on the case now (synthetic cases only):
 * nothing is added, and a line is "done" only when its part really is.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addAttendingPrefs,
  addRoomChecklist,
  answerAsk,
  newCase,
  owed,
  type CaseAsk,
  type GasCase,
} from "../content/caseWorkspace";
import { parseBoard, planFromLines } from "../content/acgme/board";
import { caseRoomChecklist } from "../content/caseRoom";
import { caseCalculatorLinks, casePrep } from "../content/casePrep";
import type { AttendingPrefs } from "../content/attendingPrefs";

const now = new Date("2026-12-11T12:00:00Z");
const plan =
  "67 yo F for lap chole, 98 kg, 160 cm. PMH: HTN, CAD s/p PCI, insulin-dependent DM, Cr 1.4. Snores. Nonsmoker. Hx PONV.";
const withPlan = (text = plan, attending = ""): GasCase => {
  const [p] = planFromLines(parseBoard("0730 Lap chole GA", []), "2026-12-12", {
    yearInProgram: 1,
    site: "Main OR",
  });
  const c = newCase(
    "case-1",
    { ...p.draft, attending },
    "board",
    "Lap chole",
    now,
  );
  c.planText = text;
  return c;
};
const prefs: AttendingPrefs[] = [
  {
    name: "Dr. Okafor",
    items: ["Glidescope in room", "No N2O"],
    updatedAt: now.toISOString(),
  },
];
const line = (c: GasCase, id: string, p: AttendingPrefs[] = []) =>
  casePrep(c, p).find((l) => l.id === id);

test("E-30: an empty case lists the checklist, room and ACGME lines as to do, and nothing it cannot know", () => {
  const c = withPlan("");
  const lines = casePrep(c, []);
  assert.deepEqual(
    lines.map((l) => [l.id, l.done]),
    [
      ["checklist", false],
      ["room", false],
      ["acgme", owed(c).length === 0],
    ],
  );
  assert.match(lines[0].text, /nothing yet/);
});

test("E-30: the checklist line counts what is done and names the next open item", () => {
  let c = withPlan();
  c = addRoomChecklist(c, caseRoomChecklist(c), now).case;
  const n = c.checklist.length;
  c.checklist[0] = { ...c.checklist[0], done: true };
  assert.equal(
    line(c, "checklist")!.text,
    `Checklist: 1 of ${n} done. Next: ${c.checklist[1].text}`,
  );
  assert.equal(line(c, "room")!.done, true);
  assert.match(line(c, "room")!.text, new RegExp(`1 of ${n} done`));
  c.checklist = c.checklist.map((i) => ({ ...i, done: true }));
  assert.deepEqual(line(c, "checklist"), {
    id: "checklist",
    done: true,
    text: `Checklist: all ${n} done.`,
  });
});

test("E-30: the attending line appears only for an attending with saved preferences, done once they are added", () => {
  assert.equal(
    line(withPlan(plan, "Dr. Smith"), "attending", prefs),
    undefined,
  );
  let c = withPlan(plan, "dr. okafor");
  assert.deepEqual(line(c, "attending", prefs), {
    id: "attending",
    done: false,
    text: "Dr. Okafor's preferences: 2 saved items, not added yet.",
  });
  c = addAttendingPrefs(c, prefs[0], now).case;
  assert.equal(line(c, "attending", prefs)!.done, true);
});

test("E-30: risk scores list the answers still to ask; calculators match the Calculators section", () => {
  const c = withPlan();
  const scores = line(c, "scores")!;
  assert.equal(scores.done, false);
  assert.equal(
    scores.text,
    "Risk scores: STOP-Bang (3 answers to ask), Apfel PONV risk (1 answer to ask), Revised Cardiac Risk Index (3 answers to ask).",
  );
  const calc = line(c, "calculators")!;
  const { links } = caseCalculatorLinks(c);
  assert.ok(links.length > 0);
  assert.equal(
    calc.text,
    `Calculators: ${links.length} open with the case's values, listed under Calculators for this case.`,
  );
  // No weight, height or labs: no calculator line rather than a claim.
  assert.equal(
    line(withPlan("Lap chole. Plan GETA."), "calculators"),
    undefined,
  );
});

test("E-30: open questions from the plan are counted and leave the list when answered", () => {
  const c = withPlan();
  const ask: CaseAsk = {
    field: "asa",
    question: "ASA class?",
    options: ["1", "2", "3"],
  };
  c.asks = [ask];
  assert.equal(
    line(c, "questions")!.text,
    "Questions from the plan: 1 to answer.",
  );
  const answered = answerAsk(c, "asa", "3", now);
  assert.equal(line(answered, "questions"), undefined);
});
