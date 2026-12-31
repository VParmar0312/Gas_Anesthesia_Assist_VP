/** S-676: the tools' source lines. Red today on `body` ("+2") and `hemodynamics` (one book twice). Synthetic inputs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./root";
const { toolDefinitions, calculateTool } = app("content/tools.ts");
const { gasToolLines, liveResults, toolNoteLine, toolSourceLine } = app("content/toolLive.ts");
const { shortCite } = app("content/citeLabel.ts");
const { addLineToCase, setCaseNotes } = app("content/caseNow.ts");
const { newCase } = app("content/caseWorkspace.ts");
const { row } = app("tests/helpers/cases.ts");

/** The source part as Gas wrote it up to S-676: at most three names, then "+N". Written out, so a change of citeList does not move it. */
const oldNames = (ids: string[]) => {
  const names = [...new Set(ids.map(shortCite))];
  return names.length > 3 ? `${names.slice(0, 3).join(" · ")} +${names.length - 3}` : names.join(" · ");
};
const INPUTS: Record<string, Record<string, string>> = {
  body: { sex: "female", weight: "68", height: "165" },
  hemodynamics: { sbp: "120", dbp: "70", cvp: "8", co: "5", bsa: "1.9", mpap: "18", pawp: "12" },
};
const lines = () => Object.entries(INPUTS).map(([id, v]) => {
  const tool = toolDefinitions.find((t: any) => t.id === id);
  const rows = liveResults(tool, v) ?? calculateTool(tool, v, true);
  const line: string = toolNoteLine(tool, v, rows);
  return { id, tool, line, old: line.slice(0, line.lastIndexOf("Source: ")) + `Source: ${oldNames(tool.sources)}` };
});

test("S-676: no tool line hides a source behind a count or names a book twice", () => {
  const bad: string[] = [];
  const check = (id: string, line: string) => {
    const names = line.split("Source: ")[1].split(" · ").map((n) => n.replace(/ ch [\d, ]+$/, ""));
    if (/\+\d+$/.test(line) || new Set(names).size !== names.length) bad.push(`${id}: ${line.split("Source: ")[1]}`);
  };
  for (const t of toolDefinitions) check(t.id, toolSourceLine(t));
  for (const l of lines()) check(`${l.id}, in the notes`, l.line);
  assert.deepEqual(bad, []);
});
test("S-676: a note saved with the old line is still known, and so is the line as Gas writes it now", () => {
  for (const { id, line, old } of lines())
    for (const text of new Set([line, old])) {
      assert.deepEqual(gasToolLines(text), [[0, text.length]], `${id}: ${text}`);
const c = { ...newCase("case-a", row("G-7K3Q2"), "manual", "synthetic", new Date()), notes: "" };
      const kept = setCaseNotes(c, `Synthetic note.\n${text}`, [], new Date());
      assert.equal((kept.case ?? kept).notes, `Synthetic note.\n${text}`, `${id}: nothing in it is taken for a name`);
    }
});
test("S-676: an old line with a word typed in it is still no line of Gas's", () => {
  for (const { id, old } of lines()) assert.deepEqual(gasToolLines(old.replace("Source: ", "Source: Smith · ")), [], id);
});
test("S-676: the new line goes into a case's notes as it is shown", () => {
  for (const { id, line } of lines()) {
    const c = { ...newCase("case-a", row("G-7K3Q2"), "manual", "synthetic", new Date()), notes: "" };
    assert.equal(addLineToCase([c], "case-a", line, new Date()).added, true, id);
  }
});
