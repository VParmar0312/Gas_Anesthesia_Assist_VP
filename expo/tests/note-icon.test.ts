// S-008 (packet 008): the note is a header icon, and block pages open on their images.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (...p: string[]) =>
  readFileSync(join(__dirname, "..", ...p), "utf8");

test("S-008: the note icon says whether it adds or edits, and opens the editor on the same page", () => {
  const note = read("features", "EntryNote.tsx");
  assert.match(
    note,
    /accessibilityLabel=\{has \? "Edit note" : "Add a note"\}/,
  );
  assert.match(note, /onPress=\{\(\) => openEntryNote\(entryId\)\}/);
  assert.match(note, /minWidth: 44,\s*minHeight: 44/);
  assert.match(
    note,
    /if \(id !== entryId\) return;/,
    "only the card for this page opens",
  );
  assert.match(
    note,
    /if \(locked \|\| !loaded \|\| error\) return null;\s*const has/,
    "hidden while locked (B-14)",
  );
});

test("S-008: with no note, the page shows no full-width Add a note button", () => {
  const note = read("features", "EntryNote.tsx");
  assert.doesNotMatch(note, /<Button\s+title="Add a note"/);
  assert.match(
    note,
    /<Button title="Edit note" subtle/,
    "a saved note still shows on the page with its Edit button",
  );
});

test("S-008: library pages carry the note icon in the header, and block images come before the View choice", () => {
  const page = read("app", "library", "[id].tsx");
  assert.match(page, /<NoteIcon entryId=\{entry\.id\} \/>/);
  const img = page.indexOf("{images && <BlockImages set={images} />}");
  const view = page.indexOf('label="View"');
  assert.ok(img > 0 && view > img, "images render before the View choice");
  assert.equal(page.split("<BlockImages").length - 1, 1, "images render once");
});

test("S-008: a block's area photo comes before the Side choice, which still precedes the probe and scan images", () => {
  const src = read("features", "BlockImages.tsx");
  const area = src.indexOf('<Strip title="Area of anesthesia"');
  const side = src.indexOf('label="Side"');
  const probe = src.indexOf('<Strip title="Patient and probe position"');
  assert.ok(area > 0 && side > area && probe > side);
});

test("S-008: a drug page opens on its dose; the View choice follows the dosing panel and its warning", () => {
  const src = read("features", "DrugDetail.tsx");
  const dose = src.indexOf('title="Dosing context"');
  const warn = src.indexOf("<Notice error>{drug.warning}</Notice>");
  const view = src.indexOf('label="View"');
  assert.ok(dose > 0 && warn > dose && view > warn);
});

test("S-008: Quick view opens on the first section; later sections start closed with their first line; In-depth opens all", () => {
  const page = read("app", "library", "[id].tsx").replace(/\s+/g, " ");
  assert.match(page, /collapsible=\{mode !== "learn" && i > 0\} glance=\{bodyLines\(s\.body\)\[0\]\}/);
  const panel = read("components", "ui", "clinical.tsx");
  assert.match(panel, /const open = !collapsible \|\| opened;/, "a panel that stops being collapsible shows its body");
  assert.match(panel, /aria-expanded=\{open\}/);
  assert.match(panel, /numberOfLines=\{1\}/, "the glance is cut to one line, not reworded");
});

test("S-008 review: opening the note editor puts focus in its field", () => {
  assert.match(read("features", "EntryNote.tsx").replace(/\s+/g, " "), /multiline \/\/ [^\n]*?autoFocus \/>/);
});
