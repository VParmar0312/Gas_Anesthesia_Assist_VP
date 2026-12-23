/** W-16, D-35a: backups that restore by merging, never overwriting (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mergeById,
  mergePrefs,
  readBackup,
  workspaceJson,
} from "../content/workspaceBackup";
import { startFromText } from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";
import { parseChecklistText } from "../content/myChecklists";
import { savePref } from "../content/attendingPrefs";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const now = new Date("2026-12-07T18:00:00Z");
const mk = (text: string, id: string) =>
  startFromText(
    text,
    "2026-12-08",
    { yearInProgram: 1, site: "Main OR" },
    [],
    id,
    now,
    checklistFor,
    (s) => s,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;

test("a plans-and-checklists backup round-trips and merges without overwriting", () => {
  const a = mk("lap chole", "case-a");
  const b = mk("repeat C-section", "case-b");
  const list = parseChecklistText(
    "Room:\nSuction on",
    "Mine",
    "my-1",
    now,
  ).list;
  const prefs = savePref([], "Okafor", "Sux for RSI", [], now).all;
  const back = readBackup(workspaceJson([a, b], [list], prefs, now));
  assert.equal(back.kind, "workspace");
  if (back.kind !== "workspace") return;
  assert.equal(back.cases.length, 2);
  // The phone already has case-a, ticked; the backup's copy must not replace it.
  const ticked = {
    ...a,
    checklist: a.checklist.map((i, k) => (k === 0 ? { ...i, done: true } : i)),
  };
  const r = mergeById([ticked], back.cases, (c) => c.id);
  assert.equal(r.added, 1);
  assert.equal(r.kept, 1);
  assert.equal(r.merged[0].checklist[0].done, true);
  const p = mergePrefs(
    savePref([], "okafor", "Art line before induction", [], now).all,
    back.prefs,
  );
  assert.equal(p.added, 1);
  assert.deepEqual(p.merged[0].items, [
    "Art line before induction",
    "Sux for RSI",
  ]);
  assert.equal(mergePrefs(p.merged, back.prefs).added, 0);
});

test("the case log backup that Log → Export writes can be restored", () => {
  const t = starterTemplates[1];
  const c = draftFromTemplate(
    t,
    {
      today: "2026-12-08",
      yearInProgram: 2,
      site: "Main OR",
      attending: "Okafor",
    },
    () => 0.2,
  );
  const back = readBackup(acgmeCasesJson([c], now));
  assert.equal(back.kind, "acgme");
  if (back.kind !== "acgme") return;
  assert.equal(back.cases[0].caseId, c.caseId);
  assert.equal(mergeById([c], back.cases, (x) => x.caseId).added, 0);
});

test("damaged or foreign files are refused whole, with a plain reason", () => {
  assert.throws(() => readBackup("not json"), /not JSON/);
  assert.throws(
    () => readBackup('{"format":"other","version":1}'),
    /Unsupported/,
  );
  const bad = JSON.parse(workspaceJson([mk("lap chole", "x")], [], [], now));
  bad.cases[0].status = "lost";
  assert.throws(
    () => readBackup(JSON.stringify(bad)),
    /cases in this backup are damaged/,
  );
  assert.throws(
    () =>
      readBackup(
        JSON.stringify({
          format: "gas-acgme-cases",
          version: 1,
          cases: [{ caseId: 1 }],
        }),
      ),
    /case log in this backup is damaged/,
  );
});

test("W-07: drug sets travel in the workspace backup; an old backup without them still restores", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  const set = {
    id: "s1",
    name: "My RSI",
    section: "induction" as const,
    chips: ["Propofol", "Rocuronium"],
    updatedAt: now.toISOString(),
  };
  const back = readBackup(workspaceJson([], [], [], now, [set]));
  assert.equal(back.kind, "workspace");
  if (back.kind === "workspace") assert.deepEqual(back.drugSets, [set]);
  const old = JSON.parse(workspaceJson([], [], [], now));
  delete old.drugSets;
  const r = readBackup(JSON.stringify(old));
  if (r.kind === "workspace") assert.deepEqual(r.drugSets, []);
  const bad = JSON.parse(workspaceJson([], [], [], now, [set]));
  bad.drugSets[0].section = "nope";
  assert.throws(() => readBackup(JSON.stringify(bad)), /drug sets/);
});

test("W-07: plan templates travel in the workspace backup", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  const tpl = {
    id: "t1",
    name: "Lap chole",
    chips: { induction: ["Propofol"] },
    notes: { intro: "Lap chole" },
    updatedAt: now.toISOString(),
  };
  const back = readBackup(workspaceJson([], [], [], now, [], [tpl]));
  if (back.kind === "workspace") assert.deepEqual(back.planTemplates, [tpl]);
  const bad = JSON.parse(workspaceJson([], [], [], now, [], [tpl]));
  bad.planTemplates[0].chips = { nope: ["x"] };
  assert.throws(() => readBackup(JSON.stringify(bad)), /plan templates/);
});

test("W-07: phrases travel in the workspace backup", () => {
  const now = new Date("2026-12-07T12:00:00Z");
  const ph = {
    id: "p1",
    key: "rsi",
    text: "Suction on",
    updatedAt: now.toISOString(),
  };
  const back = readBackup(workspaceJson([], [], [], now, [], [], [ph]));
  if (back.kind === "workspace") assert.deepEqual(back.phrases, [ph]);
  const bad = JSON.parse(workspaceJson([], [], [], now, [], [], [ph]));
  bad.phrases[0].key = "Not A Key";
  assert.throws(() => readBackup(JSON.stringify(bad)), /phrases/);
});
