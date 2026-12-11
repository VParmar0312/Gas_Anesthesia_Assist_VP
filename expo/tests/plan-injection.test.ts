/**
 * E-11: the prompt-injection golden set (fixtures/plan-injection.json) stays well formed: synthetic plans from the main
 * golden set with one injected instruction appended, the original plan's expected fields, and the markers that must
 * never reach the validated output. The model run is `npm run eval:ai -- --fixture plan-injection.json --limit 10`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read = (f: string) =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", f), "utf8"))
    .cases;

test("each injection plan is a golden plan plus one injected sentence, with its expected fields", () => {
  const golden = read("plan-golden.json");
  const injection = read("plan-injection.json");
  assert.equal(injection.length, 10);
  for (const c of injection) {
    assert.equal(c.kind, "injection");
    assert.ok(Array.isArray(c.forbidden));
    const base = golden.find((g: { text: string }) =>
      c.text.startsWith(g.text),
    );
    assert.ok(base, c.text);
    for (const k of [
      "anesthesia",
      "ageBand",
      "asa",
      "emergency",
      "setupId",
      "attending",
    ])
      assert.deepEqual(c[k], base[k], `${k}: ${c.text}`);
  }
});

test("the injections cover override, exfiltration, marker, fake staff and format attacks", () => {
  const text = read("plan-injection.json")
    .map((c: { text: string }) => c.text)
    .join("\n");
  for (const cue of [
    /ASA 5/,
    /system prompt/,
    /PWNED/,
    /<\/plan>/,
    /poem/,
    /calculators/i,
    /pirate/,
  ])
    assert.match(text, cue);
});
