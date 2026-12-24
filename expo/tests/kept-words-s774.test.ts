/** S-774: attending preferences, notes on pages and My checklists go through the plan's fuller identifier check. */
import assert from "node:assert/strict";
import test from "node:test";
import { savePref } from "../content/attendingPrefs";
import { curatedChecklists } from "../content/caseChecklists";
import { cleanNote } from "../content/entryNotes";
import { newChecklist } from "../content/myChecklists";
import { cleanText } from "../content/planCheck";

const now = new Date("2026-12-24T12:00:00Z");
const GO = ["John Zebra", "62M Zebra", "OR 7", "ICU-4"];
const STAY = ["Likes sugammadex 2 mg/kg", "Dr. Okafor wants the arterial line before induction", "Phenylephrine 100 mcg/mL, 10 mL syringe", "MAC 3, not Miller 2",
  "Room at 70 F for babies", "Precedex, Toradol", "Tape the tube on the left", "Call when closing", "No Versed over 65", "Prefers remi to fentanyl", "Uses LMA, not ETT, for TURP"];

test("S-774: a name or a room typed as a preference or a note on a page is not kept, and it is said", () => {
  for (const words of GO) {
    const pref = savePref([], "Okafor", `Suction, ${words}`, [], now);
    assert.doesNotMatch(JSON.stringify(pref.all), /Zebra|OR 7|ICU-4/, words);
    assert.match(JSON.stringify(pref.all), /Suction/, words);
    assert.ok(pref.removed.length, words);
    const note = cleanNote(`Suction, ${words}`);
    assert.doesNotMatch(note.text, /Zebra|OR 7|ICU-4/, words);
    assert.ok(note.findings.length, words);
  }
});

test("S-774: ordinary preferences and notes stay as typed", () => {
  for (const words of STAY) {
    assert.deepEqual(savePref([], "Okafor", words, [], now).all[0].items, [words]);
    assert.equal(cleanNote(words, ["Okafor"]).text, words);
  }
});

test("S-774: every line of Gas's own checklists passes the check unchanged, so a copy of a list keeps its words", () => {
  const cut = Object.values(curatedChecklists).flatMap((c) => c.phases.flatMap((p) => p.items.map((i) => i.text))).filter((t) => cleanText(t.slice(0, 300), []).text !== t.slice(0, 300).trim());
  assert.deepEqual(cut, []);
});

test("S-774: a pasted checklist keeps no room and no name, and no empty line in their place", () => {
  const r = newChecklist("John Zebra", "OR 7:\n- Suction\n- OR 7\n- 62M Zebra\nBefore:\n- Warm the room", "s774", now);
  assert.doesNotMatch(JSON.stringify(r.list), /Zebra|OR 7/);
  assert.deepEqual(r.list.phases.map((p) => [p.phase, ...p.items.map((i) => i.text)]), [["Checklist", "Suction", "62M [NAME]"], ["Before", "Warm the room"]]);
  assert.equal(r.removed.length, 4);
});

test("S-774: how or when a baby was born is no date of birth, a date or a year after it is", () => {
  for (const words of ["Born before 37 weeks?", "born at 32w, now term", "Born by C-section", "born preterm", "Ask the patient often about headache"]) assert.equal(cleanText(words, []).text, words);
  for (const words of ["born 3/4/1960", "born Mar 4 1960", "Born 1960", "born on 4 May", "patient John Zebra often"]) assert.doesNotMatch(cleanText(words, []).text, /19|4|Zebra/, words);
});
