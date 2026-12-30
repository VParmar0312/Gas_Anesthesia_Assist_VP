/**
 * Session 4 pick-up review, D-51 (no value Gas suggested is logged unseen). Synthetic data only.
 * S-189: a case build also fills the airway, lines and monitoring (and the procedure) as suggestions; the wrap-up's
 * values line now shows each of them marked Suggested, on an include row and on a question card.
 * S-185: Today's and OR's batch buttons log only cases with no suggestion; the rest are left for a look.
 * S-190: the weekly chart speaks full day names.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCaseBuild, fromPlanned, isGasCases, suggestedFields, type GasCase } from "../content/caseWorkspace";
import type { MergedBuild } from "../content/ai/caseBuild";
import { planFromLines, parseBoard } from "../content/acgme/board";
import { checklistFor } from "../content/caseChecklists";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { logGroups } from "../content/caseNow";
import {
  wrapUpCards,
  wrapUpOpen,
  wrapUpPlan,
  wrapUpShownValues,
  wrapUpSuggestedHint,
  wrapUpValueText,
  wrapUpValuesSpoken,
} from "../features/log/wrapUpModel";
import { wrapUpExtra } from "../features/log/wrapUpValues";
import { wrapUpKeep } from "../features/log/wrapUpWrite";
import { batchCheckHref, batchKeep, batchSaid, batchSplit, batchTitle } from "../features/log/logBatch";
import { casesOver } from "../services/caseChange";
import { saveToLog } from "../services/workspaceLog";
import { Store, type KeyValue } from "../services/store";
import { fileText } from "./helpers/source";

const now = new Date("2026-12-10T22:00:00Z");
const today = "2026-12-10";
const flat = (s: string) => s.replace(/\s+/g, " ");

/** A board case for `day`, owing nothing but what the board line leaves out (synthetic). */
const boardCase = (line: string, day: string): GasCase => {
  const [planned] = planFromLines(parseBoard(line, []), day, { yearInProgram: 1, site: "Main OR" });
  return fromPlanned(planned, now);
};

/** A merged build whose model-made fields (from "suggested") are airway, lines and monitoring only. */
const build = (): MergedBuild => ({
  fields: {
    attending: { value: "Patel", evidence: "Dr. Patel", from: "rules" },
    airwayTechniques: { value: ["Oral ETT"], evidence: "ETT", from: "suggested" },
    vascularAccess: { value: ["Arterial line"], evidence: "art line", from: "suggested" },
    monitoring: { value: ["BIS"], evidence: "BIS", from: "suggested" },
  },
  setupIds: [],
  suggestedSetupIds: [],
  prepare: [],
  calculators: [],
  attendingPrefs: [],
  questions: [],
  conflicts: [],
});

const withBuild = (c: GasCase): GasCase => applyCaseBuild(c, build(), "plan", now, checklistFor, (id) => id).case;

test("S-189: the probe case's only suggestions are the airway, lines and monitoring", () => {
  const c = withBuild(boardCase("0730 Lap chole 45 yo F GA", today));
  assert.deepEqual([...suggestedFields(c)].sort(), ["airwayTechniques", "monitoring", "vascularAccess"]);
});

test("S-189: a wrap-up card shows every suggested airway, line and monitor, marked Suggested", () => {
  const c = withBuild(boardCase("0730 Lap chole 45 yo F GA", today));
  const [card] = wrapUpCards([c]);
  const extra = card.values.filter((v) => ["airwayTechniques", "vascularAccess", "monitoring"].includes(v.field));
  assert.deepEqual(
    extra.map((v) => [v.field, wrapUpValueText(v), !!v.suggested]),
    [
      ["airwayTechniques", "Airway: Oral ETT", true],
      ["vascularAccess", "Lines: Arterial line", true],
      ["monitoring", "Monitoring: BIS", true],
    ],
  );
  // The six confirmation fields come first, as before; the extras follow.
  assert.deepEqual(card.values.slice(-3), extra);
  assert.match(wrapUpValuesSpoken(card.values), /Lines, Arterial line, suggested/);
  // The include row's hint counts them; a case with no other suggestion still says the check logs them.
  assert.equal(wrapUpSuggestedHint(card.values, false), " Check logs 3 suggestions.");
  assert.equal(wrapUpSuggestedHint(card.values, true), " 3 suggestions included.");
  // A question card shows the values line once any value is suggested, the extras included.
  const shown = wrapUpShownValues(c);
  assert.ok(shown.length > 3, "the line turns on");
  assert.deepEqual(
    shown.filter((v) => v.suggested).map((v) => wrapUpValueText(v)),
    ["Airway: Oral ETT", "Lines: Arterial line", "Monitoring: BIS"],
  );
});

test("S-189 fix pass: the confirmation fields are one set, each extra row its own labelled set", () => {
  const c = withBuild(boardCase("0730 Lap chole 45 yo F GA", today));
  const values = wrapUpCards([c])[0].values;
  assert.deepEqual(values.filter(wrapUpExtra).map((v) => v.field), ["airwayTechniques", "vascularAccess", "monitoring"]);
  assert.ok(values.filter((v) => !wrapUpExtra(v)).every((v) => !/: /.test(wrapUpValueText(v))), "bare values");
});

test("S-189 fix pass 2: no wrapped values line starts or ends with a separator", () => {
  // A line breaks only between items (each value whole with its mark), so a separator inside an item hangs at a wrapped
  // line's end ("ASA 2 ·", fix pass 2). Every item is its value text and mark only; sets are spaced by a 12 pt gap.
  const c = withBuild(boardCase("0730 Lap chole 45 yo F GA", today));
  assert.ok(wrapUpCards([c])[0].values.every((v) => !/·/.test(wrapUpValueText(v))), "no separator in a value's text");
  const body = flat(fileText("features/log/IncludeValues.tsx"));
  const view = body.slice(body.indexOf("export function IncludeValues"), body.indexOf("export function withValues"));
  assert.doesNotMatch(view, /·/, "no separator character drawn on any values line");
  assert.equal(view.match(/<Txt\b/g)?.length, 1, "an item draws one text, its value, and no separator Txt");
  assert.match(view, /\{sets\.map\(\(set\) => \( <View key=\{set\[0\]\.field\} style=\{\{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12 \}\}>/);
});

test("S-189: a suggested procedure is shown and marked; a value the resident set is not an extra row", () => {
  const base = boardCase("0730 Lap chole 45 yo F GA", today);
  const blankProcedure = { ...base, draft: { ...base.draft, procedure: "" } as AcgmeCase };
  const m = build();
  m.fields = { ...m.fields, procedure: { value: "Laparoscopic cholecystectomy", evidence: "lap chole", from: "suggested" } };
  const c = applyCaseBuild(blankProcedure, m, "plan", now, checklistFor, (id) => id).case;
  const row = wrapUpCards([c])[0].values.find((v) => v.field === "procedure");
  assert.ok(row && row.suggested, "the procedure row is marked");
  assert.equal(wrapUpValueText(row), "Procedure: Laparoscopic cholecystectomy");
  // No suggestion at all: no extra row, and the values line stays off on a question card.
  const plain = boardCase("0730 Lap chole 45 yo F GA", today);
  assert.deepEqual(
    wrapUpCards([plain])[0].values.filter((v) =>
      ["procedure", "airwayTechniques", "vascularAccess", "monitoring"].includes(v.field),
    ),
    [],
  );
  assert.deepEqual(wrapUpShownValues(plain), []);
});

test("S-189: wrapUpKeep still drops a copy whose extra suggestion changed after the sheet was drawn", () => {
  const c = withBuild(boardCase("0730 Lap chole 45 yo F GA", today));
  const keep = wrapUpKeep([c]);
  assert.equal(keep(c), true);
  const changed = {
    ...c,
    draft: { ...c.draft, vascularAccess: ["Arterial line", "Central line"] } as AcgmeCase,
    history: [
      ...c.history,
      {
        at: now.toISOString(),
        input: "plan",
        added: "x",
        fields: [{ field: "vascularAccess", before: ["Arterial line"], after: ["Arterial line", "Central line"], suggested: true }],
      },
    ] as GasCase["history"],
  };
  assert.equal(keep(changed), false);
});

const memKv = (): KeyValue => {
  const disk = new Map<string, string>();
  return { getItem: async (k: string) => disk.get(k) ?? null, setItem: async (k: string, v: string) => void disk.set(k, v) };
};

test("S-185: batchSplit never puts a suggested case in the batch, today or earlier", () => {
  const yesterday = "2026-12-09";
  const cases = [
    boardCase("0730 Lap chole 45 yo F GA", today),
    withBuild(boardCase("0900 Hernia repair 60 yo M GA", today)),
    boardCase("0730 Knee arthroscopy 30 yo M GA", yesterday),
    withBuild(boardCase("1000 Thyroidectomy 50 yo F GA", yesterday)),
  ];
  const groups = logGroups(cases, today);
  assert.equal(groups.today.length, 2);
  assert.equal(groups.earlier.length, 2);
  for (const rows of [groups.today, groups.earlier]) {
    const split = batchSplit(rows);
    assert.equal(split.log.length, 1);
    assert.equal(split.check.length, 1);
    for (const c of split.log) assert.deepEqual(suggestedFields(c), []);
    for (const c of split.check) assert.ok(suggestedFields(c).length > 0);
  }
  // Every case suggested: nothing to log, and the check opens the wrap-up for a resident logging for ACGME (a new wrap
  // value each tap), or the case's own log sheet otherwise and for a case older than the wrap-up's seven days.
  const allSuggested = batchSplit([cases[1]]);
  assert.deepEqual(allSuggested.log, []);
  assert.deepEqual(batchCheckHref(allSuggested.check, cases, today, true, "7"), { pathname: "/log", params: { wrap: "7" } });
  assert.deepEqual(batchCheckHref(allSuggested.check, cases, today, false, "7"), {
    pathname: "/case/[id]",
    params: { id: cases[1].id, log: "1" },
  });
  const old = withBuild(boardCase("1000 Thyroidectomy 50 yo F GA", "2026-11-01"));
  assert.deepEqual(batchCheckHref([old], [...cases, old], today, true, "7").pathname, "/case/[id]");
  // The receipt counts both; with nothing to check it is the line it always was.
  assert.equal(batchSaid(3, 1, true), "Logged 3 · 1 to check. Check it in Wrap up on the Log tab.");
  assert.equal(batchSaid(2, 0, true), "Added 2 to your case log.");
  assert.equal(batchSaid(1, 1, false, 1), "Logged 1 · 1 to check · Finish later for 1. Check it on its case page before logging.");
});

test("S-185 fix pass: the title counts only what the tap logs, on one line; unchanged when nothing is suggested", () => {
  // Nothing suggested: the titles they always were (scripts/case-stage-audit.js pins "Log all of today.*Finish later for 2").
  assert.equal(batchTitle("today", 2, 2, 0, 2), "Log all of today's cases (2) · Finish later for 2");
  assert.equal(batchTitle("today", 3, 3, 0, 0), "Log all of today's cases (3)");
  assert.equal(batchTitle("earlier", 2, 2, 0, 1), "Log earlier cases (2) · Finish later for 1");
  // Some suggested: the count the tap logs, never "all" or the group's count, and Finish later goes to the receipt.
  assert.equal(batchTitle("today", 2, 1, 1, 1), "Log 1 of today's cases · 1 to check");
  assert.equal(batchTitle("earlier", 3, 2, 1, 0), "Log 2 earlier cases · 1 to check");
  assert.equal(batchTitle("earlier", 2, 1, 1, 0), "Log 1 earlier case · 1 to check");
  // All suggested: the check only.
  assert.equal(batchTitle("today", 2, 0, 2, 0), "Check today's cases (2)");
  assert.equal(batchTitle("earlier", 1, 0, 1, 0), "Check earlier cases (1)");
  // One line at SE default text size: the mixed title stays at or under the 36 characters "Log 1 of today's cases ·
  // 1 to check" takes (a three-clause title wrapped on SE and Pro Max).
  for (const [log, check] of [[1, 1], [9, 9]]) {
    const t = batchTitle("today", log + check, log, check, 1);
    assert.ok(t.length <= 36 && !/Finish later|all/.test(t), t);
  }
});

test("S-185: saveToLog with the batch's ids and keep never logs a suggested case, even one suggested after render", async () => {
  const workspace = new Store<GasCase[]>(memKv(), "workspace", [], isGasCases);
  const log = new Store<AcgmeCase[]>(memKv(), "log", [], isAcgmeCases);
  const plainA = boardCase("0730 Lap chole 45 yo F GA", today);
  const plainB = boardCase("0800 Appendectomy 25 yo M GA", today);
  const suggested = withBuild(boardCase("0900 Hernia repair 60 yo M GA", today));
  await workspace.update(() => [plainA, plainB, suggested]);
  const split = batchSplit(logGroups(workspace.snapshot().data, today).today);
  assert.deepEqual(split.check.map((c) => c.id), [suggested.id]);
  // A build lands on plainB after the button was drawn.
  await workspace.update((v) => v.map((c) => (c.id === plainB.id ? withBuild(c) : c)));
  const result = await saveToLog(casesOver({ pages: workspace, log }), split.log.map((c) => c.id), now, "finish-later", batchKeep);
  assert.deepEqual(result.left, [plainB.id]);
  const stored = workspace.snapshot().data;
  assert.ok(stored.find((c) => c.id === plainA.id)!.loggedAt, "the case with no suggestion is logged");
  assert.equal(stored.find((c) => c.id === plainB.id)!.loggedAt, undefined, "suggested after render: not logged");
  assert.equal(stored.find((c) => c.id === suggested.id)!.loggedAt, undefined, "suggested: not logged");
  // Both stay open in the wrap-up, where their suggested values are on screen.
  const open = wrapUpOpen(stored, today).map((c) => c.id);
  assert.ok(open.includes(plainB.id) && open.includes(suggested.id));
  assert.equal(wrapUpPlan(wrapUpOpen(stored, today), {}, now).log.length, 0, "and need the resident's check there");
});

test("S-185: LogTodayButton logs only the split's ids, with its keep, and opens the check when nothing is loggable", () => {
  const src = flat(fileText("features/log/LogTodayButton.tsx"));
  assert.match(src, /const split = batchSplit\(rows\);/);
  assert.match(src, /saveToLog\( caseRecords, split\.log\.map\(\(c\) => c\.id\), new Date\(\), incomplete \? "finish-later" : "ready", keep, maybeSent, \)/);
  assert.match(src, /const keep = \(c: GasCase\) => batchKeep\(c\) && !caseDeletes\.isPending\(c\.id\);/);
  assert.equal((src.match(/saveToLog\(/g) ?? []).length, 1, "one save, the split's");
  assert.doesNotMatch(src, /rows\.map\(\(c\) => c\.id\)/, "never every row of the group");
  assert.match(src, /if \(!split\.log\.length\) return \( <Button title=\{title\} subtle [\s\S]*?router\.push\(where\(\)\)/);
  assert.match(src, /const incomplete = split\.log\.filter\(\(c\) => owed\(c\)\.length\)\.length; const title = batchTitle\(group, rows\.length, split\.log\.length, split\.check\.length, incomplete\);/);
  // Fix pass (design review): one filled button at most. The check-only button and the earlier group's batch are the
  // outlined (subtle) variant; only today's loggable batch is filled.
  // S-086 (critic): the drawn title is batchParts' head and the spoken name the whole title (label); still only today's
  // loggable batch is filled.
  assert.match(src, /<AsyncButton title=\{parts\.head\} label=\{title\} subtle=\{group === "earlier"\}/);
  assert.match(src, /\{groups\.today\.length >= min \? batch\(groups\.today, "today"\) : null\} \{groups\.earlier\.length \? batch\(groups\.earlier, "earlier"\) : null\}/);
  // A Log tab already mounted opens its wrap-up again for a new wrap value (WrapUp.tsx).
  const wrap = flat(fileText("features/log/WrapUp.tsx"));
  // C3.6c (T-C3.6), table procedure: was a state that followed the parameter. Every arrival opens the holder (S-183 runs it).
  assert.match(wrap, /useWrapOpen\(start\);/);
});

test("S-190: the weekly chart speaks full day names; the drawn letters stay", () => {
  const review = flat(fileText("app/weekly-review.tsx"));
  assert.match(review, /const DAY_NAME = \["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"\];/);
  assert.match(review, /accessibilityLabel=\{r\.byDay \.map\(\(d, i\) => `\$\{DAY_NAME\[i\]\} \$\{d\.n\}`\) \.join\(", "\)\}/);
  assert.doesNotMatch(review, /`\$\{DAY\[i\]\} \$\{d\.n\}`/, "never the letter alone as the spoken name");
  assert.match(review, /\{DAY\[i\]\}/, "the drawn letter");
});
