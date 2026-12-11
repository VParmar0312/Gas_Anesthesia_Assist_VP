/** B-31: the resident's own notes on Library entries. Synthetic text only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanNote, isEntryNotes, MAX_NOTE, noteText, setNote, type EntryNote } from "../content/entryNotes";
import { mergeById, readBackup, workspaceJson } from "../content/workspaceBackup";
import { searchEntries } from "../services/search";
import { catalog } from "../content/catalog";

const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const now = new Date("2027-08-14T12:00:00Z");

test("B-31: a note is saved, replaced and removed by its entry id, one note per entry", () => {
  let notes: EntryNote[] = [];
  notes = setNote(notes, "drug-1", "  Our pharmacy stocks 200 mg in 20 mL  ", now);
  assert.deepEqual(notes, [{ entryId: "drug-1", text: "Our pharmacy stocks 200 mg in 20 mL", updatedAt: now.toISOString() }]);
  notes = setNote(notes, "drug-1", "Ask about the 50 mL vial", now);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].text, "Ask about the 50 mL vial");
  notes = setNote(notes, "setup-lap-chole", "Attending wants an OG tube", now);
  assert.equal(notes.length, 2);
  notes = setNote(notes, "drug-1", "   ", now);
  assert.deepEqual(notes.map((n) => n.entryId), ["setup-lap-chole"]);
  assert.ok(isEntryNotes(notes));
});

test("B-31: the de-identifier runs on every saved note (D-07), and the note is cut to its limit", () => {
  const r = cleanNote("Saw this in MRN 12345678 on 03/14/2027, call 555-867-5309");
  assert.ok(r.findings.length >= 3, `found ${r.findings.length}`);
  assert.doesNotMatch(r.text, /12345678|03\/14\/2027|867-5309/);
  const kept = setNote([], "drug-1", "Patient MRN 12345678", now);
  assert.doesNotMatch(kept[0].text, /12345678/);
  assert.equal(cleanNote("x".repeat(MAX_NOTE + 50)).text.length, MAX_NOTE);
});

test("B-31: an attending the resident already logged keeps their name in a note; anyone else is replaced", () => {
  const text = "Dr Quill wants an OG tube";
  assert.match(cleanNote(text).text, /\[NAME\]/);
  assert.equal(cleanNote(text, ["Dr Quill"]).text, text);
  assert.equal(setNote([], "setup-lap-chole", text, now, ["Dr Quill"])[0].text, text);
});

test("B-31: the store refuses damaged notes: no id, too long, or two notes for one entry", () => {
  const ok = { entryId: "drug-1", text: "a", updatedAt: now.toISOString() };
  assert.ok(isEntryNotes([ok]));
  assert.ok(!isEntryNotes([{ ...ok, entryId: "" }]));
  assert.ok(!isEntryNotes([{ ...ok, text: "x".repeat(MAX_NOTE + 1) }]));
  assert.ok(!isEntryNotes([ok, { ...ok, text: "b" }]));
  assert.ok(!isEntryNotes({}));
});

test("B-31: notes travel in the plans-and-checklists backup and restore without overwriting a note on the phone", () => {
  const notes = setNote([], "drug-1", "Keep 2 syringes drawn up", now);
  const back = readBackup(workspaceJson([], [], [], now, [], [], [], notes));
  assert.equal(back.kind, "workspace");
  if (back.kind !== "workspace") return;
  assert.deepEqual(back.entryNotes, notes);
  const mine = setNote([], "drug-1", "My own newer note", now);
  const m = mergeById(mine, back.entryNotes, (n) => n.entryId);
  assert.equal(m.added, 0);
  assert.equal(m.merged[0].text, "My own newer note");
  // A backup written before notes existed still restores.
  const old = JSON.parse(workspaceJson([], [], [], now));
  delete old.entryNotes;
  const r = readBackup(JSON.stringify(old));
  assert.deepEqual(r.kind === "workspace" ? r.entryNotes : null, []);
  // A damaged note refuses the whole file.
  const bad = JSON.parse(workspaceJson([], [], [], now));
  bad.entryNotes = [{ entryId: "", text: "x", updatedAt: "" }];
  assert.throws(() => readBackup(JSON.stringify(bad)), /notes in this backup are damaged/);
});

test("B-31: Library search finds an entry by the words of the resident's own note", () => {
  const target = catalog.find((e) => e.kind === "drug")!;
  const word = "zebrafinch";
  assert.equal(searchEntries(catalog, word).length, 0, "the word is not in the catalog");
  const hits = searchEntries(catalog, word, "all", noteText(setNote([], target.id, `Pharmacy code ${word}`, now)));
  assert.deepEqual(hits.map((e) => e.id), [target.id]);
});

test("B-31: the note card is on every Library page, and its store is in the backup and the store list", () => {
  assert.match(read("app/library/[id].tsx"), /<EntryNoteCard key=\{`note-\$\{entry\.id\}`\} entryId=\{entry\.id\} \/>/);
  const about = read("app/(tabs)/today/about.tsx");
  assert.match(about, /entryNoteStore\.snapshot\(\)\.data/);
  assert.match(about, /mergeById\(v, b\.entryNotes, \(x\) => x\.entryId\)/);
  assert.match(read("services/data.ts"), /\{ name: "notes on references", store: entryNoteStore \}/);
  assert.match(read("features/EntryNote.tsx"), /setNote\(v, entryId, draft, new Date\(\), staff\)/);
});
