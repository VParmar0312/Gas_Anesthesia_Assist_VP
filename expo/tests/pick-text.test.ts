/** D-10a, D-34a, D-27a, D-35a: native file, clipboard and print features added with the development client (B-03c). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MAX_PICK_BYTES, PICK_TYPES, refusePicked } from "../utils/pickRules";

const root = join(__dirname, "..");
const src = (p: string) => readFileSync(join(root, p), "utf8");

test("calendar and case-list files with the right extension and size are read", () => {
  for (const n of ["schedule.ics", "Block Schedule.ICS", "export.ical"])
    assert.equal(refusePicked("calendar", n, 40_000), null, n);
  for (const n of ["cases.csv", "cases.tsv", "Cases.TXT"])
    assert.equal(refusePicked("caseList", n, 600_000), null, n);
  assert.equal(refusePicked("caseList", "cases.csv", undefined), null);
});

test("wrong types and oversized files are refused with a reason that says what to do", () => {
  assert.match(refusePicked("calendar", "cases.csv", 10)!, /\.ics export/);
  assert.match(refusePicked("caseList", "log.pdf", 10)!, /PDF.*export the list as CSV/i);
  assert.match(refusePicked("caseList", "log.xlsx", 10)!, /export as CSV/);
  assert.match(refusePicked("caseList", "photo.jpg", 10)!, /not a CSV/);
  assert.match(refusePicked("caseList", "big.csv", MAX_PICK_BYTES + 1)!, /limit is 2 MB/);
  assert.equal(refusePicked("caseList", "edge.csv", MAX_PICK_BYTES), null);
});

test("each kind offers a plain-text fallback type so loosely labelled files can be picked", () => {
  assert.ok(PICK_TYPES.calendar.includes("text/calendar"));
  assert.ok(PICK_TYPES.caseList.includes("text/csv"));
  for (const k of ["calendar", "caseList"] as const) assert.ok(PICK_TYPES[k].includes("text/*"));
});

test("the picker deletes its cache copy in a finally block, so a picked case list is never left on disk (D-07)", () => {
  const s = src("services/pickText.ts");
  assert.match(s, /finally\s*\{[\s\S]*cached\?\.exists[\s\S]*\.delete\(\)/);
  assert.doesNotMatch(s, /AsyncStorage|setItem|write\(/);
});

test("the rotation and case-list screens offer the file picker beside paste", () => {
  assert.match(src("app/(tabs)/log/rotations.tsx"), /pickTextFile\("calendar"\)/);
  assert.match(src("features/CaseImport.tsx"), /pickTextFile\("caseList"\)/);
});

test("copy-fields copies on every platform with expo-clipboard (D-27a)", () => {
  const s = src("features/filing/CopyFields.tsx");
  assert.match(s, /from "expo-clipboard"/);
  assert.match(s, /Clipboard\.setStringAsync\(f\.text\)/);
  assert.doesNotMatch(s, /navigator/);
});

test("the credentialing summary prints natively on the phone and stays HTML on the web (D-35a)", () => {
  const s = src("features/ExportCases.tsx");
  assert.match(s, /Print\.printAsync\(\{ html \}\)/);
  assert.match(s, /Platform\.OS === "web"/);
});

test("every native module these rows use is a dependency", () => {
  const deps = JSON.parse(src("package.json")).dependencies;
  for (const m of ["expo-clipboard", "expo-print", "expo-document-picker", "expo-file-system", "expo-dev-client"])
    assert.ok(deps[m], m);
});
