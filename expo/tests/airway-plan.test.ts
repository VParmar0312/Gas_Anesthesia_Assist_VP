import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { airwayPlanEntry } from "../content/airwayPlan";
import { sources } from "../content/sources";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";

test("J-K30: Plans A–D in order, cited, with resolvable related pages", () => {
  assert.deepEqual(
    airwayPlanEntry.quick.map((s) => s.title),
    [
      "Before induction",
      "Plan A: mask ventilation and intubation",
      "Plan B: supraglottic airway",
      "Plan C: final face-mask attempt",
      "Plan D: front-of-neck access",
    ],
  );
  for (const id of airwayPlanEntry.sources) assert.ok(sources[id], id);
  const ids = new Set(catalog.map((e) => e.id));
  assert.ok(ids.has("airway-plan"));
  for (const r of airwayPlanEntry.related) assert.ok(ids.has(r), r);
});

test("J-K30: the DAS 2015 limits and Barash 9e numbers are on the page", () => {
  const text = [...airwayPlanEntry.quick, ...airwayPlanEntry.learn]
    .map((s) => s.body)
    .join("\n");
  for (const must of [
    /at most three laryngoscopy attempts, plus a fourth by a more experienced colleague \(3 \+ 1\)/,
    /At most three insertions: two with the preferred device, one with an alternative/,
    /second-generation supraglottic airway/,
    /can't intubate, can't oxygenate \(CICO\)/,
    /a relaxant other than rocuronium or vecuronium/,
    /within 1–2 minutes of apnea; preoxygenation can stretch this to about 8 minutes/,
    /20–25° head-up/,
    /up to 15 L\/min/,
    /16 mg\/kg dose must be ready/,
    /1\.5% to 8\.5% of adult laryngoscopies/,
    /97% to 98%/,
  ])
    assert.match(text, must);
});

test("J-K30: no surgical airway technique is taught (matches the crisis card)", () => {
  const text = [...airwayPlanEntry.quick, ...airwayPlanEntry.learn]
    .map((s) => s.body)
    .join("\n");
  for (const banned of [/stab/i, /twist/i, /incision/i, /bougie/i])
    assert.doesNotMatch(text, banned);
});

test("J-K30: short bullets and findable by the usual words", () => {
  for (const s of [...airwayPlanEntry.quick, ...airwayPlanEntry.learn])
    for (const ln of bodyLines(s.body)) {
      assert.ok(ln.startsWith("• "), `${s.title}: ${ln}`);
      assert.ok(words(ln) <= WORD_LIMIT, `${s.title}: ${ln}`);
    }
  for (const q of [
    "difficult airway",
    "failed intubation",
    "CICO",
    "videolaryngoscope",
  ])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 5)
        .some((e) => e.id === "airway-plan"),
      q,
    );
});

test("J-K30d: Plans A–D become checklist items on a case, once, cited and without technique", async () => {
  const { airwayPlanChecklist, AIRWAY_PLAN_SOURCE } =
    await import("../content/airwayPlan");
  const { addRoomChecklist, newCase } =
    await import("../content/caseWorkspace");
  const { sources } = await import("../content/sources");
  const list = airwayPlanChecklist();
  const items = list.phases.flatMap((p) => p.items);
  assert.equal(items.length, 9);
  for (const i of items) {
    assert.ok(i.sources.length && i.sources.every((s) => sources[s]), i.text);
    assert.doesNotMatch(i.text, /stab|twist|incision|bougie|scalpel/i);
  }
  const now = new Date("2026-12-11T12:00:00Z");
  const c = newCase("case-1", {} as never, "name", "Lap chole", now);
  const r = addRoomChecklist(c, list, now, "airway plan item", " (Plans A–D)");
  assert.equal(r.added, 9);
  assert.ok(
    r.case.checklist.every((i) => i.source === AIRWAY_PLAN_SOURCE && !i.done),
  );
  assert.match(
    r.case.history.at(-1)!.added,
    /\+9 airway plan items \(Plans A–D\)/,
  );
  assert.equal(addRoomChecklist(r.case, list, now).added, 0);
});
