/** S-666 (3): which words of an empty ACGME list Gas's own rule takes for an empty list. The rule is read from the reader's source. Not a cure test: ACGME's own words are not known (S-459). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const src = readFileSync(join(process.cwd(), "content/acgme/fillScript.ts"), "utf8");
const line = src.split("\n").find((l) => l.includes("saysNone = true") && l.includes("(?:there (?:are|is)"))!;
const re = new RegExp(line.slice(line.indexOf("/^(?:there") + 1, line.indexOf("$/i.test") + 1).replace(/\\\\/g, "\\"), "i");
const words: [string, boolean][] = [["No data available in table", true], ["No records found", true], ["There are no cases to display.", true], ["No results found", false], ["Nothing to display", false], ["Loading...", false], ["No matching records found", false], ["Select a year first", false]];
test("S-666 (3): the words Gas takes for an empty list today", () => {
  assert.deepEqual(words.map(([w]) => [w, re.test(w)]), words);
});
