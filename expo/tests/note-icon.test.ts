// S-008 (packet 008): the note is a header icon, and block pages open on their images.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { fileText, textOf, whereIs } from "./helpers/source";

const read = (...p: string[]) =>
  textOf(join(...p));

test("S-008: the note icon says whether it adds or edits, and opens the editor on the same page", () => {
  const note = read("features", "EntryNote.tsx");
  // C2.5 (T-C2.5), table procedure: was `accessibilityLabel={has ? … : …}` and the press on the icon; both are the item's,
  // which the native bar takes too, and the icon takes them from it.
  assert.match(note, /const has = notes\.some\(\(n\) => n\.entryId === entryId\);[\s\S]*?title: has \? "Edit note" : "Add a note",/);
  assert.match(note, /onPress: \(\) => openEntryNote\(entryId\),/);
  assert.match(note, /const note = useNoteItem\(entryId\);[\s\S]*?accessibilityLabel=\{note\.title\}[\s\S]*?onPress=\{note\.onPress\}/);
  assert.match(note, /minWidth: 44,\s*minHeight: 44/);
  assert.match(
    note,
    /if \(id !== entryId\) return;/,
    "only the card for this page opens",
  );
  assert.match(
    note,
    /export function useNoteItem\([\s\S]*?if \(locked \|\| !loaded \|\| error\) return null;\s*return \{/,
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
  const page = read(whereIs("{images && <BlockImages set={images} />}", "entry")[0]);
  assert.match(page, /<NoteIcon entryId=\{entry\.id\} \/>/);
  const img = page.indexOf("{images && <BlockImages set={images} />}");
  // D-78 made the View choice one element placed by viewAt; on a page with images it renders right after them.
  const view = page.indexOf('{viewAt === "top" && viewChoice}');
  assert.ok(img > 0 && view > img, "images render before the View choice");
  assert.match(page, /const viewAt = images\s*\?\s*"top"/, "a page with images puts the View choice after them");
  assert.equal(read("entry").split("<BlockImages").length - 1, 1, "images render once");
});

test("S-008: a block's area photo comes before the Side choice, which still precedes the probe and scan images", () => {
  const src = read("features", "BlockImages.tsx");
  const area = src.indexOf('<Strip title="Area of anesthesia"');
  const side = src.indexOf('label="Side"');
  const probe = src.indexOf('<Strip title="Patient and probe position"');
  assert.ok(area > 0 && side > area && probe > side);
});

test("S-008: a drug page opens on its dose; the View choice follows the dosing panel and its warning", () => {
  const src = read(whereIs('title="Dosing context"', "drug")[0]);
  const dose = src.indexOf('title="Dosing context"');
  // U2.3 (D-60): the standing caution is the amber notice with the caution icon, no longer the error variant; U2.3c
  // final fix: a notice is amber only when its caller passes caution. The order check is unchanged.
  const warn = src.indexOf('<Notice caution icon={<SymbolGlyph icon="caution" tone="amber" />}>');
  const view = src.indexOf('label="View"');
  assert.ok(dose > 0 && warn > dose && view > warn);
});

test("S-008: Quick view opens on the first section; later sections start closed with their first line; In-depth opens all", () => {
  const page = read("entry").replace(/\s+/g, " ");
  assert.match(page, /collapsible=\{mode !== "learn" && i > 0\} glance=\{bodyLines\(s\.body\)\[0\]\}/);
  const panel = read("components", "ui", "clinical.tsx");
  assert.match(panel, /const open = !collapsible \|\| opened;/, "a panel that stops being collapsible shows its body");
  assert.match(panel, /aria-expanded=\{open\}/);
  assert.match(panel, /numberOfLines=\{1\}/, "the glance is cut to one line, not reworded");
});

test("S-008 review: opening the note editor puts focus in its field", () => {
  assert.match(read("features", "EntryNote.tsx").replace(/\s+/g, " "), /multiline \/\/ [^\n]*?autoFocus \/>/);
});

test("S-008 (D-78): on setup and topic pages the View choice follows the first content, not the title", () => {
  const page = fileText(whereIs("{images && <BlockImages", "entry")[0]);
  // One View choice, placed by viewAt: after the images, the cheat sheet, the setup's tools, the checklist, or the
  // first section; "top" only when nothing comes before it.
  assert.equal(read("entry").split('label="View"').length - 1, 1);
  const order = ["{images && <BlockImages", 'viewAt === "top"', 'title="At a glance"', 'viewAt === "sheet"',
    'title="Calculators and tools for this case"', 'viewAt === "tools"', "<CaseChecklistView",
    'viewAt === "checklist"', 'i === 0 && viewAt === "firstSection"'];
  const at = order.map((s) => page.indexOf(s));
  assert.ok(at.every((n) => n > 0), `all present: ${JSON.stringify(at)}`);
  assert.deepEqual([...at].sort((a, b) => a - b), at, "View choice placed after each kind of first content");
});
