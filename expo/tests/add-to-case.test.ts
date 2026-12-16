// S-054: "Add to case" from a Library, drug or tool page. Synthetic case only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  addLibraryRef,
  librarySource,
  newCase,
  onCase,
  undoEvent,
  undoable,
  type GasCase,
} from "../content/caseWorkspace";
import { draftFromTemplate, starterTemplates } from "../content/acgme/quickLog";
import { hasCheckbox } from "../content/caseSections";
import { catalog } from "../content/catalog";

const read = (...p: string[]) => readFileSync(join(__dirname, "..", ...p), "utf8");
const now = new Date("2027-01-10T12:00:00Z");
const draft = draftFromTemplate(starterTemplates.find((t) => t.id === "gi-mac")!, {
  today: "2027-01-10",
  yearInProgram: 2,
  site: "Synthetic General",
  attending: "Dr Test",
});
const base = (): GasCase => newCase("case-lib", draft, "name", "synthetic", now);
const apfel = { id: "apfel", title: "Apfel PONV risk" };

test("S-054: a tap adds the page as one item of the resident's own, titled and linked, with no tick box", () => {
  const r = addLibraryRef(base(), apfel, now);
  assert.ok(r.added);
  const it = r.case.checklist.at(-1)!;
  assert.equal(it.text, "Apfel PONV risk");
  assert.equal(it.from, "mine");
  assert.equal(it.source, librarySource("apfel"));
  assert.deepEqual(it.tools, ["apfel"]);
  assert.equal(hasCheckbox(it), false, "a reference to open, not a task to tick");
  assert.ok(onCase(r.case, "apfel"));
  assert.equal(r.case.history.at(-1)!.added, "+1 from the Library: Apfel PONV risk");
});

test("S-054: a drug page goes under Drugs, any other page under Other, whatever its title says", () => {
  const drug = addLibraryRef(base(), { id: "drug-1", title: "Propofol", kind: "drug" }, now).case.checklist.at(-1)!;
  assert.equal(drug.section, "drugs");
  const tool = addLibraryRef(base(), { id: "fresh-gas", title: "Fresh gas flow and airway", kind: "tool" }, now).case.checklist.at(-1)!;
  assert.equal(tool.section, "other");
});

test("S-054: the same page is not added twice; a second page is", () => {
  const once = addLibraryRef(base(), apfel, now).case;
  assert.equal(addLibraryRef(once, apfel, now).added, false);
  const two = addLibraryRef(once, { id: "rcri", title: "Revised Cardiac Risk Index" }, now);
  assert.ok(two.added);
  assert.equal(two.case.checklist.filter((i) => i.source?.startsWith("library:")).length, 2);
});

test("S-054: undoing one add removes that page only (W-04)", () => {
  const a = addLibraryRef(base(), apfel, now).case;
  const b = addLibraryRef(a, { id: "rcri", title: "Revised Cardiac Risk Index" }, now).case;
  const firstAdd = undoable(b).find((k) => b.history[k].source === librarySource("apfel"))!;
  const u = undoEvent(b, firstAdd, now);
  assert.equal(onCase(u, "apfel"), false);
  assert.equal(onCase(u, "rcri"), true);
});

test("S-054: nothing is added without a tap: no function adds Library items on its own", () => {
  assert.equal(base().checklist.some((i) => i.source?.startsWith("library:")), false);
  assert.ok(catalog.some((e) => e.id === "apfel"));
});

test("S-054: library, drug and tool pages carry the contextual Add to case button", () => {
  assert.match(read("app", "library", "[id].tsx"), /<AddToCase entry=\{entry\} \/>/);
  assert.match(read("features", "DrugDetail.tsx"), /<AddToCase entry=\{\{ id, title: drug\.name, kind: "drug" \}\} \/>/);
  // S-004 (run 144): the tool page's form moved into features/ToolPanel.tsx (shared with the case page's sheet).
  assert.match(read("features", "ToolPanel.tsx"), /<AddToCase entry=\{\{ id: tool\.id, title: tool\.title, kind: "tool" \}\} \/>/);
  assert.match(read("app", "tool", "[id].tsx"), /<ToolPanel\b/);
  const button = read("features", "case", "AddToCase.tsx");
  assert.match(button, /if \(!loaded \|\| error \|\| !c\) return null;/, "shown only while a case is open");
  const sections = read("features", "CaseSections.tsx");
  assert.match(sections, /name="Open"\s+label=\{`Open \$\{entry\.title\}`\}/);
  assert.match(sections, /opens=\{entry\.kind === "tool" \? "calculator" : "page"\}/, "a drug or reading page is not called a calculator");
});

test("S-054: Labs, ABG and Anticoagulation pages add themselves under their catalog titles", () => {
  for (const [file, id] of [["Labs.tsx", "labs"], ["AcidBase.tsx", "abg"], ["Anticoagulation.tsx", "anticoag"]] as const) {
    const src = read("features", file).replace(/\s+/g, " ");
    const entry = catalog.find((e) => e.id === id)!;
    assert.ok(src.includes(`<AddToCase entry={{ id: "${id}", title: "${entry.title}", kind: "${entry.kind}" }} />`), file);
  }
});
