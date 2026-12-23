/**
 * S-356: a logged case has one set of ACGME details. Cases whose page and log entry differ from before are brought
 * together at launch with no count changed and every replaced value in the case's history; after that an edit from any
 * screen is the same on all of them. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { currentFilings } from "../content/acgme/currentFilings";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { fieldMap as map, intendedValues } from "../content/acgme/fieldmap";
import { fingerprint, isSent, type FilingState } from "../content/acgme/filingStatus";
import { countsTowardProgress, deriveRequirements, progressLog } from "../content/cases";
import { answerAsk, confirmAsks, enrichFromPlan, givenCases, openRequiredAsks, owed, redoEvent, undoEvent, type GasCase } from "../content/caseWorkspace";
import { changeLogAnswer, savedFields, type LogField } from "../content/logQuestions";
import { joinAll } from "../content/oneSet";
import { recordNumber, type CaseLists } from "../content/storedCase";
import { rowOwes, toFinish } from "../content/todayCases";
import { weeklyReview } from "../content/weeklyReview";
import { finishPage, toFinishCases } from "../features/log/logListsModel";
import { finishWith } from "../features/log/toFinish";
import { receiveFilings } from "../services/filingRestore";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, addRows, answerLogged, confirmLogged, editCaseFields, editPages, finishLogged, saveToLog } from "../services/workspaceLog";
import { byWord, heldBy, launch, later, NOW, oldPhone, OLD_KEYS, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, button, DRAWN, nodes, press, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-22";
const A = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const label = (i: number) => "G-" + [0, 1, 2, 3, 4].map((k) => A[Math.floor(i / 32 ** k) % 32]).join("");
const day = (i: number) => new Date(Date.UTC(2026, 0, 1 + (i % 350))).toISOString().slice(0, 10);
const filedAs = (c: AcgmeCase, n: string): FilingState => ({
  status: "filed", acgmeCaseNumber: n, filedAt: NOW.toISOString(), mapVersion: map.version, fingerprint: fingerprint(intendedValues(c, map)),
});

type Values = Record<string, unknown>;
/** The details both copies hold; not what the row still owes, nor its link to the older log. */
const details = (c: AcgmeCase) => {
  const { reconcile: _, legacyId: _older, ...d } = c as AcgmeCase & Values;
  return JSON.stringify(Object.entries(d).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)));
};
/** An answer nobody gave is no detail: every screen shows its question, and Emergency only with a class. */
const shown = (c: AcgmeCase, p: GasCase) => {
  const given = givenCases([c], [p])[0] as ProcedureCase;
  return details(given.asa ? given : { ...given, emergency: false });
};
const pairs = (l: CaseLists) =>
  l.pages.flatMap((p) => {
    const r = p.loggedAt ? l.log.find((x) => x.caseId === p.draft.caseId) : undefined;
    return r ? [{ p, r }] : [];
  });
const allSame = (l: CaseLists, at: string) => {
  for (const { p, r } of pairs(l)) assert.equal(shown(p.draft, p), shown(r, p), `${at}: ${r.caseId}`);
};
const read = <T,>(data: T) => ({ data, loaded: true, error: null });
/** Every count and list a screen gives for these cases. */
function counts(l: CaseLists) {
  const progress = progressLog(l.log, read(l.pages), read(l.filing));
  return {
    progress: progress.filter(countsTowardProgress).map((c) => c.caseId),
    minimums: deriveRequirements([], progress).map((r) => `${r.id} ${r.completed}`),
    ready: readyToFile(l.log, l.filing, requiredReviews(l.pages), TODAY).map((c) => c.caseId),
    filing: JSON.stringify(currentFilings(l.log, l.filing)),
  };
}
/** One rule for what is still owed: the same cases on Today, the Log tab and Weekly review, none twice, none also ready to file. */
function oneList(l: CaseLists, at: string) {
  const labelOf = (f: { kind: string; id: string }) => (f.kind === "log" ? f.id : l.pages.find((p) => p.id === f.id)!.draft.caseId);
  const today = toFinish(l.pages, l.log, l.filing).map(labelOf).sort();
  assert.deepEqual(toFinishCases(l.log, l.pages, l.filing).map((c) => c.caseId).sort(), today, `${at}: Log`);
  assert.deepEqual(weeklyReview(l.log, l.pages, null, TODAY, l.filing).toFinish.map(labelOf).sort(), today, `${at}: Weekly review`);
  const ready = new Set(counts(l).ready);
  assert.deepEqual(today.filter((id) => ready.has(id)), [], `${at}: to finish and ready to file`);
  return today;
}
const edited = (p: GasCase, more: object): GasCase => ({ ...p, draft: { ...p.draft, ...more } as AcgmeCase });

/** Forty pairs of eight kinds, then 260 cases that agree. */
const KINDS: ((d: AcgmeCase, i: number) => { page: object; row: object; asks?: ("asa" | "ageBand")[]; said: string })[] = [
  () => ({ page: { category: "Cesarean section", vascularAccess: ["Arterial line"] }, row: {}, said: "ACGME category Cesarean section; lines Arterial line" }),
  () => ({ page: { procedure: "Name on the page" }, row: { category: "Vaginal delivery" }, said: "procedure Name on the page" }),
  () => ({ page: { asa: 4, emergency: true }, row: {}, said: "ASA 4E" }),
  () => ({ page: { emergency: true, ageBand: "≥65 years" }, row: { ageBand: "<3 months" }, said: "age band ≥65 years; ASA 3E" }),
  () => ({ page: {}, row: { site: "", attending: "", reconcile: ["Finish: Site, Attending"] }, said: "attending Attending A; site Main OR" }),
  () => ({ page: { site: "", attending: "" }, row: {}, said: "" }),
  () => ({ page: { asa: 2 }, row: {}, asks: ["asa"], said: "" }),
  () => ({ page: { date: "2026-02-03", anesthesia: ["Spinal"] }, row: { anesthesia: ["Epidural", "General"] }, said: "date 3 Feb 2026; anesthesia type Spinal" }),
];
function year(): CaseLists {
  const l: CaseLists = { pages: [], log: [], trash: [], filing: {} };
  for (let i = 0; i < 300; i++) {
    const d = row(label(i), day(i), { asa: 3, procedure: "Synthetic procedure", category: i % 7 || i < 40 ? undefined : "Cesarean section" });
    const kind = i < 40 ? KINDS[i % 8](d, i) : undefined;
    const p = edited(page(`p${i}`, d.caseId, true, d.date), { ...d, ...kind?.page });
    if (kind?.asks) p.asks = confirmAsks(kind.asks);
    const r = { ...d, ...kind?.row } as AcgmeCase;
    l.pages.push(p);
    l.log.push(r);
    // Of each kind one is filed, one submitted, one held and one there by the resident's word.
    const state = i < 40 ? [undefined, filedAs(r, `M-${i}`), submitted, heldBy, byWord][Math.floor(i / 8)] : i % 3 ? undefined : filedAs(r, `M-${i}`);
    if (state && !r.reconcile) l.filing[d.caseId] = state;
  }
  return l;
}

test("S-356 close test: a year with 40 differing pairs comes together at launch: no count moves, no filed case reads changed, and every replaced value is in the history", async () => {
  const a = await launch(await oldPhone(year()));
  const was = a.lists();
  const before = counts(was);
  assert.equal(pairs(was).filter(({ p, r }) => shown(p.draft, p) !== shown(r, p)).length, 35, "the other five differ in an answer nobody gave");
  await finishLogged(a.cases, NOW);
  const now = a.lists();
  assert.deepEqual(counts(now), before);
  assert.ok(!before.filing.includes('"changed"'));
  allSame(now, "after");
  const finish = oneList(now, "after");
  assert.ok(finish.length >= 5);
  for (let i = 0; i < 40; i++) {
    const { said } = KINDS[i % 8](was.log[i], i);
    const p = now.pages[i];
    const added = p.history.slice(was.pages[i].history.length).map((h) => h.added);
    assert.deepEqual(added, said ? [`matched to your case log; this page had ${said}`] : [], label(i));
    assert.equal(now.log[i], was.log[i], "sent or not, the log entry is untouched");
    assert.deepEqual([p.loggedAt, p.updatedAt, p.id], [was.pages[i].loggedAt, was.pages[i].updatedAt, was.pages[i].id]);
  }
  // What the page alone had may have been taken off the entry, so it does not go back on.
  assert.deepEqual([now.log[0], now.pages[0].draft].map((d) => (d as ProcedureCase).vascularAccess), [[], []]);
  for (let i = 40; i < 300; i++) assert.deepEqual([now.pages[i], now.log[i]], [was.pages[i], was.log[i]]);
  // Again, and at the next launch: nothing is written.
  const b = await launch(a.disk);
  assert.equal(same(b.lists()), same(now));
  const steps = b.raw.steps;
  await finishLogged(b.cases, later(1));
  assert.equal(b.raw.steps, steps);
  assert.equal(same(b.lists()), same(now));
});

/** A phone nobody would think of: any page beside any row, any question, note and filing state. */
function anyPhone(rnd: (n: number) => number): CaseLists {
  const pick = <T,>(xs: readonly T[]) => xs[rnd(xs.length)];
  const any = (): object => ({
    asa: 1 + rnd(4), emergency: !rnd(3), ageBand: pick(["12 to <65 years", "12 to <65 years", "≥65 years", "<3 months"]),
    site: pick(["", "Main OR", "Main OR", "West"]), attending: pick(["", "Attending A", "Attending A", "Attending B"]),
    anesthesia: pick([[], ["General"], ["General"], ["Spinal", "General"]]), category: pick([undefined, undefined, "Cesarean section", "Cardiac with CPB"]),
    lifeThreatening: pick(["None", "None", "Trauma"]), procedure: pick([undefined, "One", "Two"]), airwayTechniques: pick([[], ["Mask"]]),
    monitoring: pick([[], ["Arterial line"]]), note: pick([undefined, "a note"]), tags: pick([undefined, ["Teaching"]]), date: pick(["2026-12-01", "2026-12-01", "2026-12-24"]),
  });
  const l: CaseLists = { pages: [], log: [], trash: [], filing: {} };
  for (let i = 0; i < 6; i++) {
    const both = any();
    const p = edited(page(`p${i}`, label(i)), rnd(3) ? both : any());
    const asks = (["asa", "ageBand"] as const).filter(() => !rnd(4));
    if (asks.length) {
      p.asks = confirmAsks(asks);
      if (rnd(3)) p.draft = { ...p.draft, ...(asks.includes("asa") ? { asa: 2 } : {}), ...(asks.includes("ageBand") ? { ageBand: "12 to <65 years" } : {}) } as AcgmeCase;
    }
    const notes = [
      ...(!rnd(5) ? [pick(["Imported from your ACGME list: confirm ASA and the rest", "Check the technique"])] : []),
      ...(!rnd(4) ? [pick(["Finish: ASA class", "Finish: Site", "Finish: ASA class, Patient age band"])] : []),
    ];
    const r = row(label(i), "2026-12-01", { ...both, ...(notes.length ? { reconcile: notes } : {}), ...(!rnd(8) ? { legacyId: `old-${i}` } : {}) } as Partial<AcgmeCase>);
    const logged = !!rnd(8);
    if (!logged) delete p.loggedAt;
    if (rnd(8)) l.pages.push(p);
    if (logged) l.log.push(r);
    const state = pick([undefined, undefined, filedAs(r, `M-${i}`), submitted, heldBy, byWord]);
    if (state) l.filing[label(i)] = state;
  }
  return l;
}
const seeded = (seed: number) => (n: number) => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0), (seed >>> 8) % n);

test("S-356: on 3,000 generated phones the launch step moves no count, leaves one value and one list, and a second run finds nothing", () => {
  const rnd = seeded(356);
  let differed = 0;
  for (let n = 0; n < 3000; n++) {
    const was = anyPhone(rnd);
    const now = joinAll(was, NOW);
    const at = `phone ${n}`;
    assert.deepEqual(counts(now), counts(was), at);
    allSame(now, at);
    oneList(now, at);
    assert.equal(joinAll(now, later(1)), now, `${at}: again`);
    assert.equal(now.log, was.log, `${at}: no log entry changes`);
    // Each case page's value that is gone is in its history, in words.
    for (const [i, p] of was.pages.entries()) {
      const to = now.pages[i];
      assert.deepEqual(to.history.slice(0, p.history.length), p.history, at);
      const said = to.history.slice(p.history.length).map((h) => h.added).join();
      for (const k of ["site", "attending", "procedure", "note", "lifeThreatening", "category"]) {
        const v = (p.draft as Values)[k];
        if (v && v !== (to.draft as Values)[k]) assert.ok(said.includes(String(v)), `${at}: ${k} ${v} in "${said}"`);
      }
      if (to !== p) differed++;
    }
  }
  assert.ok(differed > 3000, String(differed));
});

/** The move to case records is refused at every launch, so Gas stays on the four old stores. */
const old = (disk: Disk) => launch(disk, NOW, new IosStorage(disk, Infinity, (_, __, key) => !!recordNumber(key)));

test("S-356: stopped after any storage step, each case is as before or together, no count moved, and the next launch finishes", async () => {
  const l = year();
  const small: CaseLists = { ...l, pages: l.pages.slice(0, 16), log: l.log.slice(0, 16) };
  for (const [on, open] of [["records", (d: Disk) => launch(d)], ["old stores", old]] as const) {
    const base = (await open(await oldPhone(small))).disk;
    const whole = await open(base.clone());
    const was = whole.lists();
    await finishLogged(whole.cases, NOW);
    const now = whole.lists();
    assert.notEqual(same(now), same(was));
    let part = 0;
    for (let k = 0, dead = true; dead; k++) {
      const a = await open(base.clone());
      a.raw.killAt = a.raw.steps + k;
      await finishLogged(a.cases, NOW).catch(() => {});
      dead = a.raw.dead;
      const b = await open(a.disk);
      const got = b.lists();
      const at = `${on}, stopped after ${k} steps`;
      assert.deepEqual(counts(got), counts(was), at);
      for (let i = 0; i < 16; i++)
        for (const list of ["pages", "log"] as const) {
          const text = JSON.stringify(got[list][i]);
          assert.ok([was, now].some((x) => JSON.stringify(x[list][i]) === text), `${at}: ${list} ${i}`);
        }
      if (![was, now].some((x) => same(x) === same(got))) part++;
      await finishLogged(b.cases, NOW);
      assert.equal(same(b.lists()), same(now), at);
    }
    // Each case is a write of its own on the records. The old stores save one list, the pages: there is no between.
    assert.equal(part > 0, on === "records", on);
    assert.equal(JSON.stringify(now.log), JSON.stringify(was.log), on);
  }
});

const sentOn = (a: Launch) => (id: string) => isSent(a.lists().filing[id]);
const answer = (field: LogField, value: string) => (c: GasCase) => changeLogAnswer(c, field, [value], NOW);
const PLAN = { fields: { category: "Cesarean section", vascularAccess: ["Arterial line"] }, plan: { setupIds: [] }, clean: "" } as never;
const withPlan = (c: GasCase) => enrichFromPlan(c, PLAN, "plan", NOW, () => undefined, (s) => s).case;

test("S-356: an edit from the log sheet, the case page, Weekly review, Wrap up or the Log tab's sheet is the same on all of them", async () => {
  const id = label(1);
  const one = (lists: Partial<CaseLists>) => oldPhone({ pages: [], log: [], trash: [], filing: {}, ...lists });
  const c = page("p1", id, true, "2026-12-01");
  const both = (more: object = {}) => ({ pages: [edited(c, more)], log: [row(id, "2026-12-01", more)] });
  const say = (l: CaseLists) => {
    allSame(l, id);
    return l.log[0] as ProcedureCase;
  };
  for (const open of [(d: Disk) => launch(d), old]) {
    const sheet = await open(await one(both()));
    await editCaseFields(sheet.cases, "p1", answer("asa", "4"), (b, a) => savedFields("asa", b, a), sentOn(sheet));
    assert.equal(say(sheet.lists()).asa, 4);

    // A plan pasted into a logged case went on its page only, and was filed without it.
    const own = await open(await one(both()));
    await own.pages.update((v) => v.map(withPlan));
    assert.deepEqual([say(own.lists()).category, say(own.lists()).vascularAccess], ["Cesarean section", ["Arterial line"]]);

    const owing = { site: "" };
    const chip = await open(await one({ ...both(owing), log: [row(id, "2026-12-01", { ...owing, reconcile: ["Finish: Site"] })] }));
    await answerLogged(chip.cases, finishWith(chip.lists().log[0], "site", "West", NOW)!, "site", "West", NOW);
    assert.deepEqual([say(chip.lists()).site, say(chip.lists()).reconcile, oneList(chip.lists(), "chip")], ["West", undefined, []]);

    // Answered on the page alone, with the value the entry holds in its place: the entry no longer owes it.
    const asks = { pages: [{ ...c, asks: confirmAsks(["asa"]) }], log: [row(id, "2026-12-01", { reconcile: ["Finish: ASA class"] })] };
    const owes = await open(await one(asks));
    await owes.pages.update((v) => v.map(answer("asa", "2")));
    assert.deepEqual([say(owes.lists()).asa, say(owes.lists()).reconcile, counts(owes.lists()).ready], [2, undefined, [id]]);

    const wrap = await open(await one({ pages: [page("p1", id, false)] }));
    await editPages(wrap.cases, (v) => v.map(answer("attending", "Attending B")), sentOn(wrap));
    await saveToLog(wrap.cases, ["p1"], NOW, "ready", undefined, sentOn(wrap));
    assert.equal(say(wrap.lists()).attending, "Attending B");

    const confirm = await open(await one(both()));
    const r = confirm.lists().log[0];
    await confirmLogged(confirm.cases, r, { ...r, category: "Vaginal delivery", anesthesia: ["Epidural"] } as AcgmeCase);
    assert.deepEqual([say(confirm.lists()).category, confirm.lists().pages[0].history.length], ["Vaginal delivery", 1], "an edit of the entry is no difference to note");

    // A row changed on its own, as on the Log tab, reaches the page too.
    await confirm.log.update((v) => v.map((x) => ({ ...x, tags: ["Teaching"], note: "typed" }) as AcgmeCase));
    assert.deepEqual(say(confirm.lists()).tags, ["Teaching"]);
    await confirm.log.update((v) => v.map(({ tags: _, ...x }) => x as AcgmeCase));
    assert.equal(say(confirm.lists()).tags, undefined, "cleared, not filled again from the page");
  }
});

test("S-356 (D-13, ADR-001): a sent case's entry never takes a value from its page; the page shows the entry, and says what it had", async () => {
  const r = row(label(1), "2026-12-01");
  for (const state of [filedAs(r, "M-1"), submitted]) {
    const a = await launch(await oldPhone({ pages: [page("p1", r.caseId)], log: [r], trash: [], filing: { [r.caseId]: state } }));
    await a.pages.update((v) => v.map(withPlan));
    const l = a.lists();
    assert.equal(JSON.stringify(l.log), JSON.stringify([r]));
    assert.equal(currentFilings(l.log, l.filing)[r.caseId].status, state.status);
    allSame(l, state.status);
    assert.equal(l.pages[0].history.at(-1)!.added, "matched to your case log; this page had ACGME category Cesarean section; lines Arterial line");
  }
  // While the filing record cannot be read nothing is known to be unsent, so neither copy is touched.
  const d = await oldPhone({ pages: [page("p1", r.caseId)], log: [{ ...r, asa: 4 } as AcgmeCase], trash: [] });
  await new IosStorage(d).setItem(OLD_KEYS.filing, "{");
  const b = await old(d);
  await finishLogged(b.cases, NOW);
  assert.deepEqual([(b.lists().log[0] as ProcedureCase).asa, (b.lists().pages[0].draft as ProcedureCase).asa], [4, 2]);
});

test("S-356: after any run of actions on a phone, sent cases included, each case has one set of details", async () => {
  const rnd = seeded(97);
  for (let game = 0; game < 40; game++) {
    const from = joinAll(anyPhone(rnd), NOW);
    const a = await launch(await oldPhone(from));
    const file = joinAll(anyPhone(rnd), NOW);
    await finishLogged(a.cases, NOW);
    for (let i = 0; i < 12; i++) {
      const l = a.lists();
      const sentRows = JSON.stringify(l.log.filter((r) => isSent(l.filing[r.caseId])));
      const p = l.pages[rnd(l.pages.length || 1)];
      const r = l.log[rnd(l.log.length || 1)];
      const op = rnd(8);
      const act = async () => {
        if (op === 0 && p) await a.pages.update((v) => v.map((x) => (x === p ? withPlan(x) : x)));
        if (op === 1 && p) await a.pages.update((v) => v.map((x) => (x === p ? edited(x, { site: `OR ${i}`, monitoring: [] }) : x)));
        // A class of 2 answers no list's note (asGiven): the Log tab's sheet settles that one.
        const list = l.log.some((x) => x.caseId === p?.draft.caseId && x.reconcile?.some((n) => n.startsWith("Imported")));
        if (op === 2 && p && !list && !isSent(l.filing[p.draft.caseId])) await editCaseFields(a.cases, p.id, answer("asa", String(1 + rnd(5))), (b, c) => savedFields("asa", b, c), sentOn(a));
        if (op === 3 && r && !isSent(l.filing[r.caseId])) await confirmLogged(a.cases, r, { ...r, reconcile: undefined, attending: `Attending ${i}` });
        if (op === 4 && r) await deleteLogged(a.cases, r, later(1), sentOn(a));
        if (op === 5 && l.trash[0]) await restoreLogged(a.cases, l.trash[0], later(1), sentOn(a));
        if (op === 6) await addRows(a.cases, file.log, sentOn(a));
        if (op === 7) await addPages(a.cases, file.pages, sentOn(a));
      };
      await act().catch((e: Error) => assert.match(e.message, /changed after it was deleted|different cases|again/));
      const now = a.lists();
      allSame(now, `game ${game}, step ${i}, action ${op}`);
      if (op < 4) assert.equal(JSON.stringify(now.log.filter((x) => isSent(now.filing[x.caseId]))), sentRows, `game ${game}, step ${i}: a sent entry`);
    }
    assert.equal(same((await launch(a.disk)).lists()), same(a.lists()));
  }
});

test("S-356: To finish names each case once, on the Log tab, Today and Weekly review, with everything it owes", () => {
  // A list's note is settled on the Log tab's sheet, and the page still asks for the class: it was in Today's list twice.
  const r = row(label(1), "2026-12-01", { reconcile: ["Check the technique"] });
  const p = { ...page("p1", r.caseId), asks: confirmAsks(["asa"]) };
  const l: CaseLists = { pages: [p], log: [r], trash: [], filing: {} };
  assert.deepEqual(oneList(l, "note"), [r.caseId]);
  assert.deepEqual(toFinish([p], [r]).map((f) => [f.kind, f.owed]), [["log", ["ASA class"]]]);
  assert.equal(finishPage(r, [p]), undefined);
  // By the resident's word a note alone holds nothing up, but an open question does.
  assert.equal(rowOwes(r, byWord), false);
  assert.deepEqual(toFinish([p], [r], { [r.caseId]: byWord }).map((f) => [f.kind, f.owed]), [["case", ["ASA class"]]]);
});

test("S-356: Undo and Redo of a plan's step on a logged case's own page reach the log entry, and History shows what was matched", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const c = withPlan(page("p1", label(1)));
  const differs = page("p2", label(2));
  const { data } = appStores(t, await oldPhone({ pages: [c, differs], log: [c.draft, { ...differs.draft, asa: 4 } as AcgmeCase], trash: [], filing: {} }));
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await finishLogged(data.caseRecords, NOW);
  const undoDelete = { createUndoDelete: () => ({ onFailed: () => {} }) };
  const { draw } = screen("features/case/CaseHistory.tsx", data, { "features/case/undoDelete": undoDelete });
  const pageNow = (id: string) => data.workspaceStore.snapshot().data.find((x) => x.id === id)!;
  const save = (f: (x: GasCase) => GasCase) => data.workspaceStore.update((v) => v.map((x) => (x.id === "p1" ? f(x) : x)));
  const entry = () => data.acgmeCaseStore.snapshot().data.find((x) => x.caseId === c.draft.caseId) as ProcedureCase;
  assert.equal(entry().category, "Cesarean section");
  // What its Undo and Redo buttons save.
  const was = pageNow("p1");
  button(draw("CaseHistory", { c: was, save }), "Undo: filled ACGME category, lines from the plan");
  await save((x) => undoEvent(x, 1, NOW));
  assert.deepEqual([entry().category, entry().vascularAccess], [undefined, []]);
  await save((x) => redoEvent(x, was, 1, NOW));
  assert.deepEqual([entry().category, entry().vascularAccess], ["Cesarean section", ["Arterial line"]]);
  const lines = nodes(draw("CaseHistory", { c: pageNow("p2"), save })).filter((n) => n.type === "Txt").map(textIn);
  assert.ok(lines.some((x) => x.endsWith("· matched to your case log; this page had ASA 2")), lines.join(" | "));
  assert.deepEqual([openRequiredAsks(pageNow("p2")), owed(pageNow("p2"))], [[], []]);
});

// ---- After the review: a restore in either order, details taken off the entry, and a sent case's open question ----

const added = (p: GasCase, from = 1) => p.history.slice(from).map((h) => h.added);
/** Without the lines of a page that came before its log entry: not logged until the entry came (S-536). */
const NOT_VALUES = /^(restored without its log entry|logged(; still owed: .+)?)$/;
const named = (p: GasCase) => added(p).filter((x) => !NOT_VALUES.test(x));
const minimums = (l: CaseLists) => counts(l).minimums.filter((m) => !m.endsWith(" 0"));
/** An empty phone after a log file and a plans file, in either order. */
async function restored(l: Partial<CaseLists>, first: "log" | "plans", filing = {}) {
  const a = await launch(await oldPhone({ pages: [], log: [], trash: [], filing }));
  const steps = [() => addRows(a.cases, l.log!, sentOn(a)), () => addPages(a.cases, l.pages!, sentOn(a))];
  for (const step of first === "log" ? steps : steps.reverse()) await step();
  return a;
}

test("S-356: a log file and a plans file restored in either order keep what was logged, and the history names what was planned", async () => {
  const id = label(1);
  const planned = {
    category: "Cesarean section", anesthesia: ["Spinal"], procedure: "C-section", vascularAccess: ["Arterial line"],
    note: "planned", lifeThreatening: "Trauma", yearInProgram: 2,
  };
  const entry = row(id, "2026-12-01", { category: "Vaginal delivery", anesthesia: ["Epidural"], procedure: "Vaginal delivery", note: "as done" } as Partial<AcgmeCase>);
  const own = edited(page("p1", id), planned);
  const { loggedAt: _, ...before } = own;
  // The page of the same backup, and that of an older one, made before the case was logged.
  for (const p of [own, before as GasCase])
    for (const filing of [{}, { [id]: heldBy }, { [id]: submitted }])
      for (const first of ["log", "plans"] as const) {
        const a = await restored({ pages: [p], log: [entry] }, first, filing);
        const at = `${first} first, ${JSON.stringify(filing)}, ${p.loggedAt ? "logged" : "older"}`;
        const l = a.lists();
        assert.deepEqual(l.log, [entry], at);
        allSame(l, at);
        assert.equal(currentFilings(l.log, l.filing)[id]?.status, (filing as CaseLists["filing"])[id]?.status, at);
        assert.deepEqual(minimums(l), minimums({ pages: [], log: [entry], trash: [], filing }), at);
        assert.ok(l.pages[0].loggedAt, at);
        const said = "matched to your case log; this page had life-threatening Trauma; procedure C-section; ACGME category Cesarean section; anesthesia type Spinal; lines Arterial line; note planned";
        assert.deepEqual(named(l.pages[0]), [said], at);
        assert.equal(joinAll(l, later(1)), l, `${at}: the next launch finds nothing`);
      }
});

test("S-356: the minimums after a restore, in either order, are those of the same phone updated in place", async () => {
  const l = year();
  // As before this version, a restore asks again for a class or band given to both that differs, and takes a site and
  // attending the entry lacks from its page: those kinds are left out.
  const keep = l.pages.map((_, i) => i).filter((i) => ![2, 3, 4].includes(i % 8) || i >= 40);
  const some = { pages: keep.map((i) => l.pages[i]), log: keep.map((i) => l.log[i]) };
  const a = await launch(await oldPhone({ ...some, trash: [], filing: l.filing }));
  const was = counts(a.lists());
  await finishLogged(a.cases, NOW);
  for (const first of ["log", "plans"] as const) {
    const b = await restored(some, first, l.filing);
    allSame(b.lists(), first);
    assert.deepEqual(counts(b.lists()).minimums, was.minimums, first);
    assert.deepEqual(b.lists().log.map((r) => (r as ProcedureCase).category), some.log.map((r) => (r as ProcedureCase).category));
    assert.deepEqual(b.lists().log.filter((r) => isSent(l.filing[r.caseId])), some.log.filter((r) => isSent(l.filing[r.caseId])), first);
  }
});

test("S-356: a backup's year gives way to the page's, as in S-239, unless the entry may be on ACGME, and the history names it", async () => {
  const id = label(1);
  const entry = row(id, "2026-12-01", { yearInProgram: 3, yearByHand: 3 });
  const a = await restored({ pages: [page("p1", id)], log: [entry] }, "plans");
  assert.equal(a.lists().log[0].yearInProgram, 2);
  assert.equal("yearByHand" in a.lists().log[0], false);
  allSame(a.lists(), "year");
  assert.deepEqual(named(a.lists().pages[0]), ["kept what this page had; the restored log entry had year in program 3, chosen by you"]);
  const b = await restored({ pages: [page("p1", id)], log: [entry] }, "plans", { [id]: heldBy });
  assert.deepEqual([b.lists().log[0], b.lists().pages[0].draft.yearInProgram], [entry, 3]);
  // The year the resident chose, when the entry has the same one unchosen.
  const c = await launch(await oldPhone({ pages: [edited(page("p1", id), { yearInProgram: 3, yearByHand: 3 })], log: [row(id, "2026-12-01", { yearInProgram: 3 })], trash: [], filing: {} }));
  await finishLogged(c.cases, NOW);
  assert.deepEqual(added(c.lists().pages[0]), ["matched to your case log; this page had year in program 3, chosen by you"]);
});

test("S-356: a class or age band that a log file and the page give differently is asked again, and the history names the other one", async () => {
  const id = label(1);
  const entry = row(id, "2026-12-01", { asa: 4, emergency: true, ageBand: "≥65 years" });
  const l = { pages: [edited(page("p1", id), { asa: 3 })], log: [entry] };
  const facts = (c: AcgmeCase) => [(c as ProcedureCase).asa, (c as ProcedureCase).emergency, c.ageBand];
  // As in S-456, the answer that was on the phone first stands in the question's place.
  for (const [first, filing, stands, said] of [
    ["plans", {}, [3, false, "12 to <65 years"], "kept what this page had; the restored log entry had age band ≥65 years; ASA 4E"],
    ["log", {}, [4, true, "≥65 years"], "matched to your case log; this page had age band 12 to <65 years; ASA 3"],
    ["plans", { [id]: heldBy }, [4, true, "≥65 years"], "matched to your case log; this page had age band 12 to <65 years; ASA 3"],
  ] as const) {
    const a = await restored(l, first, filing);
    const p = a.lists().pages[0];
    assert.deepEqual([facts(a.lists().log[0]), facts(p.draft)], [stands, stands], first);
    assert.deepEqual([openRequiredAsks(p).sort(), counts(a.lists()).ready, named(p)], [["ASA class", "Patient age band"], [], [said]], first);
    if (first === "log") assert.deepEqual(a.lists().log, [entry]);
  }
});

test("S-356 (D-13, D-07): what was taken off the log entry never comes back from its page, at launch or from a backup", async () => {
  const id = label(1);
  const full = {
    vascularAccess: ["Arterial line"], airwayTechniques: ["Awake fiberoptic"], complications: ["Awareness"], tags: ["M&M"],
    note: "typed note", procedure: "Lap chole", monitoring: ["TEE"],
  };
  const entry = row(id, "2026-12-01", { complications: [], tags: [], note: "", procedure: "" } as Partial<AcgmeCase>);
  const l = { pages: [edited(page("p1", id), full)], log: [entry] };
  const said = "matched to your case log; this page had procedure Lap chole; airway Awake fiberoptic; lines Arterial line; monitoring TEE; note typed note; tags M&M; complications Awareness";
  const phones = {
    launch: await launch(await oldPhone({ ...l, trash: [], filing: {} })),
    log: await restored(l, "log"),
    plans: await restored(l, "plans"),
  };
  await finishLogged(phones.launch.cases, NOW);
  for (const [at, a] of Object.entries(phones)) {
    assert.deepEqual(a.lists().log, [entry], at);
    allSame(a.lists(), at);
    assert.deepEqual(named(a.lists().pages[0]), [said], at);
  }
  // A delete the older version was closed in the middle of, with the entry in the log and in Trash, can still finish.
  const half = await launch(await oldPhone({ ...l, trash: [{ case: entry, deletedAt: NOW.toISOString(), pageId: "p1", place: 0 }], filing: {} }));
  await finishLogged(half.cases, NOW);
  await deleteLogged(half.cases, half.lists().log[0], later(1));
  assert.deepEqual([half.lists().log, half.lists().trash.map((t) => t.case)], [[], [entry]]);
});

test("S-356 (D-13): a question answered on a sent case's page with the value that stood in its place shows the entry's at once", async () => {
  const id = label(1);
  const entry = row(id, "2026-12-01", { asa: 4, emergency: true, ageBand: "≥65 years" });
  for (const state of [submitted, filedAs(entry, "M-1")])
    for (const open of [(d: Disk) => launch(d), old]) {
      const a = await open(await oldPhone({ pages: [{ ...page("p1", id), asks: confirmAsks(["asa", "ageBand"]) }], log: [entry], trash: [], filing: { [id]: state } }));
      await finishLogged(a.cases, NOW);
      assert.equal(openRequiredAsks(a.lists().pages[0]).length, 2, "still asked after a launch");
      await a.pages.update((v) => v.map((x) => answerAsk(x, "asa", "2", NOW)));
      await a.pages.update((v) => v.map((x) => answerAsk(x, "ageBand", "12 to <65 years", NOW)));
      const l = a.lists();
      const d = l.pages[0].draft as ProcedureCase;
      assert.deepEqual([d.asa, d.emergency, d.ageBand, l.pages[0].asks], [4, true, "≥65 years", undefined]);
      assert.deepEqual(added(l.pages[0]), ["matched to your case log; this page had ASA 2", "matched to your case log; this page had age band 12 to <65 years"]);
      assert.deepEqual([l.log, currentFilings(l.log, l.filing)[id].status], [[entry], state.status]);
    }
  // Not sent, the answer goes on the entry, and Emergency with it.
  const b = await launch(await oldPhone({ pages: [{ ...page("p1", id), asks: confirmAsks(["asa"]) }], log: [entry], trash: [], filing: {} }));
  await finishLogged(b.cases, NOW);
  await b.pages.update((v) => v.map((x) => answerAsk(x, "asa", "2", NOW)));
  assert.deepEqual([(b.lists().log[0] as ProcedureCase).asa, (b.lists().log[0] as ProcedureCase).emergency], [2, false]);
  allSame(b.lists(), "not sent");
  // A sent entry that owes the class itself cannot take the answer: the page asks again and shows no class.
  const owes = row(id, "2026-12-01", { reconcile: ["Finish: ASA class"] });
  const c = await launch(await oldPhone({ pages: [{ ...page("p1", id), asks: confirmAsks(["asa"]) }], log: [owes], trash: [], filing: { [id]: submitted } }));
  await c.pages.update((v) => v.map((x) => answerAsk(x, "asa", "3", NOW)));
  assert.deepEqual([c.lists().log, openRequiredAsks(c.lists().pages[0]), added(c.lists().pages[0])], [[owes], ["ASA class"], ["matched to your case log; this page had ASA 3"]]);
});

test("S-356: answering one question leaves the class that a plan disputed on the entry, still asked", async () => {
  const id = label(1);
  const asks = [{ field: "asa" as const, question: "Which?", options: ["2", "3"] }, ...confirmAsks(["ageBand"])];
  const entry = row(id, "2026-12-01", { asa: 3, reconcile: ["Finish: ASA class, Patient age band"] });
  const a = await launch(await oldPhone({ pages: [{ ...edited(page("p1", id), { asa: 3 }), asks }], log: [entry], trash: [], filing: {} }));
  await a.pages.update((v) => v.map((x) => answerAsk(x, "ageBand", "≥65 years", NOW)));
  const [r] = a.lists().log as ProcedureCase[];
  assert.deepEqual([r.asa, r.ageBand, r.reconcile], [3, "≥65 years", ["Finish: ASA class"]]);
  assert.deepEqual([openRequiredAsks(a.lists().pages[0]), counts(a.lists()).ready], [["ASA class"], []]);
});

test("S-356: a case logged again over an entry that a refused Log case left holds what its page shows", async () => {
  const id = label(1);
  const { loggedAt: _, ...open } = page("p1", id);
  const left = row(id, "2026-12-01", { asa: 3, vascularAccess: ["Arterial line"], category: "Cesarean section" } as Partial<AcgmeCase>);
  for (const filing of [{}, { [id]: submitted }] as CaseLists["filing"][]) {
    const a = await launch(await oldPhone({ pages: [open as GasCase], log: [left], trash: [], filing }));
    await saveToLog(a.cases, ["p1"], NOW, "ready", undefined, sentOn(a));
    allSame(a.lists(), "logged again");
    const [r] = a.lists().log as ProcedureCase[];
    // A sent one stays as it was sent (D-13).
    assert.deepEqual([r.asa, r.vascularAccess, r.category], filing[id] ? [3, ["Arterial line"], "Cesarean section"] : [2, [], undefined]);
  }
});

test("S-356: equal values are no difference to note, and a page and entry of two kinds are left as they are", async () => {
  const id = label(1);
  const one = async (mine: object, its: object) => {
    const a = await launch(await oldPhone({ pages: [edited(page("p1", id), mine)], log: [row(id, "2026-12-01", its as Partial<AcgmeCase>)], trash: [], filing: {} }));
    await finishLogged(a.cases, NOW);
    allSame(a.lists(), JSON.stringify(mine));
    return added(a.lists().pages[0]);
  };
  assert.deepEqual(await one({ anesthesia: ["Spinal", "General"] }, { anesthesia: ["General", "Spinal"] }), []);
  assert.deepEqual(await one({ procedure: "Lap chole " }, { procedure: "Lap chole" }), []);
  // No screen changes a case's kind. One that differs stops nothing at launch, and no count moves.
  const pain = { kind: "pain", caseId: id, date: "2026-12-01", yearInProgram: 2, ageBand: "12 to <65 years", site: "Main OR", attending: "Attending A", pain: "Pain procedure" } as AcgmeCase;
  const { loggedAt: _, ...open } = page("p1", id);
  for (const p of [page("p1", id), open as GasCase]) {
    const differs = page("p2", label(2));
    const a = await launch(await oldPhone({ pages: [{ ...p, draft: pain }, differs], log: [row(id), { ...differs.draft, asa: 4 } as AcgmeCase], trash: [], filing: {} }));
    const was = counts(a.lists());
    await finishLogged(a.cases, NOW);
    assert.deepEqual([counts(a.lists()).progress, a.lists().log[0], a.lists().pages[0].draft], [was.progress, row(id), pain]);
    assert.equal((a.lists().pages[1].draft as ProcedureCase).asa, 4, "the other case is still brought together");
  }
});

test("S-356: a phone that refuses every write says nothing at launch, where the resident changed nothing", async () => {
  const l = { pages: [edited(page("p1", label(1)), { note: "page" })], log: [row(label(1))], trash: [], filing: {} };
  for (const [name, open] of [["records", (d: Disk, raw?: IosStorage) => launch(d, NOW, raw)], ["old stores", (d: Disk, raw?: IosStorage) => (raw ? launch(d, NOW, raw) : old(d))]] as const) {
    const disk = (await open(await oldPhone(l))).disk;
    const a = await open(disk, new IosStorage(disk, Infinity, () => true));
    await assert.rejects(finishLogged(a.cases, NOW));
    for (const view of [a.pages, a.log]) assert.equal(view.snapshot().writeError ?? null, null, name);
    assert.equal(a.lists().pages[0].draft.note, "page");
    // The resident's own change is still said to be refused.
    await assert.rejects(a.pages.update((v) => v.map((x) => edited(x, { site: "West" }))));
    assert.ok(a.pages.snapshot().writeError, name);
    const b = await open(disk);
    await finishLogged(b.cases, NOW);
    allSame(b.lists(), name);
  }
});

// ---- After the second review ----

test("S-356: a filed case restored with its open question takes the answer from the log sheet, once", async () => {
  const id = label(1);
  // The backup names what the page still asks in the entry's note (S-376).
  const pages = [{ ...page("p1", id), asks: confirmAsks(["asa", "ageBand"]) }];
  const cases = JSON.parse(acgmeCasesJson([row(id)], NOW, givenCases([row(id)], pages))).cases as AcgmeCase[];
  assert.deepEqual(cases[0].reconcile, ["Finish: Patient age band, ASA class"]);
  const filings = { [id]: filedAs(row(id), "M-1") };
  for (const [value, status] of [["2", "filed"], ["3", "changed"]] as const) {
    const a = await launch(await oldPhone({ pages: [], log: [], trash: [], filing: {} }));
    const stores = { filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash };
    await receiveFilings(stores, { kind: "acgme", cases, filings }, NOW);
    await addRows(a.cases, cases, sentOn(a));
    await receiveFilings(stores, { kind: "workspace", cases: pages, filings }, NOW);
    await addPages(a.cases, pages, sentOn(a));
    const say = (field: LogField, v: string) => editCaseFields(a.cases, "p1", answer(field, v), (b, c) => savedFields(field, b, c), sentOn(a));
    await say("asa", value);
    assert.deepEqual([openRequiredAsks(a.lists().pages[0]), a.lists().log[0].reconcile], [["Patient age band"], ["Finish: Patient age band"]], value);
    await say("ageBand", "12 to <65 years");
    const l = a.lists();
    assert.deepEqual([openRequiredAsks(l.pages[0]), l.log[0].reconcile, (l.log[0] as ProcedureCase).asa], [[], undefined, Number(value)], value);
    assert.equal(currentFilings(l.log, l.filing)[id].status, status);
    allSame(l, value);
    assert.equal(joinAll(l, later(1)), l, "nor at the next launch");
  }
});

test("S-356: a plan added to a sent case never says it filled the details that stay as they were sent, and offers no Undo for them", async (t) => {
  const plan = "Cesarean section, spinal, arterial line";
  const kept = "This case's log details were not changed, because it may already be on ACGME.";
  for (const file of ["features/capture/CaptureSheet.tsx", "app/paste-plan.tsx"])
    for (const sent of [false, true]) {
      const id = label(1);
      const { data } = appStores(t, await oldPhone({ pages: [page("p1", id)], log: [row(id)], trash: [], filing: sent ? { [id]: submitted } : {} }));
      await Promise.all(data.allStores.map(({ store }) => store.load()));
      const params = { into: "p1", mode: "plan", ...(file.startsWith("app") ? { text: plan } : {}) };
      const { draw } = screen(file, data, {
        "expo-router": { useLocalSearchParams: () => params, useRouter: () => ({}), useIsFocused: () => true },
        "features/DeidReview": { __esModule: true, default: "DeidReview" },
        "features/capture/readCapture": DRAWN,
        "features/capture/boardStaff": DRAWN,
      });
      if (file.startsWith("app")) {
        press(draw(), "Check for identifiers");
        draw().find((n) => n.type === "DeidReview")!.props.onAccept(plan);
      } else draw().find((n) => n.props.label === "Note or board")!.props.onChange(plan);
      await press(draw(), "Add to this case");
      const said = draw().filter((n) => n.type === "Notice").map(textIn).find((x) => x.startsWith("Added"))!;
      const at = `${file}, ${sent ? "sent" : "not sent"}`;
      assert.deepEqual([said.includes("Filled procedure, ACGME category, lines"), said.includes(kept), said.includes("+1 plan item")], [!sent, sent, true], at);
      const c = data.workspaceStore.snapshot().data[0];
      assert.equal((c.draft as ProcedureCase).category, sent ? undefined : "Cesarean section", at);
      const history = screen("features/case/CaseHistory.tsx", data, { "features/case/undoDelete": { createUndoDelete: () => ({ onFailed: () => {} }) } });
      const offered = () => {
        const undo = history.draw("CaseHistory", { c, save: () => Promise.resolve() }).map((n) => n.props.title);
        return [undo.includes("Undo: filled procedure, ACGME category, lines from the plan"), undo.includes("Undo: +1 plan item from the pasted plan")];
      };
      assert.deepEqual(offered(), [!sent, true], at);
      // Filled first and sent later: the entry stays as it was sent, so there is nothing to take back.
      await data.filingStore.update((all) => ({ ...all, [id]: submitted }));
      assert.deepEqual(offered(), [false, true], at);
    }
});

test("S-356: an entry added to its page keeps the year of its own date", async () => {
  const id = label(1);
  // Planned for 30 June in year 2; done, and logged, on 2 July in year 3.
  const p = { ...page("p1", id, false), draft: row(id, "2026-06-30", { yearInProgram: 2 }) };
  for (const year of [{ yearInProgram: 3 }, { yearInProgram: 3, yearByHand: 3 }] as Partial<AcgmeCase>[])
    for (const first of ["log", "plans"] as const) {
      const entry = row(id, "2026-07-02", year);
      const a = await restored({ pages: [p], log: [entry] }, first);
      assert.deepEqual(a.lists().log, [entry], first);
      allSame(a.lists(), first);
      assert.ok(added(a.lists().pages[0]).includes("matched to your case log; this page had date 30 Jun 2026; year in program 2"), first);
    }
});
