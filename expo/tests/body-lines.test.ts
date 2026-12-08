/** W-14a: long section bodies show as their own sentences, word for word, on every library page. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, cheatSheets } from "../content/catalog";
import {
  asPoint,
  bodyLines,
  clauses,
  keyPoints,
  sentences,
} from "../content/bodyLines";

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

test("sentences split at a stop followed by a capital, not after abbreviations, initials or inside brackets", () => {
  assert.deepEqual(sentences("Hold 72 hours. Restart after 24 hours."), [
    "Hold 72 hours.",
    "Restart after 24 hours.",
  ]);
  assert.deepEqual(sentences("Use a low dose, e.g. 2 mg. Then stop."), [
    "Use a low dose, e.g. 2 mg.",
    "Then stop.",
  ]);
  assert.deepEqual(sentences("See M&M 7e ch. 16 here. Done."), [
    "See M&M 7e ch. 16 here.",
    "Done.",
  ]);
  assert.deepEqual(sentences("Give it (not here. Or there) now. Next."), [
    "Give it (not here. Or there) now.",
    "Next.",
  ]);
  assert.deepEqual(sentences("A dose of 0.5 mg. 2 doses max."), [
    "A dose of 0.5 mg.",
    "2 doses max.",
  ]);
  assert.deepEqual(sentences("J. Smith said so. Yes."), [
    "J. Smith said so.",
    "Yes.",
  ]);
  // A unit is not an initial: "6 h." ends the sentence.
  assert.deepEqual(sentences("Fewer died by 6 h. The guideline differs."), [
    "Fewer died by 6 h.",
    "The guideline differs.",
  ]);
});

test("a long line in a body with its own lines splits into sentences; a bulleted line gives bullets", () => {
  const long =
    "• MAP of 30–40 mm Hg at the start is common with hemodilution and settles as flow is adjusted by the perfusionist. Target MAP 65–80 mm Hg in one book or 50–80 mm Hg in another, which says the best target is unknown. Persistent MAP under 30: look for dissection.";
  assert.deepEqual(bodyLines(`• short\n${long}`), [
    "• short",
    "• MAP of 30–40 mm Hg at the start is common with hemodilution and settles as flow is adjusted by the perfusionist.",
    "• Target MAP 65–80 mm Hg in one book or 50–80 mm Hg in another, which says the best target is unknown. Persistent MAP under 30: look for dissection.",
  ]);
});

test("a short sentence stays with the one before it", () => {
  const body =
    "Hold: High dose: at least 72 hours. Low dose: at least 36 hours. Restart: First dose at least 24 hours (high dose) or 6 hours (low dose) after needle placement or catheter removal. Lab: a level if under 72 hours. Reversal agents are not advised just to allow a neuraxial procedure in this setting.";
  assert.deepEqual(bodyLines(body), [
    "• Hold: High dose: at least 72 hours. Low dose: at least 36 hours.",
    "• Restart: First dose at least 24 hours (high dose) or 6 hours (low dose) after needle placement or catheter removal. Lab: a level if under 72 hours.",
    "• Reversal agents are not advised just to allow a neuraxial procedure in this setting.",
  ]);
});

test("short bodies and bodies with their own lines are left as written", () => {
  assert.deepEqual(bodyLines("One short sentence. Another."), [
    "One short sentence. Another.",
  ]);
  assert.deepEqual(bodyLines("• a\n• b"), ["• a", "• b"]);
});

test("every library section body joins back to its exact words", () => {
  let split = 0;
  for (const e of catalog)
    for (const s of [...e.quick, ...e.learn]) {
      const lines = bodyLines(s.body);
      if (s.body.includes("\n")) continue;
      if (lines.length > 1) split++;
      const back = lines.map((l) => l.replace(/^• /, "")).join(" ");
      assert.equal(norm(back), norm(s.body), `${e.id} · ${s.title}`);
      for (const l of lines.slice(1))
        assert.ok(
          !/^• [a-z]/.test(l),
          `${e.id} · ${s.title}: a line starts in lower case: ${l.slice(0, 40)}`,
        );
    }
  assert.ok(split > 50, `sections split ${split}`);
});

test("every library body written with its own lines joins back to its exact words", () => {
  for (const e of catalog)
    for (const s of [...e.quick, ...e.learn]) {
      if (!s.body.includes("\n")) continue;
      const strip = (l: string) => l.replace(/^• /, "");
      const back = bodyLines(s.body).map(strip).join(" ");
      const orig = s.body
        .split("\n")
        .filter((l) => l.trim())
        .map(strip)
        .join(" ");
      assert.equal(norm(back), norm(orig), `${e.id} · ${s.title}`);
    }
});

test("every At a glance row joins back to its exact words", () => {
  for (const c of cheatSheets)
    for (const r of c.rows) {
      const back = bodyLines(r.value)
        .map((l) => l.replace(/^• /, ""))
        .join(" ");
      assert.equal(norm(back), norm(r.value), `${c.id} · ${r.label}`);
    }
});

test("clauses split at semicolons outside brackets", () => {
  assert.deepEqual(clauses("A; B (c; d); E"), ["A", "B (c; d)", "E"]);
});

test("a long summary becomes key points that join back to its exact words; a short one stays a subtitle", () => {
  assert.equal(keyPoints("Heparin 3 mg/kg; protamine after."), null);
  let pages = 0;
  for (const e of catalog) {
    const k = keyPoints(e.summary);
    if (!k) continue;
    pages++;
    // Points are joined back with "; " except where a sentence ended, so compare with the separators removed.
    const strip = (t: string) => norm(t.replace(/[;.](?=\s|;|$)/g, " "));
    assert.equal(strip(k.join("; ")), strip(e.summary), e.id);
  }
  assert.ok(pages >= 53, `pages with key points ${pages}`);
});

test("a key point starts with a capital unless its first word is written in mixed case", () => {
  assert.equal(
    asPoint("large-bore access and blood"),
    "Large-bore access and blood",
  );
  assert.equal(asPoint("watch for rupture"), "Watch for rupture");
  assert.equal(asPoint("pH over 7.3"), "pH over 7.3");
  assert.equal(asPoint("iPACK adds coverage"), "iPACK adds coverage");
  assert.equal(asPoint("Already capital"), "Already capital");
});
