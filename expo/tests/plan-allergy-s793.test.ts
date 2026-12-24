/** S-793: an allergy or a home medicine fills no chip of the plan form; the plan around it still does. */
import assert from "node:assert/strict";
import test from "node:test";
import { fillFromPlanText } from "../content/planFormFill";

const chips = (words: string) => Object.values(fillFromPlanText(words).chips).flat().sort();

test("S-793: an allergy, an intolerance and a home medicine fill nothing", () => {
  for (const words of ["Allergic to propofol.", "Allergies: propofol, sux", "Allergy: neostigmine", "Anaphylaxis to roc", "sux allergy", "intolerance to midazolam",
    "Home meds: midazolam 1 mg po", "Home meds: glycopyrrolate, neostigmine", "Home medications: ketamine lozenge\n", "takes midazolam at night"])
    assert.deepEqual([words, chips(words)], [words, []]);
});

test("S-793: the plan beside it is read as before", () => {
  for (const [words, want] of [
    ["NKDA. Propofol 150 mg, roc 50 mg", ["Propofol", "Rocuronium"]],
    ["PCN allergy, propofol and roc", ["Propofol", "Rocuronium"]],
    ["Allergies: PCN. Induce with propofol", ["Propofol"]],
    ["Allergies: latex, induce with propofol", ["Propofol"]],
    ["Allergic to latex, propofol induction", ["Propofol"]],
    ["allergies none, propofol roc sevo", ["Propofol", "Rocuronium", "Sevoflurane"]],
    ["sux allergy, use roc", ["Rocuronium"]],
    ["Anaphylaxis to roc so use cisatracurium", ["Cisatracurium"]],
    ["Home meds: gabapentin\nInduction: propofol", ["Propofol"]],
  ] as const)
    assert.deepEqual([words, chips(words)], [words, [...want]]);
});
