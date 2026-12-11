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

test("Today shows the shortcuts only once a case is logged, and the quick log drafts the template it names", () => {
  const today = readFileSync(join(__dirname, "../app/(tabs)/today/index.tsx"), "utf8");
  assert.match(today, /shortcuts = last\s*\?\s*todayTemplates\(/, "shortcuts only after the first case (site and attending known)");
  assert.match(today, /params: \{ template: t\.id \}/);
  assert.match(today, /templatesForService\[rotation\.service\] : \[\],\s*2,/, "two shortcuts, side by side");
  const quick = readFileSync(join(__dirname, "../features/QuickLog.tsx"), "utf8");
  assert.match(quick, /templateById\(own\.data, template\)/);
});
