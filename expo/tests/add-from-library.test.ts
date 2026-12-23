// S-054: from the case page, a Library search puts a page or calculator on the case without leaving it. Synthetic case.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { textOf } from "./helpers/source";
import { addLibraryRef, newCase, onCase, type GasCase } from "../content/caseWorkspace";
import { libraryPicks, LIBRARY_PICKS } from "../content/caseNow";
import { catalog } from "../content/catalog";
import { searchEntries } from "../services/search";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const read = (...p: string[]) => textOf(join(...p));
const now = new Date("2027-01-10T12:00:00Z");
const draft = draftFromTemplate(starterTemplates.find((t) => t.id === "gi-mac")!, {
  today: "2027-01-10",
  yearInProgram: 2,
  site: "Synthetic General",
  attending: "Dr Test",
});
const base = (): GasCase => newCase("case-lib", draft, "name", "synthetic", now);

test("S-054: nothing under two letters; at most six picks, in the Library tab's order", () => {
  assert.deepEqual(libraryPicks(base(), "", catalog), []);
  assert.deepEqual(libraryPicks(base(), " k ", catalog), []);
  const picks = libraryPicks(base(), "ab", catalog);
  assert.equal(picks.length, LIBRARY_PICKS);
  assert.deepEqual(picks.map((p) => p.entry.id), searchEntries(catalog, "ab").slice(0, LIBRARY_PICKS).map((e) => e.id));
  assert.deepEqual(libraryPicks(base(), "zzqx", catalog), []);
});

test("S-054: a pick added from the case is the same item as the page's own Add to case, and then reads as on the case", () => {
  const apfel = libraryPicks(base(), "apfel", catalog).find((p) => p.entry.id === "apfel")!;
  assert.equal(apfel.on, false);
  const fromCase = addLibraryRef(base(), apfel.entry, now).case;
  const fromPage = addLibraryRef(base(), { id: "apfel", title: "Apfel PONV risk", kind: "tool" }, now).case;
  assert.deepEqual(fromCase.checklist, fromPage.checklist);
  assert.ok(onCase(fromCase, "apfel"));
  assert.equal(libraryPicks(fromCase, "apfel", catalog).find((p) => p.entry.id === "apfel")!.on, true);
  // A drug goes under Drugs, as from the drug page.
  const ket = libraryPicks(base(), "ketamine", catalog).find((p) => p.entry.id === "drug-3")!;
  assert.equal(addLibraryRef(base(), ket.entry, now).case.checklist[0].section, "drugs");
});

test("S-054: the case page's Add to this case fold carries the Library search; a result is added only on its tap", () => {
  const page = read("case");
  assert.match(page, /<AddFromLibrary c=\{c\} save=\{save\} setNote=\{setNote\} \/>/);
  const ui = read("features", "case", "AddFromLibrary.tsx").replace(/\s+/g, " ");
  assert.match(ui, /libraryPicks\(c, query, catalog\)/);
  assert.match(ui, /<AsyncButton key=\{entry\.id\} subtle title=\{`Add \$\{entry\.title\}`\}/);
  assert.match(ui, /`On the case: \$\{entry\.title\}`/);
});
