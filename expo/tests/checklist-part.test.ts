// S-054: copy a procedure checklist in part (the items ticked on the setup page) to my checklists.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { curatedChecklists } from "../content/caseChecklists";
import { fromCaseChecklist, partOfCaseChecklist } from "../content/myChecklists";
import { addChecklist, newCase, removeSource } from "../content/caseWorkspace";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const now = new Date("2027-01-10T12:00:00Z");
const c = curatedChecklists[0];

test("S-054: only the ticked items are kept, in order, with their text and sources unchanged", () => {
  const [p0, p1] = c.phases;
  const keys = [`${p0.phase}|0`, `${p1.phase}|${p1.items.length - 1}`, `${p0.phase}|1`];
  const part = partOfCaseChecklist(c, keys);
  assert.equal(part.setupId, c.setupId);
  assert.deepEqual(part.phases.map((p) => p.phase), [p0.phase, p1.phase]);
  assert.deepEqual(part.phases[0].items, [p0.items[0], p0.items[1]]);
  assert.deepEqual(part.phases[1].items, [p1.items[p1.items.length - 1]]);
  const mine = fromCaseChecklist(part, "Cesarean section (part)", "my-part", now);
  assert.equal(mine.phases.reduce((n, p) => n + p.items.length, 0), 3);
  assert.ok(mine.phases.every((p) => p.items.every((i) => !i.done)));
  assert.equal(mine.from, c.setupId);
});

test("S-054: phases with nothing ticked are dropped; no keys gives an empty list", () => {
  assert.equal(partOfCaseChecklist(c, []).phases.length, 0);
  assert.equal(partOfCaseChecklist(c, ["no such|0"]).phases.length, 0);
});

test("S-054: the setup page offers the partial copy only while some, not all, items are ticked", () => {
  const view = readFileSync(join(__dirname, "..", "features", "CaseChecklist.tsx"), "utf8").replace(/\s+/g, " ");
  assert.match(view, /done\.length > 0 && done\.length < total \?/);
  assert.match(view, /<AsyncButton subtle title=\{`Copy the \$\{done\.length\} ticked to my checklists`\}/, "secondary, not a second filled action");
  assert.match(view, /partOfCaseChecklist\(list, done\)/);
});

test("S-054: the ticked part goes onto the case as setup items under one source; undo removes them together", () => {
  const draft = draftFromTemplate(starterTemplates.find((t) => t.id === "gi-mac")!, {
    today: "2027-01-10",
    yearInProgram: 2,
    site: "Synthetic General",
    attending: "Dr Test",
  });
  const base = newCase("case-part", draft, "name", "synthetic", now);
  const [p0] = c.phases;
  const keys = [`${p0.phase}|0`, `${p0.phase}|2`];
  const r = addChecklist(base, partOfCaseChecklist(c, keys), "Cesarean section (part)", now);
  assert.equal(r.added, 2);
  const mine = r.case.checklist.filter((i) => i.source === c.setupId);
  assert.deepEqual(mine.map((i) => i.text), [p0.items[0].text, p0.items[2].text]);
  assert.ok(mine.every((i) => i.from === "setup" && !i.done));
  assert.equal(r.case.history.at(-1)!.added, "+2 items from Cesarean section (part)");
  assert.equal(addChecklist(r.case, partOfCaseChecklist(c, keys), "again", now).added, 0, "not twice");
  assert.equal(removeSource(r.case, c.setupId, now).checklist.filter((i) => i.source === c.setupId).length, 0);
});

test("S-054: the setup page offers Add the ticked to case only through AddPartToCase, while a case is open", () => {
  const view = readFileSync(join(__dirname, "..", "features", "CaseChecklist.tsx"), "utf8");
  assert.match(view, /<AddPartToCase list=\{list\} keys=\{done\} label=\{title\} \/>/);
  const ui = readFileSync(join(__dirname, "..", "features", "case", "AddToCase.tsx"), "utf8").replace(/\s+/g, " ");
  assert.match(ui, /if \(!loaded \|\| error \|\| !c \|\| !keys\.length\) return null;/);
  assert.match(ui, /title=\{`Add the \$\{keys\.length\} ticked to case · \$\{name\}`\}/);
});
