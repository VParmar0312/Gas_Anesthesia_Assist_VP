/**
 * S-868 (6, 8), S-870 (18): what three check scripts used to miss. scripts/line-audit.js called "5 mg" part of "15 mg";
 * scripts/screenshots.js looked for a broken word on the first screen only and cut a date at its no-break space;
 * scripts/states-audit.js passed a page whose loading shape never ends. The rules that need no browser run here on made-up
 * texts; the lines that use them in the browser are read as source.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { insideText, inPieces, BREAKS, screenFirst } from "../../scripts/text-match";
import { fileText } from "./helpers/source";

const script = (name: string) => readFileSync(join(__dirname, "..", "..", "scripts", name), "utf8").replace(/\s+/g, " ");

test("S-868 (6): a block is inside a longer text only as whole words and numbers", () => {
  for (const [text, key] of [
    ["Give 15 mg IV", "5 mg"],
    ["Give 0.5 mg IV", "5 mg"],
    ["Give 1,500 mL", "500 mL"],
    ["Give 5 mg.5 later", "5 mg"],
    ["Give 5 mgs", "5 mg"],
    ["Preoxygenate", "oxygen"],
    ["Up to 100", "10"],
    ["Up to 10.5", "10"],
    // A range or a ratio is one amount.
    ["Give 1–5 mg", "5 mg"],
    ["Give 1-5 mg", "5 mg"],
    ["Give 0.1/5 mg", "5 mg"],
    ["Give 1−5 mg", "5 mg"],
    ["Give up to 10–15 mg", "up to 10"],
    ["Give 5 mg", ""],
  ])
    assert.equal(insideText(text, key), false, `${key} in ${text}`);
  for (const [text, key] of [
    ["Give 5 mg IV", "5 mg"],
    ["Give 15 mg, then 5 mg IV", "5 mg"],
    ["Give 5 mg. Wait.", "5 mg"],
    ["Give 5 mg, then wait", "5 mg"],
    ["(5 mg)", "5 mg"],
    ["Synthetic Brand · Opioid", "Opioid"],
    ["5 mg", "5 mg"],
    ["Run 2 mcg/kg/min now", "mcg/kg/min"],
    ["Run 2 mcg/kg/min now", "kg/min"],
    ["10 mg/5 mL", "5 mL"],
    ["After COVID-19, wait", "19, wait"],
    ["Dose—5 mg", "5 mg"],
    ["Give 1–5 mg", "1–5 mg"],
    ["Give 1–5 mg, then 5 mg", "5 mg"],
    ["Wait (once), then go", "(once), then"],
  ])
    assert.equal(insideText(text, key), true, `${key} in ${text}`);
});

test("S-868 (6): a block drawn in pieces is found over its rows, by the same rule", () => {
  const rows = ["Induction", "15 mg IV", "0.5 mg/kg", "Repeat", "after 2 min"];
  for (const key of ["15 mg IV; 0.5 mg/kg", "• Repeat after 2 min", "mg/kg; Repeat"]) assert.equal(inPieces(rows, key), true, key);
  for (const key of ["5 mg IV; 0.5 mg/kg", "5 mg/kg; Repeat", "Repeat; after 2 mi", "after 2 min; Repeat"]) assert.equal(inPieces(rows, key), false, key);
  assert.equal(inPieces(["Give", "1–5 mg", "IV"], "5 mg IV"), false, "half a range");
  assert.equal(inPieces(["Give", "1–5 mg", "IV"], "1–5 mg IV"), true);
  assert.equal(inPieces(["Take 2", "-", "5 mg", "IV"], "5 mg IV"), true, "a dash that is a text of its own");
  // Pieces of one word, and a number after another text, are read as before.
  assert.equal(inPieces(["10", "mg", "/kg"], "10 mg/kg"), true);
  assert.equal(inPieces(["Take 2", "5 mg"], "5 mg"), true);
  assert.match(script("line-audit.js"), /\.some\(\(k\) => insideText\(k, key\)\) \? "inside" : inPieces\(drawn, key\) \? "in pieces" : "not drawn"/);
});

test("S-868 (8): the picture check keeps a no-break space inside its word, and reads the whole page for broken words", () => {
  assert.deepEqual("Thu 24\u00a0Dec\n2026".split(BREAKS), ["Thu", "24\u00a0Dec", "2026"]);
  assert.deepEqual("5\u202fmg \u2007 logged\t1".split(BREAKS), ["5\u202fmg", "\u2007", "logged", "1"]);
  assert.deepEqual("a\u2009b".split(BREAKS), ["a", "b"], "a thin space can break");
  assert.deepEqual("2 mcg/\u200bkg/\u200bmin".split(BREAKS), ["2", "mcg/", "kg/", "min"], "a unit with break marks is not one word");
  const shots = script("screenshots.js");
  assert.ok(shots.includes("page.evaluate((breaks) => {") && shots.includes("}, BREAKS.source);"));
  assert.ok(shots.includes("el.textContent.split(new RegExp(breaks)).reduce("));
  // The tab bar is last in the document: its words are listed before those below the first screen, and all are counted.
  const below = Array.from({ length: 9 }, (_, i) => ({ word: `far${i}`, below: true }));
  assert.deepEqual(screenFirst([...below, { word: "Library", below: false }]).map((b: { word: string }) => b.word), ["Library", "far0", "far1", "far2", "far3", "far4", "far5", "far6"]);
  assert.ok(shots.includes("broken: screenFirst(all.broken), brokenTotal: all.broken.length") && shots.includes("broken ${found.brokenTotal} overlap"));
  // Cut text is still looked for on the first screen only; a broken word everywhere.
  assert.equal(shots.split("r.top > window.innerHeight) continue;").length - 1, 1);
  assert.ok(shots.includes("if (r.width === 0 || r.bottom < 0) continue; const st"));
});

test("S-870 (18): a loading shape that never ends fails the states check, a progress bar does not, and an attending's page is opened", () => {
  const states = script("states-audit.js");
  assert.ok(states.includes(`const LOADING = '[role="progressbar"]:not([aria-valuenow])';`));
  assert.ok(states.includes("if (loading.length && !SAMPLES.includes(route)) errors.push(`Still loading: ${loading.join(\", \")}`);"));
  assert.ok(states.includes('const SAMPLES = ["/catalogue"];'), "the one page that draws the shapes as samples");
  assert.ok(states.includes('"/attending/missing-attending"'));
  // The two shapes say no value, and the bar says one: what the check tells them apart by.
  for (const shape of ["components/ui/ScreenSkeleton.tsx", "components/ui/Skeleton.tsx"]) {
    assert.match(fileText(shape), /accessibilityRole="progressbar"/, shape);
    assert.doesNotMatch(fileText(shape), /valuenow|accessibilityValue/, shape);
  }
  assert.match(fileText("components/ui/clinical.tsx"), /accessibilityRole="progressbar"[\s\S]{0,160}aria-valuenow=/);
});
