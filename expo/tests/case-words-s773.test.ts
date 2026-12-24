/** S-773: a case's own items, edited items, added lines and notes go through the plan's fuller identifier check. */
import assert from "node:assert/strict";
import test from "node:test";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { applyCaseEdit } from "../content/caseListEdits";
import { addDoseToNotes, addLineToNotes, setCaseNotes } from "../content/caseNow";
import { addPersonalItem, editCaseItem, newCase } from "../content/caseWorkspace";
import { drugReferences } from "../content/drugs";
import { toolDefinitions } from "../content/tools";
import { liveResults, toolNoteLine } from "../content/toolLive";
import { answeredStarters } from "./fixtures/starters";

const now = new Date("2026-12-24T12:00:00Z");
const draft = draftFromTemplate(answeredStarters.find((t) => t.id === "gi-mac")!, { today: "2026-12-24", yearInProgram: 2, site: "Synthetic General", attending: "Dr Test" });
const start = () => addPersonalItem(newCase("s773", draft, "manual", "synthetic", now), "Warm the room", [], now).case;
const GO = ["John Zebra", "62M Zebra", "OR 7", "ICU-4", "Zebra 62M lap chole"];
const STAY = ["Propofol, Rocuronium", "Precedex, Toradol", "Miller 2", "Grade 2a view with MAC 3, bougie used", "Ask Dr. Okafor about TEE next time",
  "Neo gtt at 40", "Head of bed 30 degrees", "PRBC 2 units in room", "Second IV", "Watch K", "PACU 2 h"];
const last = <T,>(xs: T[]) => xs[xs.length - 1];

test("S-773: a name or a room typed as an item, an edited item, an added line or a note is not kept, and it is said", () => {
  for (const words of GO) {
    const c = start(), typed = `Suction ready\n${words}`;
    const got = [
      addPersonalItem(c, `Suction, ${words}`, [], now),
      editCaseItem(c, 0, `Suction, ${words}`, [], now),
      applyCaseEdit(c, [], { kind: "add", after: 0, text: `Suction, ${words}` }, [], now),
      setCaseNotes(c, typed, [], now),
    ];
    for (const r of got) {
      assert.doesNotMatch(JSON.stringify(r.case), /Zebra|OR 7|ICU-4/, words);
      assert.match(JSON.stringify(r.case), /Suction/, words);
      assert.ok(r.removed.length, words);
    }
  }
});

test("S-773: ordinary words of a case stay as typed in all four", () => {
  for (const words of STAY) {
    const c = start(), staff = ["Okafor"];
    assert.equal(last(addPersonalItem(c, words, staff, now).case.checklist).text, words);
    assert.equal(editCaseItem(c, 0, words, staff, now).case.checklist[0].text, words);
    assert.equal(last(applyCaseEdit(c, [], { kind: "add", after: 0, text: words }, staff, now).case.checklist).text, words);
    assert.equal(setCaseNotes(c, words, staff, now).case.notes, words);
  }
  assert.equal(setCaseNotes(start(), STAY.join("\n"), ["Okafor"], now).case.notes, STAY.join("\n"));
});

test("S-773: every drug page's dose line, and a tool's own line, stay through a later save of the notes", () => {
  for (const d of drugReferences) {
    const c = addDoseToNotes(start(), d as never, now).case;
    if (c.notes) assert.equal(setCaseNotes(c, c.notes, [], now).case.notes, c.notes);
  }
  const t = toolDefinitions.find((x) => x.id === "crcl")!, v = { sex: "female", age: "71", weight: "58", cr: "1.3" };
  const line = toolNoteLine(t, v, liveResults(t, v)!);
  const r = setCaseNotes(start(), `Pt seen\n${line}\n\nOR 7, John Zebra`, [], now);
  assert.ok(r.case.notes!.startsWith(`Pt seen\n${line}\n`), r.case.notes ?? "");
  assert.doesNotMatch(r.case.notes!, /Zebra|OR 7/);
});

test("S-773: a room that an older Gas left in the notes does not stop a dose from going in", () => {
  const old = { ...start(), notes: "To OR 7 at noon" };
  assert.deepEqual(addLineToNotes(old, "Second IV", now).case.notes, "To OR 7 at noon\nSecond IV");
});
