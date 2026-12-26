/** U1.2 (S-072): the synthetic scenes (content/devScenes.ts) are deterministic, valid in every store, and identifier-free. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_BEHIND,
  DEMO_LAP_CHOLE_ID,
  demoResidency,
  scene,
  SCENE_KEYS,
  SCENES,
  V1_NOTE,
} from "../content/devScenes";
import { allStores, appLockStore } from "../services/data";
import { caseProblems, type AcgmeCase } from "../content/acgme/caseModel";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { currentFilings } from "../content/acgme/currentFilings";
import { yearMismatches } from "../content/acgme/graduation";
import type { FilingState } from "../content/acgme/filingStatus";
import { paceRows } from "../content/acgme/pace";
import { applyTargets } from "../content/acgme/targets";
import { deriveRequirements, isCases, migrateCases } from "../content/cases";
import type { GasCase } from "../content/caseWorkspace";
import { todayView } from "../features/today/todayView";
import { findIdentifiers } from "../utils/deidentify";

// A mid-year day, the first and last days of an academic year, and a month end: the pace shape holds on each.
const DAYS = ["2026-12-17", "2026-07-01", "2027-06-30", "2027-01-31"];
const data = <T>(s: Record<string, string>, key: string): T => {
  const parsed = JSON.parse(s[key]);
  assert.equal(parsed.version, 1, key);
  return parsed.data as T;
};
const validate = (key: string) => {
  const entry = allStores.find(({ store }) => store.key === key);
  assert.ok(entry, `${key} is a store in services/data.ts`);
  return (entry.store as unknown as { validate: (v: unknown) => boolean }).validate;
};

test("same scene and day give the same bytes; another day moves the dates", () => {
  for (const name of SCENES) {
    assert.deepEqual(scene(name, "2026-12-17"), scene(name, "2026-12-17"), name);
    // C2.4 (T-C2.4), table procedure: was every scene. The empty scene holds no case, so nothing in it has a day to move.
    if (name !== "empty") assert.notDeepEqual(scene(name, "2026-12-17"), scene(name, "2026-12-18"), name);
  }
  assert.throws(() => scene("demo", "17/12/2026"));
});

test("every value is one the store accepts; the app lock is never written", () => {
  const lockKey = (appLockStore as unknown as { key: string }).key;
  for (const today of DAYS) {
    const demo = scene("demo", today);
    assert.deepEqual(Object.keys(demo).sort(), [
      SCENE_KEYS.cases,
      SCENE_KEYS.workspace,
      SCENE_KEYS.filing,
      SCENE_KEYS.preferences,
    ].sort());
    for (const key of Object.keys(demo)) assert.ok(validate(key)(data(demo, key)), `${today} ${key}`);
    for (const name of SCENES) assert.ok(!(lockKey in scene(name, today)), `${name} leaves ${lockKey} alone`);
  }
});

test("demo: every case is complete, all but one filed unchanged, two minimums behind, a lap chole tomorrow", () => {
  for (const today of DAYS) {
    const s = scene("demo", today);
    const log = data<AcgmeCase[]>(s, SCENE_KEYS.cases);
    const filing = data<Record<string, FilingState>>(s, SCENE_KEYS.filing);
    const work = data<GasCase[]>(s, SCENE_KEYS.workspace);
    const prefs = data<{ role: string; trainingAsked: boolean; demoSeen: boolean; residencyStart: string; residencyYears: string; homeSite: string }>(
      s,
      SCENE_KEYS.preferences,
    );
    // D-88: an incomplete case would not count and would become a To-finish hero.
    assert.ok(log.length >= 90 && log.length <= 190, `${today}: ${log.length} cases`);
    assert.deepEqual(log.flatMap(caseProblems), [], today);
    assert.ok(log.every((c) => /^G-[2-9A-HJ-NP-Z]{5}$/.test(c.caseId)));
    // D-29: no "year in program differs from your residency dates" notice on the Log tab.
    assert.deepEqual(yearMismatches([...log, ...work.map((w) => w.draft)], demoResidency(today)), [], today);
    assert.equal(log.at(-1)!.date, today, "the newest case is today's");
    assert.ok(log[0].date >= `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`, "within the past 12 months");
    // D-13: filed only after read-back, and the fingerprints match, so nothing shows as changed since filing.
    assert.equal(Object.keys(filing).length, log.length - 1);
    assert.ok(Object.values(filing).every((f) => f.status === "filed"));
    assert.deepEqual(currentFilings(log, filing), filing, "no filed case reads as changed");
    const ready = readyToFile(log, filing, requiredReviews(work), today);
    assert.deepEqual(ready.map((c) => c.caseId), [log.at(-1)!.caseId]);
    // Pace exactly as Today and Log compute it (no targets in the scene).
    assert.equal(prefs.role, "resident");
    assert.equal(prefs.trainingAsked, true);
    assert.equal(prefs.demoSeen, true);
    assert.equal(prefs.homeSite, "Main OR");
    assert.deepEqual({ start: prefs.residencyStart, years: Number(prefs.residencyYears) }, demoResidency(today));
    const rows = paceRows(applyTargets(deriveRequirements([], log), {}), demoResidency(today), today);
    const behind = rows.filter((r) => r.status === "behind");
    assert.equal(behind.length, 2, `${today}: ${behind.map((r) => r.ruleId).join(", ")}`);
    assert.deepEqual(behind.map((r) => r.ruleId).sort(), [...DEMO_BEHIND].sort());
    // The workspace's lap chole is tomorrow, with its setup checklist, and is Today's hero.
    assert.equal(work.length, 1);
    assert.equal(work[0].id, DEMO_LAP_CHOLE_ID);
    assert.ok(work[0].checklist.length > 0);
    assert.deepEqual(caseProblems(work[0].draft), []);
    assert.ok(!log.some((c) => c.caseId === work[0].draft.caseId));
    const view = todayView({ work, log, filing, today, acgme: true });
    assert.equal(view.hero?.title, "Lap chole");
    assert.equal(view.hero?.when, "Tomorrow");
    assert.equal(view.more.length, 0, "nothing to finish");
  }
});

test("empty (C2.4): the demo resident, first run answered, with nothing planned, logged or filed", () => {
  for (const today of DAYS) {
    const s = scene("empty", today);
    const demo = scene("demo", today);
    assert.deepEqual(Object.keys(s).sort(), Object.keys(demo).sort(), "the same stores as the demo, so none keeps its cases");
    for (const key of Object.keys(s)) assert.ok(validate(key)(data(s, key)), `${today} ${key}`);
    assert.equal(s[SCENE_KEYS.preferences], demo[SCENE_KEYS.preferences]);
    assert.deepEqual([data(s, SCENE_KEYS.cases), data(s, SCENE_KEYS.workspace), data(s, SCENE_KEYS.filing)], [[], [], {}]);
    const view = todayView({ work: [], log: [], filing: {}, today, acgme: true });
    assert.equal(view.hero, undefined, "Today draws its empty line");
  }
});

test("v1: only the v1.0.0 key, in the shape the app's own migration reads", () => {
  const s = scene("v1", "2026-12-17");
  assert.deepEqual(Object.keys(s), [SCENE_KEYS.legacy]);
  assert.ok(!(("gas:cases:v1") in s), "no gas:cases:v1, so caseStore's migrate runs");
  const raw = JSON.parse(s[SCENE_KEYS.legacy]);
  assert.ok(Array.isArray(raw) && raw.length > 0);
  for (const c of raw)
    assert.deepEqual(Object.keys(c).sort(), [
      "acgmeCategory",
      "anesthesiaType",
      "asaClass",
      "date",
      "id",
      "isEmergency",
      "notes",
      "patientAge",
      "procedureType",
      "procedures",
    ]);
  const migrated = migrateCases(s[SCENE_KEYS.legacy]);
  assert.equal(migrated.length, raw.length);
  assert.ok(isCases(migrated));
  assert.ok(migrated.every((c) => c.legacy === true));
  assert.equal(migrated[0].note, V1_NOTE);
});

test("no identifier in any text a scene holds (D-07)", () => {
  const texts: string[] = [];
  for (const today of DAYS) {
    const s = scene("demo", today);
    for (const c of data<AcgmeCase[]>(s, SCENE_KEYS.cases)) texts.push(c.site, c.attending, c.procedure ?? "", c.note ?? "");
    for (const f of Object.values(data<Record<string, FilingState>>(s, SCENE_KEYS.filing)))
      if (f.status === "filed") texts.push(f.acgmeCaseNumber);
    for (const w of data<GasCase[]>(s, SCENE_KEYS.workspace)) {
      texts.push(w.draft.site, w.draft.attending, w.draft.procedure ?? "", ...w.history.map((h) => h.added));
      texts.push(...w.checklist.map((i) => i.text));
    }
    texts.push(data<{ homeSite: string }>(s, SCENE_KEYS.preferences).homeSite);
    for (const c of JSON.parse(scene("v1", today)[SCENE_KEYS.legacy]))
      texts.push(c.procedureType, c.acgmeCategory, c.anesthesiaType, c.notes, ...c.procedures);
  }
  const found = [...new Set(texts)].flatMap((t) => findIdentifiers(t).map((f) => `${f.type}: ${t}`));
  assert.deepEqual(found, []);
});
