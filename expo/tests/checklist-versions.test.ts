/** S-047 (packet 029 §2): checklist versions. Synthetic data only; Gas's curated setups are read, never changed (D-44). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { source } from "./helpers/source";
import {
  CaseChecklist,
  checklistFor,
  curatedChecklists,
} from "../content/caseChecklists";
import {
  contentHash,
  fromCaseChecklist,
  isMyChecklists,
  MyChecklist,
  newChecklist,
  partOfCaseChecklist,
  snapshotOf,
  toggleItem,
} from "../content/myChecklists";
import {
  caseListIds,
  family,
  keepAllMine,
  keepMine,
  newVersion,
  phasesFromCase,
  pickVersion,
  roots,
  saveCaseAsList,
  saveCaseAsVersion,
  setTags,
  setupChanged,
  setupChanges,
  tagLine,
  takeChange,
} from "../content/checklistVersions";
import {
  addChecklist,
  addMyChecklist,
  addPersonalItem,
  newCase,
} from "../content/caseWorkspace";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { readBackup, workspaceJson } from "../content/workspaceBackup";

const now = new Date("2026-12-15T12:00:00Z");
const later = new Date("2026-12-16T12:00:00Z");
const curated = curatedChecklists[0];
const texts = (l: MyChecklist) =>
  l.phases.map((p) => [p.phase, ...p.items.map((i) => i.text)]);

/** A synthetic "Gas update" of a setup: one line rewritten, one removed, one added. The original is not touched. */
function updated(c: CaseChecklist): CaseChecklist {
  const copy: CaseChecklist = JSON.parse(JSON.stringify(c));
  const p0 = copy.phases[0];
  p0.items[0] = { ...p0.items[0], text: "SYNTHETIC rewritten first line" };
  p0.items.splice(1, 1);
  copy.phases[1].items.push({ text: "SYNTHETIC new line", sources: [] });
  return copy;
}

const caseFor = (attending: string, site: string) =>
  newCase(
    "case-v",
    draftFromTemplate(
      starterTemplates.find((t) => t.id === "gi-mac")!,
      {
        today: "2026-12-15",
        yearInProgram: 2,
        site,
        attending,
      },
    ),
    "name",
    "synthetic",
    now,
  );

test("a copy remembers its setup's texts and hash; the hash is stable and changes with the content", () => {
  const l = fromCaseChecklist(curated, "Mine", "my-1", now);
  assert.equal(l.base!.hash, snapshotOf(curated).hash);
  assert.equal(l.base!.hash, snapshotOf(checklistFor(curated.setupId)!).hash);
  assert.match(l.base!.hash, /^[0-9a-f]{8}$/);
  assert.notEqual(snapshotOf(updated(curated)).hash, l.base!.hash);
  assert.equal(contentHash([]), contentHash([]));
  assert.ok(isMyChecklists([l]));
  assert.equal(setupChanged(l, curated), false);
  assert.deepEqual(setupChanges(l, curated), []);
});

test("a copy in part keeps the whole setup as its base, so unticked lines are not shown as Gas changes", () => {
  const p0 = curated.phases[0];
  const part = partOfCaseChecklist(curated, [`${p0.phase}|0`]);
  const l = fromCaseChecklist(part, "Part", "my-p", now, curated);
  assert.equal(l.base!.hash, snapshotOf(curated).hash);
  assert.deepEqual(setupChanges(l, curated), []);
});

test("a changed Gas setup shows a diff and never changes the resident's list until they take a line", () => {
  const l = toggleItem(
    fromCaseChecklist(curated, "Mine", "my-1", now),
    0,
    2,
    now,
  );
  const before = JSON.stringify(l);
  const gas = updated(curated);
  assert.equal(setupChanged(l, gas), true);
  const ch = setupChanges(l, gas);
  assert.deepEqual(
    ch.map((c) => [
      c.kind,
      c.text.startsWith("SYNTHETIC") ? c.text : "orig",
      c.inList,
    ]),
    [
      ["removed", "orig", true],
      ["removed", "orig", true],
      ["added", "SYNTHETIC rewritten first line", false],
      ["added", "SYNTHETIC new line", false],
    ],
  );
  assert.equal(JSON.stringify(l), before, "computing the diff changes nothing");
  // Take the new line: it lands at the end of its phase; nothing else moves; ticks kept.
  const added = ch.find((c) => c.text === "SYNTHETIC new line")!;
  const t = takeChange(l, added, gas, later);
  assert.equal(texts(t)[1].at(-1), "SYNTHETIC new line");
  assert.equal(t.phases[0].items[2].done, true, "tick kept");
  assert.equal(
    setupChanges(t, gas).length,
    3,
    "the taken line is not offered again",
  );
  // Keep mine for a removed line: the line stays in the list, and is not offered again.
  const removed = setupChanges(t, gas).find((c) => c.kind === "removed")!;
  const k = keepMine(t, removed, gas, later);
  assert.deepEqual(texts(k), texts(t));
  assert.equal(setupChanges(k, gas).length, 2);
  // Take the other removed line: it comes out of the list.
  const r2 = setupChanges(k, gas).find((c) => c.kind === "removed")!;
  const k2 = takeChange(k, r2, gas, later);
  assert.ok(!texts(k2).flat().includes(r2.text));
  // Take the rewritten line: first in Gas's phase, so first in the resident's.
  const last = setupChanges(k2, gas)[0];
  const done = takeChange(k2, last, gas, later);
  assert.equal(done.phases[0].items[0].text, "SYNTHETIC rewritten first line");
  assert.deepEqual(setupChanges(done, gas), []);
  assert.equal(
    setupChanged(done, gas),
    false,
    "up to date: the base now matches Gas",
  );
  assert.equal(done.base!.hash, snapshotOf(gas).hash);
  assert.ok(isMyChecklists([done]));
  // Gas's own setup content is unchanged by all of this (D-44).
  assert.equal(
    JSON.stringify(checklistFor(curated.setupId)),
    JSON.stringify(curated),
  );
});

test("keep all mine settles every change without touching the list; lists with no base never show a diff", () => {
  const l = fromCaseChecklist(curated, "Mine", "my-1", now);
  const gas = updated(curated);
  const k = keepAllMine(l, gas, later);
  assert.deepEqual(texts(k), texts(l));
  assert.deepEqual(setupChanges(k, gas), []);
  const old: MyChecklist = { ...l };
  delete old.base;
  assert.deepEqual(setupChanges(old, gas), []);
  assert.equal(
    takeChange(
      old,
      { kind: "added", phase: "x", text: "y", inList: false },
      gas,
      later,
    ),
    old,
  );
});

test("a line the resident already has is not added twice when taken", () => {
  const gas = updated(curated);
  const l = fromCaseChecklist(curated, "Mine", "my-1", now);
  const withIt: MyChecklist = {
    ...l,
    phases: [
      { phase: "Mine", items: [{ text: "SYNTHETIC new line", done: false }] },
      ...l.phases,
    ],
  };
  const ch = setupChanges(withIt, gas).find(
    (c) => c.text === "SYNTHETIC new line",
  )!;
  const t = takeChange(withIt, ch, gas, later);
  assert.equal(
    texts(t)
      .flat()
      .filter((x) => x === "SYNTHETIC new line").length,
    1,
  );
});

test("versions: tagged per attending or site, linked to the list, picked to match the case", () => {
  const base = newChecklist(
    "Lap chole",
    "Before:\nSuction on\nWarmer",
    "my-1",
    now,
  ).list;
  const lists = [base];
  const a = newVersion(
    lists,
    base,
    { attending: "Dr Test" },
    ["Dr Test"],
    "my-2",
    now,
  ).list!;
  assert.equal(a.versionOf, "my-1");
  assert.equal(a.attending, "Dr Test");
  assert.equal(a.title, "Lap chole · Dr Test");
  assert.deepEqual(texts(a), texts(base));
  lists.push(a);
  const s = newVersion(lists, a, { site: "Main OR" }, [], "my-3", now).list!;
  assert.equal(
    s.versionOf,
    "my-1",
    "a version of a version belongs to the list",
  );
  lists.push(s);
  assert.deepEqual(
    family(lists, s).map((l) => l.id),
    ["my-1", "my-2", "my-3"],
  );
  assert.deepEqual(
    roots(lists).map((l) => l.id),
    ["my-1"],
  );
  assert.equal(tagLine(s), "Main OR");
  assert.deepEqual(
    pickVersion(lists, base, { attending: "dr test", site: "" }),
    { list: a, why: "attending" },
  );
  assert.deepEqual(
    pickVersion(lists, base, { attending: "Dr Other", site: "main or" }),
    { list: s, why: "site" },
  );
  assert.deepEqual(pickVersion(lists, a, { attending: "", site: "" }), {
    list: base,
    why: "default",
  });
  assert.ok(isMyChecklists(lists));
  assert.ok(!isMyChecklists([{ ...a, versionOf: 3 }]));
  assert.ok(!isMyChecklists([{ ...a, attending: {} }]));
  assert.ok(!isMyChecklists([{ ...a, site: 1 }]));
  assert.ok(!isMyChecklists([{ ...base, base: { hash: 1, phases: [] } }]));
  assert.ok(
    !isMyChecklists([
      { ...base, base: { hash: "x", phases: [{ phase: "p", items: [2] }] } },
    ]),
  );
});

test("version tags are de-identified: record numbers and patient names go; a titled staff name stays", () => {
  const base = newChecklist("Lap chole", "Suction on", "my-1", now).list;
  const r = newVersion(
    [base],
    base,
    { attending: "Dr Quill MRN 4482913" },
    [],
    "my-2",
    now,
  );
  assert.ok(r.removed.length > 0);
  assert.doesNotMatch(JSON.stringify(r.list), /4482913/);
  assert.equal(
    r.list!.attending,
    "Dr Quill",
    "the attending field is a staff field, as on the case",
  );
  const patient = newVersion(
    [base],
    base,
    { attending: "Ms. Quill" },
    [],
    "my-2",
    now,
  );
  assert.equal(
    patient.list,
    null,
    "a patient-titled name is removed, leaving no tag",
  );
  assert.ok(patient.removed.length > 0);
  const site = newVersion(
    [base],
    base,
    { site: "Ms. Quill 03/14/1961 Main OR" },
    [],
    "my-2",
    now,
  );
  assert.doesNotMatch(JSON.stringify(site.list), /Quill|1961/);
  assert.match(site.list!.site!, /Main OR/);
  const kept = newVersion(
    [base],
    base,
    { attending: "Dr Quill" },
    [],
    "my-2",
    now,
  );
  assert.equal(kept.list!.attending, "Dr Quill");
  assert.equal(
    newVersion([base], base, { attending: " ", site: "" }, [], "my-2", now)
      .list,
    null,
  );
  const t = setTags(
    base,
    { attending: "", site: "Synthetic site MRN 7731044" },
    [],
    now,
  );
  assert.doesNotMatch(JSON.stringify(t.list), /7731044/);
  assert.equal(t.list.attending, undefined);
  assert.equal(
    setTags(t.list, { attending: "", site: "" }, [], now).list.site,
    undefined,
  );
});

test("save as mine: the case's checklist becomes a new list, ticks dropped, suggestions left out", () => {
  let c = caseFor("Dr Test", "Synthetic General");
  c = addChecklist(c, curated, "Cesarean", now).case;
  c = addPersonalItem(c, "Synthetic own line", ["Dr Test"], now).case;
  c = {
    ...c,
    checklist: c.checklist.map((i, k) => (k === 0 ? { ...i, done: true } : i)),
  };
  c = {
    ...c,
    checklist: [
      ...c.checklist,
      {
        text: "A suggestion",
        done: false,
        from: "plan",
        phase: "Your plan",
        suggested: true,
      },
    ],
  };
  const r = saveCaseAsList(
    c,
    "My cesarean",
    ["Dr Test"],
    "my-9",
    now,
    checklistFor,
  );
  const l = r.list!;
  assert.equal(l.title, "My cesarean");
  assert.equal(l.from, curated.setupId, "a case with one setup remembers it");
  assert.equal(l.base!.hash, snapshotOf(curated).hash);
  assert.ok(l.phases.every((p) => p.items.every((i) => !i.done)));
  assert.ok(!JSON.stringify(l).includes("A suggestion"));
  assert.ok(texts(l).some((p) => p.includes("Synthetic own line")));
  assert.equal(
    l.phases.reduce((n, p) => n + p.items.length, 0),
    c.checklist.length - 1,
  );
  assert.ok(isMyChecklists([l]));
  assert.equal(
    saveCaseAsList(caseFor("", ""), "", [], "my-x", now, checklistFor).list,
    null,
    "empty case: nothing",
  );
});

test("save as mine re-cleans the resident's own text (D-07)", () => {
  let c = caseFor("Dr Test", "Synthetic General");
  c = {
    ...c,
    checklist: [
      {
        text: "Call Ms. Quill MRN 4482913",
        done: false,
        from: "mine",
        phase: "My items",
        source: "mine",
      },
    ],
  };
  const r = phasesFromCase(c, ["Dr Test"]);
  assert.ok(r.removed.length > 0);
  assert.doesNotMatch(JSON.stringify(r.phases), /4482913|Quill/);
});

test("save as mine as a new version of the list the case came from, tagged with the case's attending", () => {
  const base = newChecklist(
    "Lap chole",
    "Before:\nSuction on\nWarmer",
    "my-1",
    now,
  ).list;
  let c = caseFor("Dr Test", "Synthetic General");
  c = addMyChecklist(c, base, now).case;
  c = addPersonalItem(c, "Synthetic extra", ["Dr Test"], now).case;
  assert.deepEqual(caseListIds(c), ["my-1"]);
  const v = saveCaseAsVersion(
    [base],
    c,
    { attending: c.draft.attending },
    ["Dr Test"],
    "my-2",
    now,
  ).list!;
  assert.equal(v.versionOf, "my-1");
  assert.equal(v.attending, "Dr Test");
  assert.ok(texts(v).flat().includes("Synthetic extra"));
  assert.equal(
    JSON.stringify(base),
    JSON.stringify(
      newChecklist("Lap chole", "Before:\nSuction on\nWarmer", "my-1", now)
        .list,
    ),
    "the list is unchanged",
  );
  assert.equal(
    saveCaseAsVersion(
      [base],
      caseFor("", ""),
      { attending: "x" },
      [],
      "my-3",
      now,
    ).list,
    null,
  );
});

test("backup and restore keep versions, tags and the setup base", () => {
  const l = fromCaseChecklist(curated, "Mine", "my-1", now);
  const v = newVersion(
    [l],
    l,
    { attending: "Dr Test", site: "Main OR" },
    ["Dr Test"],
    "my-2",
    now,
  ).list!;
  const back = readBackup(workspaceJson([], [l, v], [], now));
  assert.equal(back.kind, "workspace");
  if (back.kind === "workspace") assert.deepEqual(back.checklists, [l, v]);
});

test("screens: Gas update diff, versions and Save as mine are offered with labels that start with the visible words", () => {
  const screen = readFileSync(
    join(__dirname, "..", "app", "my-checklists", "[id].tsx"),
    "utf8",
  );
  assert.match(screen, /<GasUpdates list=\{list\} \/>/);
  assert.match(screen, /<ListVersions key=\{list\.id\} list=\{list\} \/>/);
  const one = readFileSync(
    join(__dirname, "..", "features", "ChecklistVersions.tsx"),
    "utf8",
  );
  assert.match(one, /Gas updated this setup: see what changed/);
  assert.match(one, /title="Take this line"\s+label=\{`Take this line: /);
  assert.match(one, /title="Keep mine"\s+label=\{`Keep mine: /);
  assert.match(
    one,
    /title="Remove it from mine"\s+label=\{`Remove it from mine: /,
  );
  assert.match(one, /title="Make version"/);
  assert.match(one, /title="Save tags"/);
  const sec = readFileSync(
    join(__dirname, "..", "features", "case", "SaveAsMine.tsx"),
    "utf8",
  );
  assert.match(sec, /title="Save as mine"/);
  assert.match(sec, /saveCaseAsList\(/);
  assert.match(sec, /saveCaseAsVersion\(/);
  const page = source("case");
  assert.match(page, /pickVersion\(/);
  assert.match(page, /<SaveAsMine /);
  const setup = readFileSync(
    join(__dirname, "..", "features", "CaseChecklist.tsx"),
    "utf8",
  );
  assert.match(
    setup,
    /partOfCaseChecklist\(list, done\),\s+`\$\{title\} \(part\)`,\s+id,\s+new Date\(\),\s+list,/,
  );
});
