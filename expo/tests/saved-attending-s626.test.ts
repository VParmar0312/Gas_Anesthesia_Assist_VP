import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBoardLine } from "../content/acgme/board";
import { parsePlanText } from "../content/acgme/parsePlan";
import { attendingCandidates } from "../features/capture/readCapture";

const STAFF = ["Lee", "Kim", "Ng", "Hill", "Marsh", "Quill", "Stone", "Long", "Ada Okafor"];
const both = (text: string) => [parseBoardLine(text, STAFF)?.attending, parsePlanText(text, STAFF).plan.attending];

test("S-626: a saved surname inside another word is nobody's case, and the procedure keeps its letters", () => {
  for (const [line, label] of [
    ["OR 3 0730 gastric sleeve GETA 45F", "gastric sleeve GETA"],
    ["ORIF tibia plating 30M GETA", "ORIF tibia plating GETA"],
    ["achilles repair 45M", "achilles repair"],
  ]) {
    assert.deepEqual(both(line), [undefined, undefined], line);
    assert.equal(parseBoardLine(line, STAFF)?.label, label);
  }
});

test("S-626: a longer name is another person, who can be kept as the attending", () => {
  for (const [line, name] of [
    ["lap chole GETA, attending Dr. Quillon Marrow", "Quillon Marrow"],
    ["lap chole Dr. Marshall", "Marshall"],
    ["lap chole Dr. Lee-Park", "Lee-Park"],
  ]) {
    assert.deepEqual(both(line), [name, undefined], line);
    assert.deepEqual(attendingCandidates(line, STAFF), [name]);
  }
});

test("S-626: a saved name that is also a word needs a title, 'with', or a capital at the end of its cell", () => {
  for (const line of ["kidney stone removal 45M", "Percutaneous Stone Extraction 45M", "LONG ARM CAST 30M", "Long bone nailing 30M", "Stone, ureter 45M"])
    assert.deepEqual(both(line), [undefined, undefined], line);
  for (const [line, name] of [["ureteroscopy, Stone", "Stone"], ["lap chole Dr. long", "Long"], ["lap chole 45M w/ Long", "Long"], ["Stone | CABG | GETA", "Stone"]])
    assert.deepEqual(both(line), [name, name], line);
});

test("S-626: a saved name standing by itself is still found, in any case and beside any mark", () => {
  for (const [line, name] of [
    ["lap chole (Marsh)", "Marsh"],
    ["CABG w/ marsh", "Marsh"],
    ["Dr. Marsh's lap chole 45F", "Marsh"],
    ["Lee / CABG / GETA", "Lee"],
    ["lap chole ada okafor", "Ada Okafor"],
  ])
    assert.deepEqual(both(line), [name, name], line);
});
