import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBoardLine } from "../content/acgme/board";
import { parsePlanText } from "../content/acgme/parsePlan";
import { attendingCandidates, readCapture } from "../features/capture/readCapture";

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

test("S-626: a patient with a saved attending's surname, or with it inside a longer one, leaves the label whole", () => {
  for (const [line, saved, label] of [
    ["Emma Stone 45F lap chole GETA", "Stone", "lap chole GETA"],
    ["STONE, EMMA 45F LAP CHOLE GETA", "Stone", "LAP CHOLE GETA"],
    ["Stone 45F lap chole", "Stone", "lap chole"],
    ["lap chole pt Long GETA", "Long", "lap chole GETA"],
    ["LONG, SARAH | LAP CHOLE | GETA", "Long", "LAP CHOLE GETA"],
    ["emma stone 45f lap chole", "Stone", "lap chole"],
    ["Nora Handley 45F lap chole GETA", "An", "lap chole GETA"],
    ["Marchetti 45F lap chole", "Ma", "lap chole"],
    ["LEE, BRUCE 45F LAP CHOLE GETA", "Lee", "LAP CHOLE GETA"],
  ]) {
    const row = parseBoardLine(line, [saved]);
    assert.deepEqual([row?.attending, row?.label], [undefined, label], line);
    assert.deepEqual(readCapture(line, [saved]).rows.map((r) => r.label), [label], line);
  }
});

test("S-626: a saved name that is also a word is found in its own cell, in capitals, by tabs and by double spaces", () => {
  for (const [line, name, label] of [
    ["0730 | TKA | BURNS | spinal", "Burns", "TKA spinal"],
    ["OR 3 | 0730 | LONG | LAP CHOLE | GETA", "Long", "LAP CHOLE GETA"],
    ["OR 3\t0730\tlap chole\tLong\tGETA", "Long", "lap chole GETA"],
    ["OR 3  0730  LAP CHOLE  STONE  GETA", "Stone", "LAP CHOLE GETA"],
  ]) {
    const row = parseBoardLine(line, [name]);
    assert.deepEqual([row?.attending, row?.label, parsePlanText(line, [name]).plan.attending], [name, label, name], line);
  }
  for (const line of ["PCNL | KIDNEY STONE | GETA", "TKA | LONG STEM | GETA", "OR 4 | NG | GETA"])
    assert.equal(parseBoardLine(line, ["Stone", "Long", "Ng"])?.attending, undefined, line);
});

test("S-626: a patient's own name, an eponym, a colour or a word after \"with\" is no attending", () => {
  for (const [line, saved, label] of [
    ["lap chole pt Lee GETA", "Lee", "lap chole GETA"],
    ["Mrs. Lee lap chole 45F", "Lee", "lap chole"],
    ["Ross procedure 12M", "Ross", "Ross procedure"],
    ["ICG green angiography", "Green", "ICG green angiography"],
    ["ureteroscopy with stone extraction 45M", "Stone", "ureteroscopy with stone extraction"],
    ["ex lap with NG tube 50F", "Ng", "ex lap with NG tube"],
    ["PCNL | L Kidney Stone | GETA", "Stone", "PCNL L Kidney Stone GETA"],
    ["ORIF Radial Head", "Head", "ORIF Radial Head"],
  ]) {
    const row = parseBoardLine(line, [saved]);
    assert.deepEqual([row?.attending, row?.label, parsePlanText(line, [saved]).plan.attending], [undefined, label, undefined], line);
  }
});

test("S-626: of two saved names the one after \"attending\" or a title is the attending, in both readers", () => {
  for (const line of ["TKA, resident Kim, attending Marsh", "TKA Dr. Marsh, CRNA Kim"]) assert.deepEqual(both(line), ["Marsh", "Marsh"], line);
});
