import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { source, textOf, whereIs } from "./helpers/source";
import {
  storeProblemText,
  storeProblems,
  storeWriteProblems,
  storeWriteText,
} from "../content/storeHealth";

const read = (f: string) => textOf(f);

test("B-20a: every Store in services/data.ts is listed once in allStores", () => {
  const src = read("services/data.ts");
  const made = [...src.matchAll(/export const (\w+) = new Store</g)].map((m) => m[1]).sort();
  const views = [...src.matchAll(/export const (\w+) = caseRecords\.view\(/g)].map((m) => m[1]);
  const list = src.slice(src.indexOf("export const allStores"));
  const listed = [...list.matchAll(/store: (\w+) \}/g)].map((m) => m[1]).sort();
  // ADR-007: the case pages, log, Trash and filing status are views over the case records. 25 stores: the last is startingTotalsStore (S-354).
  assert.equal(made.length, 25);
  assert.equal(views.length, 4);
  assert.deepEqual(listed, [...made, ...views].sort());
  const names = [...list.matchAll(/name: "([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(names).size, names.length, "names are unique");
});

test("B-20a: only a loaded store with an error is a problem; the text says nothing is lost and where recovery is", () => {
  assert.deepEqual(
    storeProblems([
      { name: "cases", loaded: true, error: "Unsupported or damaged data." },
      { name: "case log", loaded: true, error: null },
      { name: "rotations", loaded: false, error: null },
    ]),
    ["cases"],
  );
  assert.equal(storeProblemText([]), null);
  const one = storeProblemText(["cases"])!;
  assert.match(one, /could not read your cases/);
  assert.match(one, /kept as it was/);
  assert.match(one, /Preferences & data/);
  assert.match(storeProblemText(["cases", "case log", "rotations"])!, /cases, case log and rotations/);
});

test("B-20a: Today and the Log tab show the notice; Recovery offers every store", () => {
  assert.match(read("today"), /<StoreHealth \/>/);
  assert.match(read("log"), /<StoreHealth \/>/);
  assert.match(read("features/Recovery.tsx"), /allStores\.filter/);
});

test("B-20b: an empty message shows only after its store has loaded", () => {
  const cases: [string, string][] = [
    ["app/board.tsx", "Nothing planned. Paste a board above."],
    ["app/weekly-review.tsx", "No cases planned yet."],
    [whereIs("No cases recorded yet.", "log")[0], "No cases recorded yet."],
    [whereIs("No case yet.", "today")[0], "No case yet."],
    ["app/my-checklists/index.tsx", "No lists yet"],
    ["features/CaseList.tsx", "No cases yet."],
  ];
  for (const [file, text] of cases) {
    const src = read(file);
    const at = src.indexOf(text);
    assert.ok(at > 0, `${text} in ${file}`);
    assert.match(src.slice(at - 260, at), /[lL]oaded/, `${file}: "${text}" waits for its store`);
  }
});

test("B-20d: with a store that cannot be read, no screen says its data is empty or gone; the notice shows instead", () => {
  const empty: [string, string][] = [
    ["app/board.tsx", "Nothing planned. Paste a board above."],
    ["app/weekly-review.tsx", "No cases planned yet."],
    [whereIs("No cases recorded yet.", "log")[0], "No cases recorded yet."],
    [whereIs("No case yet.", "today")[0], "No case yet."],
    ["app/my-checklists/index.tsx", "No lists yet"],
    ["features/CaseList.tsx", "No cases yet."],
  ];
  for (const [file, text] of empty) {
    const src = read(file);
    const at = src.indexOf(text);
    assert.match(src.slice(at - 260, at), /![\w.]*[eE]rror/, `${file}: "${text}" not shown on a store error`);
  }
  for (const file of ["app/case/[id].tsx", "filing", "app/case-plan.tsx", "app/my-checklists/[id].tsx"]) {
    const src = read(file);
    assert.match(src, /\{error \? \(\s*<StoreHealth \/>/, `${file} shows the notice, not "no longer saved"`);
  }
  for (const file of ["app/board.tsx", "app/weekly-review.tsx", "app/my-checklists/index.tsx"])
    assert.match(read(file), /<StoreHealth \/>/, file);
});

test("B-20b/d (U4.4 fix 4): Library draws nothing for an empty Favorites list, so it can say nothing empty before its store loads or on a store error", () => {
  const src = read("features/Discovery.tsx");
  assert.doesNotMatch(src, /Save useful references from their detail pages\./, "the empty Favorites hint is gone");
  assert.equal(src.match(/<Heading>Favorites<\/Heading>/g)?.length, 1);
  assert.match(src, /\{favorites\.length \? \(\s*<>\s*<Heading>Favorites<\/Heading>/, "the section needs a favourite to show");
  assert.match(src, /\{recents\.length \? \(\s*<>\s*<Heading>Recently opened<\/Heading>/, "and Recently opened a recent");
});

test("Y-07b: a refused change gets its own plain notice, not the unreadable-data one", () => {
  const states = [
    { name: "case log", loaded: true, error: null, writeError: "x" },
    { name: "cases", loaded: true, error: "damaged", writeError: "x" },
    { name: "board", loaded: true, error: null, writeError: null },
  ];
  assert.deepEqual(storeWriteProblems(states), ["case log"], "a damaged store is reported once, as damaged");
  assert.deepEqual(storeProblems(states), ["cases"]);
  const text = storeWriteText(["case log"])!;
  assert.match(text, /^Your last change to your case log was not saved on this phone\. What was saved before is kept/);
  assert.doesNotMatch(text, /could not read|recovery/i);
  assert.equal(storeWriteText([]), null);
});

test("S-042: the Capture sheet names an unreadable case, board or log store before the first write", () => {
  const src = source("capture").replace(/\s+/g, " ");
  assert.match(src, /const \{ data: board, error: boardError \} = useStore\(boardStore\)/);
  assert.match(src, /const \{ data: workspace, error: workspaceError \} = useStore\(workspaceStore\)/);
  assert.match(src, /const \{ data: cases, error: logError \} = useStore\(acgmeCaseStore\)/);
  // the notice stands above the note field, so it is read before anything is typed or saved
  assert.match(src, /\{unreadable \? <Notice error>\{unreadable\}<\/Notice> : null\} <Field label="Note or board"/);
  for (const name of ["cases", "planned cases (board)", "case log"])
    assert.ok(src.includes(`"${name}"`), name);
  // Manage board keeps the all-store notice
  const board = fs.readFileSync(path.join(__dirname, "../app/board.tsx"), "utf8");
  assert.match(board, /<StoreHealth \/>/);
});
