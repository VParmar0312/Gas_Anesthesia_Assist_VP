import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { storeProblemText, storeProblems } from "../content/storeHealth";

const root = path.join(__dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");

test("B-20a: every Store in services/data.ts is listed once in allStores", () => {
  const src = read("services/data.ts");
  const made = [...src.matchAll(/export const (\w+) = new Store</g)].map((m) => m[1]).sort();
  const list = src.slice(src.indexOf("export const allStores"));
  const listed = [...list.matchAll(/store: (\w+) \}/g)].map((m) => m[1]).sort();
  assert.equal(made.length, 24);
  assert.deepEqual(listed, made);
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
  assert.match(read("app/(tabs)/today/index.tsx"), /<StoreHealth \/>/);
  assert.match(read("app/(tabs)/log/index.tsx"), /<StoreHealth \/>/);
  assert.match(read("features/Recovery.tsx"), /allStores\.filter/);
});

test("B-20b: an empty message shows only after its store has loaded", () => {
  const cases: [string, string][] = [
    ["app/board.tsx", "Nothing planned. Paste a board above."],
    ["app/weekly-review.tsx", "No cases planned yet."],
    ["app/(tabs)/log/index.tsx", "No cases recorded yet."],
    ["app/(tabs)/today/index.tsx", "Your favorites belong here"],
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
