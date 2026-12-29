/** S-359: a name and its ACGME spelling open the same notes and checklists. Synthetic data. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readBoard } from "../content/acgme/board";
import { boardStaff, knownValues } from "../content/acgme/quickLog";
import { acgmeWord, isPairs, remember, sameName, type Pair } from "../content/acgme/spelling";
import { isAttendingPrefs, prefsFor, prefsToAdd, savePref, type AttendingPrefs } from "../content/attendingPrefs";
import { itemBasis } from "../content/caseBasis";
import { casePrep } from "../content/casePrep";
import { addAttendingPrefs, newCase } from "../content/caseWorkspace";
import { newVersion, pickVersion } from "../content/checklistVersions";
import { isMyChecklists, newChecklist, type MyChecklist } from "../content/myChecklists";
import { takeSpelling } from "../services/workspaceLog";
import { Store } from "../services/store";
import { launch, later, oldPhone, page, row } from "./helpers/cases";

const now = new Date("2026-12-01T09:00:00Z");
const OLD = "Dr Smith", NEW = "Smith, John";
const pair: Pair = { field: "attending", gas: OLD, acgme: NEW };
const site: Pair = { field: "site", gas: "Main OR", acgme: "Main Operating Room" };
const at = (attending: string) => newCase("c1", row("G-AAAAA", "2026-12-01", { attending }), "name", "synthetic", now);

test("S-359: preferences under the old name open for ACGME's spelling with the pair, and not without it", () => {
  const all = savePref([], OLD, "Art line before induction", [], now).all;
  const was = JSON.stringify(all);
  assert.equal(prefsFor(all, NEW), undefined);
  assert.equal(prefsFor(all, NEW, [{ ...pair, field: "site" }]), undefined);
  assert.deepEqual(prefsFor(all, NEW, [pair])?.items, ["Art line before induction"]);
  assert.equal(prefsFor(all, NEW, [pair])?.name, NEW);
  assert.equal(prefsFor(all, OLD, [pair]), all[0]);
  const both = savePref(all, NEW, "Sux for RSI", [], now).all;
  assert.equal(both[0], all[0]);
  for (const n of [OLD, NEW]) assert.deepEqual(prefsFor(both, n, [pair])!.items.toSorted(), ["Art line before induction", "Sux for RSI"]);
  assert.deepEqual(prefsFor(both, NEW)!.items, ["Sux for RSI"], "Forget");
  assert.equal(JSON.stringify(all), was);
  // added before the word was taken: still on the case, one name on the page
  const c = addAttendingPrefs(at(OLD), all[0], now).case;
  const d = { ...c, draft: { ...c.draft, attending: NEW } };
  const line = casePrep(d, all, [pair]).find((l) => l.id === "attending")!;
  assert.deepEqual([line.done, line.label], [true, `${NEW}'s preferences`]);
  assert.equal(casePrep(d, all).find((l) => l.id === "attending"), undefined);
  assert.equal(itemBasis(d, d.checklist[0], [pair]), `${NEW}'s saved preferences`);
  assert.equal(itemBasis(d, { ...d.checklist[0], edited: true }, [pair]), `Edited by you · first from ${NEW}'s saved preferences`);
  assert.equal(itemBasis(d, d.checklist[0]), "dr smith's saved preferences");
});

test("S-359: a version under the old name or site is picked; the case's own spelling wins", () => {
  const base = newChecklist("Lap chole", "Suction on", "my-1", now).list;
  const a = newVersion([base], base, { attending: OLD }, [], "my-2", now).list!;
  const s = newVersion([base], base, { site: "Main OR" }, [], "my-3", now).list!;
  const lists = [base, a, s];
  const want = (attending: string, where: string, p?: Pair[]) => { const r = pickVersion(lists, base, { attending, site: where }, p); return [r.list.id, r.why]; };
  assert.deepEqual(want(NEW, ""), ["my-1", "default"]);
  assert.deepEqual(want(NEW, "", [pair]), ["my-2", "attending"]);
  assert.deepEqual(want("X", "Main Operating Room"), ["my-1", "default"]);
  assert.deepEqual(want("X", "Main Operating Room", [site]), ["my-3", "site"]);
  const theirs = { ...s, id: "my-5", attending: "Dr Other" };
  assert.equal(pickVersion([base, theirs], base, { attending: "X", site: "Main Operating Room" }, [site]).why, "default", "another attending's version");
  assert.deepEqual(want("", "", [pair, site]), ["my-1", "default"]);
  lists.push(newVersion(lists, base, { attending: NEW }, [NEW], "my-4", now).list!);
  assert.deepEqual(want(NEW, "", [pair]), ["my-4", "attending"]);
  assert.deepEqual(want(OLD, "", [pair]), ["my-2", "attending"]);
});

test("S-359: pickers list the person once", () => {
  const log = [row("G-A", "2026-12-01", { attending: NEW }), row("G-B", "2026-12-02", { attending: OLD }), row("G-C", "2026-12-03", { attending: "Attending C" })];
  assert.deepEqual(knownValues(log, "attending", [pair]), ["Attending C", NEW]);
  assert.deepEqual(knownValues(log, "attending"), ["Attending C", OLD, NEW]);
  assert.deepEqual(knownValues(log, "attending", [{ ...pair, field: "site" }]), ["Attending C", OLD, NEW]);
  assert.deepEqual(knownValues(log.slice(1), "attending", [pair]), ["Attending C", NEW]);
  assert.deepEqual(knownValues(log, "attending", [{ ...pair, acgme: `${NEW} ` }]), ["Attending C", NEW]);
  assert.ok(sameName([pair], "attending", " smith, john", "DR SMITH"));
  assert.ok(!sameName([pair], "attending", NEW, "Attending C"));
});

test("S-359: a pasted board still reads the old name of a pair, and that name's notes open", () => {
  for (const [gas, acgme] of [[OLD, NEW], ["Smith", NEW], ["Rivera", "Rivera, Ada"], ["Ada Rivera", "Rivera, Ada M"]]) {
    const p: Pair = { field: "attending", gas, acgme };
    const log = [row("G-A", "2026-12-01", { attending: acgme }), row("G-B", "2026-12-02", { attending: gas })];
    const all = savePref([], gas, "Art line before induction", [], now).all;
    for (const line of [`0730 OR 3 62M lap chole ${gas}`, `OR 3 ${gas} 62M lap chole`]) {
      const was = readBoard(line, [gas, acgme]).lines;
      assert.deepEqual([was.length, was[0].attending], [1, gas]);
      // log.slice(0, 1): the one case with the old name took ACGME's word, so only the pair still knows it
      for (const l of [log, log.slice(0, 1)]) {
        const read = readBoard(line, boardStaff(l, [p])).lines;
        assert.deepEqual(read, was, line);
        assert.deepEqual(prefsFor(all, read[0].attending, [p])?.items, ["Art line before induction"]);
      }
    }
  }
  const log = [row("G-A", "2026-12-01", { attending: OLD })];
  assert.deepEqual(boardStaff(log, [pair, site]), [OLD], "a site is no staff name; no repeats");
  assert.match(readFileSync(join(__dirname, "../app/board.tsx"), "utf8"), /readBoard\(pasted, boardStaff\(cases, pairs\)\)/);
});

test("S-359: a corrected pair replaces the wrong one in any letter case, so no other person's notes open", () => {
  const p = (gas: string, acgme: string): Pair => ({ field: "attending", gas, acgme });
  const JANE = "Smith, Jane";
  for (const [first, second] of [["SMITH", "Smith"], ["Smith ", "smith"]]) {
    const pairs = remember(remember([], p(first, NEW)), p(second, JANE));
    assert.deepEqual(pairs, [p(second, JANE)]);
    let all = savePref([], "Smith", "Old note", [], now).all;
    all = savePref(savePref(all, NEW, "John's note", [], now).all, JANE, "Jane's note", [], now).all;
    assert.deepEqual(prefsFor(all, NEW, pairs)?.items, ["John's note"]);
    assert.deepEqual(prefsFor(all, "Smith", pairs)?.items, ["Old note", "Jane's note"]);
    assert.equal(acgmeWord(pairs, "attending", "Smith"), JANE);
    assert.deepEqual(knownValues([row("G-A", "2026-12-01", { attending: "Smith" })], "attending", pairs), [JANE]);
  }
  assert.deepEqual(remember([p("Dr S", NEW)], p("J Smith", "SMITH, JOHN ")), [p("J Smith", "SMITH, JOHN ")]);
  assert.deepEqual(remember([p("Dr S", "Smith")], p("SMITH", NEW)), [p("SMITH", NEW)]);
  assert.equal(remember([p("SMITH", NEW)], { field: "site", gas: "Smith", acgme: "X" }).length, 2, "another field stays");
});

test("S-359: ACGME's word that was another person's Gas word starts clean, so no one opens John's notes", () => {
  const JANE = "Dr Jane", WORD = "Smith, J";
  for (const field of ["attending", "site"] as const) {
    const p = (gas: string, acgme: string): Pair => ({ field, gas, acgme });
    const pairs = remember(remember([], p(WORD, NEW)), p(JANE, "SMITH, J"));
    assert.deepEqual(pairs, [p(JANE, "SMITH, J")]);
    const log = [row("G-A", "2026-12-01", { [field]: WORD })];
    assert.deepEqual(knownValues(log, field, pairs), [WORD]);
    assert.ok(sameName(pairs, field, JANE, WORD) && !sameName(pairs, field, WORD, NEW));
  }
  const john = savePref([], NEW, "John's note", [], now).all;
  const pairs = remember(remember([], { ...pair, gas: WORD }), { ...pair, gas: JANE, acgme: WORD });
  for (const n of [WORD, JANE]) assert.equal(prefsFor(john, n, pairs), undefined, n);
  // every run of three pairs over four names: a word is in one pair at most
  const names = ["A", "b", "C", "d"];
  const every = names.flatMap((gas) => names.filter((x) => x !== gas).map((acgme): Pair => ({ field: "attending", gas, acgme: acgme.toUpperCase() })));
  for (const x of every) for (const y of every) for (const z of every) {
    const all = [x, y, z].reduce(remember, [] as Pair[]).flatMap((q) => [q.gas, q.acgme].map((w) => w.toLowerCase()));
    assert.equal(new Set(all).size, all.length, JSON.stringify([x, y, z]));
  }
});

test("S-359: notes under both spellings: the prep line is done, and Add goes, only when both lists are on the case", () => {
  const smith = savePref([], OLD, "Art line", [], now).all;
  const both = savePref(savePref(smith, NEW, "No ketamine", [], now).all, NEW, "ART LINE", [], now).all;
  const retag = (c: ReturnType<typeof at>, attending: string) => ({ ...c, draft: { ...c.draft, attending } });
  const line = (c: ReturnType<typeof at>, all = both) => { const l = casePrep(c, all, [pair]).find((x) => x.id === "attending")!; return [l.done, l.text]; };
  const add = (c: ReturnType<typeof at>, all = both) => prefsToAdd(all, c.draft.attending, c.checklist, [pair]).reduce((x, p) => addAttendingPrefs(x, p, now).case, c);
  const texts = (c: ReturnType<typeof at>) => c.checklist.map((i) => [i.text, i.source]);
  const ON = [true, `${NEW}'s preferences: on the checklist.`];
  // Dr Smith's list was added, then the resident took ACGME's word
  const before = retag(addAttendingPrefs(at(OLD), smith[0], now).case, NEW);
  assert.deepEqual(line(before), [false, `${NEW}'s preferences: 1 saved item, not added yet.`]);
  const after = add(before);
  assert.deepEqual(texts(after), [["Art line", "attending:dr smith"], ["No ketamine", "attending:smith, john"]]);
  assert.deepEqual(line(after), ON);
  // an item the resident rewrote is not offered again, as with one list
  for (const k of [0, 1]) assert.deepEqual(line({ ...after, checklist: after.checklist.map((i, n) => (n === k ? { ...i, text: "Mine", edited: true } : i)) }), ON);
  assert.deepEqual(prefsToAdd(both, NEW, after.checklist, [pair]), []);
  // the item both lists have was rewritten: only the other item is offered; typed by hand, that one is not
  const mine = { ...before, checklist: before.checklist.map((i) => ({ ...i, text: "Mine", edited: true })) };
  assert.deepEqual(prefsToAdd(both, NEW, mine.checklist, [pair]).map((p) => [p.name, p.items]), [[NEW, ["No ketamine"]]]);
  assert.deepEqual(line({ ...before, checklist: [...before.checklist, { ...before.checklist[0], text: "no ketamine", from: "mine", source: undefined }] }), ON);
  // nothing on the case yet: both lists, each item once
  assert.deepEqual(line(at(NEW)), [false, `${NEW}'s preferences: 2 saved items, not added yet.`]);
  assert.deepEqual(line(add(at(NEW))), ON);
  assert.deepEqual(line(add(retag(before, OLD))), [true, `${OLD}'s preferences: on the checklist.`]);
  // one stored list, under the other spelling
  assert.deepEqual(line(at(NEW), smith), [false, `${NEW}'s preferences: 1 saved item, not added yet.`]);
  assert.deepEqual(line(add(at(NEW), smith), smith), ON);
  // a name with no pair behaves as before: any one item from the list is enough
  const lone = savePref(smith, OLD, "Warm fluids", [], now).all;
  assert.deepEqual(prefsToAdd(lone, OLD, addAttendingPrefs(at(OLD), smith[0], now).case.checklist), []);
  assert.deepEqual(prefsToAdd(lone, OLD, [{ text: "Art line", source: "my:x" }]), lone, "typed by hand is not from the list");
});

test("S-359: every screen passes the remembered pairs", () => {
  for (const [f, name, n] of [["features/log/useKnownNames.ts", "knownValues", 2], ["app/case-plan.tsx", "prefsFor", 1], ["features/case/CasePage.tsx features/case/CasePrep.tsx", "(?:prefsFor|casePrep|prefsToAdd)", 3], ["features/case/AddToThisCase.tsx", "pickVersion", 1], ["features/CaseSections.tsx", "itemBasis", 2]] as const) {
    const calls = f.split(" ").map((x) => readFileSync(join(__dirname, "..", x), "utf8")).join("\n").match(new RegExp(`\\b${name}\\([^)]*\\)`, "g")) ?? [];
    assert.equal(calls.length, n, f);
    for (const c of calls) assert.match(c, /\bpairs\b/, `${f}: ${c}`);
  }
  assert.match(readFileSync(join(__dirname, "../features/case/CasePage.tsx"), "utf8"), /<CasePrep\s+c=\{c\}\s+prefs=\{prefs\}\s+pairs=\{pairs\}/);
  // T-C3.2, table procedure: what moved out of quickLogState.ts and WrapUp.tsx is read with them.
  for (const f of ["app/board.tsx", "features/LogFlow.tsx", "features/log/quickLogState.ts features/log/useQuickLogArrival.ts features/log/useTemplateOrder.ts", "features/log/QuickLogSheet.tsx", "features/log/WrapUp.tsx features/log/WrapUpRow.tsx", "features/review/FinishChips.tsx"]) {
    const s = f.split(" ").map((x) => readFileSync(join(__dirname, "..", x), "utf8")).join("\n");
    assert.match(s, /= useKnownNames\(/, f);
    assert.doesNotMatch(s, /knownValues/, f);
  }
});

test("S-359: after the tap the notes open, every older record is byte-identical, and Forget parts them", async () => {
  const other = row("G-OTHER", "2026-11-01", { attending: OLD });
  const a = await launch(await oldPhone({ pages: [page("p1", "G-LGGED")], log: [row("G-LGGED", "2026-12-01", { attending: OLD }), other], filing: {} }));
  const pairs = new Store<Pair[]>(a.storage, "gas:acgme-spellings:v1", [], isPairs);
  const prefs = new Store<AttendingPrefs[]>(a.storage, "gas:attending-prefs:v1", [], isAttendingPrefs);
  const lists = new Store<MyChecklist[]>(a.storage, "gas:my-checklists:v1", [], isMyChecklists);
  await Promise.all([pairs, prefs, lists].map((s) => s.load()));
  await prefs.update((v) => savePref(v, OLD, "Art line before induction", [], now).all);
  const base = newChecklist("Lap chole", "Suction on", "my-1", now).list;
  await lists.update(() => [base, newVersion([base], base, { attending: OLD }, [], "my-2", now).list!]);
  const stored = async () => [await prefs.raw(), await lists.raw(), JSON.stringify(a.lists().log[1])];
  const was = await stored();
  assert.equal(await takeSpelling(a.cases, pairs, a.lists().log[0], { field: "attending", value: NEW, pair }, () => false, later(1)), "remembered");
  const c = a.lists().log[0];
  const open = () => [prefsFor(prefs.snapshot().data, c.attending, pairs.snapshot().data)?.items.length, pickVersion(lists.snapshot().data, base, c, pairs.snapshot().data).list.id];
  assert.deepEqual(open(), [1, "my-2"]);
  assert.deepEqual(await stored(), was);
  await pairs.update(() => []);
  assert.deepEqual(open(), [undefined, "my-1"]);
});
