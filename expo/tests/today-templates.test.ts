/** Y-04a: template shortcuts on Today (synthetic templates only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  starterTemplates,
  templateById,
  todayTemplates,
  type Template,
} from "../content/acgme/quickLog";

const own = (id: string): Template => ({ ...starterTemplates[0], id, title: `Own ${id}` });

test("todayTemplates: own templates newest first, then the rotation's starters, then the rest; at most 3", () => {
  const ids = (t: Template[]) => t.map((x) => x.id);
  assert.deepEqual(ids(todayTemplates([], starterTemplates, [])), ids(starterTemplates.slice(0, 3)));
  assert.deepEqual(ids(todayTemplates([], starterTemplates, ["cardiac-cpb"])), [
    "cardiac-cpb",
    "labor-epidural",
    "cesarean-spinal",
  ]);
  const mine = todayTemplates([own("a"), own("b")], starterTemplates, [starterTemplates[4].id]);
  assert.deepEqual(ids(mine), ["b", "a", starterTemplates[4].id]);
  assert.equal(todayTemplates([own("a"), own("a")], starterTemplates, [], 5).filter((t) => t.id === "a").length, 1);
  assert.equal(todayTemplates([], starterTemplates, [], 2).length, 2);
});

test("templateById: own template first, then a starter, nothing for an unknown id", () => {
  const mine = { ...own("labor-epidural"), title: "My labor epidural" };
  assert.equal(templateById([mine], "labor-epidural")?.title, "My labor epidural");
  assert.equal(templateById([], "labor-epidural")?.title, "Labor epidural");
  assert.equal(templateById([], "no-such"), undefined);
  assert.equal(templateById([], undefined), undefined);
});

test("S-006: template shortcuts left Today for Log, where press and hold logs a complete template at once", () => {
  const today = readFileSync(join(__dirname, "../app/(tabs)/today/index.tsx"), "utf8");
  assert.doesNotMatch(today, /todayTemplates|params: \{ template:/, "packet 006: no template shortcuts on Today");
  const quick = readFileSync(join(__dirname, "../features/QuickLog.tsx"), "utf8");
  // A link that names a template still drafts it (Siri, older links).
  assert.match(quick, /templateById\(own\.data, template\)/);
  // Both template rows (own and starter) take a hold; a hold saves only a complete draft and otherwise opens the card.
  assert.equal((quick.match(/onLongPress=\{\(\) => holdTemplate\(t\)\}/g) ?? []).length, 2);
  assert.match(quick, /if \(!canSave\(next\)\) \{\s*begin\(next\);\s*return;\s*\}/);
  assert.match(quick, /cleanPrivateFields\(next, staffNames\(cases, next\)\)\.case/, "identifiers cleaned before a hold saves");
});
