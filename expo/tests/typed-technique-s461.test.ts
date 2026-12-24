/** S-461, S-468, S-469: a technique that failed, was refused, is past or only thought of is not this case's. Synthetic lines. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBoardLine } from "../content/acgme/board";
import { readCapture } from "../features/capture/readCapture";

const read = (text: string) => readCapture(text, []).parsed;
const G = "General", S = "Spinal", M = "MAC / sedation";

test("S-461: what failed, was refused, is past or was left for another is no technique of the case, typed or on a board", () => {
  for (const [text, want] of [
    ["failed spinal GETA", [G]], ["unable to get spinal GETA", [G]], ["GA last time now spinal", [S]], ["MAC instead of GA", [M]],
    ["MAC, low threshold GETA", [M]], ["decided against ACB", []], ["eval for FI block", []], ["asked for FI block", []],
    ["c/s 30F epidural not working GETA", [G]], ["spinal, block patchy", [S]], ["converted from MAC to GA", [G]], ["epidural attempted x2 failed, GETA", [G]],
    // Another thing failed: the technique stays.
    ["failed TOLAC c/s spinal", [S]], ["eval done by cards, GETA", [G]], ["attempted awake FOI, GETA", [G]],
  ] as const) {
    assert.deepEqual(read(text).fields.anesthesia ?? [], want, text);
    assert.deepEqual(parseBoardLine(text, [])?.anesthesia ?? [], want, `board: ${text}`);
  }
  assert.equal(read("downgraded from emergent, lap appy").fields.emergency, undefined);
  assert.equal(read("a-line attempt x3 failed").fields.vascularAccess, undefined);
  assert.equal(read("POD5 CABG").fields.category, undefined);
  assert.equal(read("CABG GETA").fields.category, "Cardiac with CPB");
});

test("S-468: a diagnosis, a treatment or a past induction is no anesthetic, stat labs no emergency", () => {
  for (const text of [
    "Epidural hematoma evac", "spinal headache, blood patch", "epidural blood patch", "epidural abscess washout", "spinal epidural abscess drainage",
    "spinal cord tumor resection", "epidural steroid injection", "tonsillectomy hx difficult mask induction", "T&A, had mask induction as a baby",
  ]) assert.equal(read(text).fields.anesthesia, undefined, text);
  for (const text of ["labs stat", "lap chole, EKG stat", "TKA, t&s stat"]) assert.equal(read(text).fields.emergency, undefined, text);
  for (const text of ["stat crani", "labs pending, stat crani GETA"]) assert.equal(read(text).fields.emergency, true, text);
});

test("S-468: the ASA class is read however it is joined, and aspirin is no class", () => {
  for (const [text, asa] of [
    ["lap chole asa: 2", 2], ["lap chole ASA PS 3", 3], ["lap chole ASA is 3", 3], ["asa=3 TKA", 3], ["AVR, ASA class: 4", 4],
    ["ASA is 81 mg daily, TKA", undefined], ["asa: hold, TKA", undefined], ["ASA is held", undefined],
  ] as const) assert.equal(read(text).fields.asa, asa, text);
});

test("S-469: a note with \"shoulder scope\" gets the shoulder arthroscopy setup", () => {
  for (const text of ["Shoulder scope with interscalene, GETA, 45M, asa 2, beach chair", "45M shoulder scope GA + interscalene block, asa 2, beach chair"]) {
    const { procedure } = read(text).plan;
    assert.deepEqual(procedure?.setupIds, ["setup-shoulder-arthroscopy"], text);
    assert.match(text, new RegExp(procedure!.text));
  }
  assert.equal(read("shoulder scope revision, 45M, GETA, asa 2, beach chair position").plan.procedure, undefined);
});
