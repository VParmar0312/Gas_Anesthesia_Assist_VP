import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileText, whereIs } from "./helpers/source";
import { firstDetailBuildText } from "../content/firstDetail";

// E-33h (D-07): Start a case sends the case builder only de-identified text. Every identifier in the three labelled
// board sets (90 synthetic lines) must be gone from what would be sent; procedure words and kept staff names stay.
const sets = [
  "board-golden.json",
  "board-heldout.json",
  "board-heldout3.json",
].map((f) =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", f), "utf8")),
);

test("E-33h: no labelled identifier from the board sets survives into the text sent", () => {
  let lines = 0;
  for (const s of sets)
    for (const l of s.lines as { line: string; ids: string[] }[]) {
      const out = firstDetailBuildText(l.line, s.attendings);
      if (!out) continue;
      lines++;
      for (const id of l.ids)
        assert.ok(
          !new RegExp(
            `\\b${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
            "i",
          ).test(out.clean),
          `"${id}" survived in "${out.clean}"`,
        );
    }
  assert.ok(lines >= 80, `${lines} lines checked`);
});

test("E-33h: a plain first detail goes as written; the attending stays; nothing usable sends nothing", () => {
  assert.equal(
    firstDetailBuildText("0730 TKA spinal Dr. Okafor", ["Okafor"])!.clean,
    "0730 TKA spinal Dr. Okafor",
  );
  assert.equal(
    firstDetailBuildText("OR 3 0730 Jane Doe 81 yo M TKA spinal Dr Patel", [
      "Patel",
    ])!.clean,
    "OR 3 0730 [NAME] 81 yo M TKA spinal Dr Patel",
  );
  assert.equal(firstDetailBuildText("", []), null);
  // Ages over 89 in the board's short forms are masked (HIPAA Safe Harbor); younger ages stay for the age band.
  assert.equal(
    firstDetailBuildText("94F hip fracture spinal Dr Patel", ["Patel"])!.clean,
    "[AGE>89] hip fracture spinal Dr Patel",
  );
  assert.equal(
    firstDetailBuildText("pt 91 M TURP", [])!.clean.includes("91"),
    false,
  );
  assert.equal(
    firstDetailBuildText(
      "Jane Doe 92 yo F hip hemiarthroplasty",
      [],
    )!.clean.includes("92"),
    false,
  );
  assert.match(firstDetailBuildText("71M CABG x3", [])!.clean, /71M/);
});

test("E-33h: Start the case asks for suggestions in the background after the case is kept", () => {
  const src = fileText(whereIs('if (r.kind === "detail"', "capture")[0]);
  const action = src.slice(
    src.indexOf('if (r.kind === "detail"'),
    src.indexOf("const planned = plannedForLog"),
  );
  assert.ok(action.indexOf("await keep(c)") >= 0);
  assert.ok(
    action.indexOf("await keep(c)") < action.indexOf("buildInBackground("),
    "kept first",
  );
  assert.match(action, /firstDetailBuildText\(parsed\.clean, staff\)/);
});
