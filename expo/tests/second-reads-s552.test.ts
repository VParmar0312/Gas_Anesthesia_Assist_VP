/**
 * S-552, S-553, S-555 to S-559, S-580: a case put back from an earlier copy is matched at once, an edit carries no class or
 * band nobody answered, a vacation on the calendar takes over the rotation line, what the open split of ACGME's number
 * decides, the Log tab for a student, the last month of residency, and personal titles on the calendar. The app's own
 * functions, stores and screens; synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import type { FilingState } from "../content/acgme/filingStatus";
import { knownRotations, rotationLine } from "../content/acgme/guidance";
import { majorityShort, majorityWords, needWords, openNotKnown, openOwed, paceRows, type RequirementRow, type Residency, withoutPace } from "../content/acgme/pace";
import { startingTotals } from "../content/acgme/startingTotals";
import { type CaseRecord, requirements } from "../content/cases";
import { confirmAsks, type GasCase } from "../content/caseWorkspace";
import { changeLogAnswer, savedFields } from "../content/logQuestions";
import type { Rotation } from "../content/rotations";
import { classify, parseFeed, type Shift } from "../content/schedule";
import { addDays } from "../content/serviceDay";
import { recordKey, recordNumber } from "../content/storedCase";
import { workdaysWithoutCase } from "../content/workdays";
import * as todayView from "../features/today/todayView";
import { type FilingStores, resetFilings } from "../services/filingRestore";
import { editCaseFields, editPages, finishLogged } from "../services/workspaceLog";
import { heldBy, launch, NOW, oldPhone, OLD_KEYS, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, button, press, progressScreen, screen, textIn } from "./helpers/screen";
import { cpuMs } from "./helpers/speed";

const TODAY = "2026-12-23";
const ID = "G-AAAAA";
const edited = (p: GasCase, more: object): GasCase => ({ ...p, draft: { ...p.draft, ...more } as AcgmeCase });
const asaOf = (c: AcgmeCase) => (c as ProcedureCase).asa;
const refusesRecords = (_: unknown, __: unknown, key: string) => !!recordNumber(key);
/** The move to case records is refused at every launch, so Gas stays on the four old stores. */
const old = (d: Disk) => launch(d, NOW, new IosStorage(d, Infinity, refusesRecords));
const answer = (field: "asa" | "site", value: string) => (c: GasCase) => changeLogAnswer(c, field, [value], NOW);
const changeSite = (a: Launch) => editCaseFields(a.cases, "p1", answer("site", "West"), (b, c) => savedFields("site", b, c));
const HAD = "matched to your case log; this page had ASA 2";

/** A case from before S-356, entry ASA 4 and page ASA 2, whose record was damaged after its last change. */
async function damaged(filing: Record<string, FilingState> = {}) {
  const entry = row(ID, "2026-12-01", { asa: 4, reconcile: ["Finish: Site"], site: "" });
  const a = await launch(await oldPhone({ pages: [edited(page("p1", ID), { site: "" })], log: [entry], trash: [], filing }));
  await a.pages.update((v) => v.map((c) => ({ ...c, notes: "one more change" })));
  a.disk.files.set(recordKey(1), "{".padEnd(1200));
  return { disk: a.disk, entry };
}
const one = (a: Launch) => ({ page: a.lists().pages[0], entry: a.lists().log[0] });

test("S-552: a case restored from its previous copy is matched with its log entry at once, and an edit then changes only what it says", async () => {
  const a = await launch((await damaged()).disk);
  await finishLogged(a.cases, NOW);
  await a.records.restore(1);
  assert.deepEqual([asaOf(one(a).page.draft), asaOf(one(a).entry)], [4, 4]);
  assert.equal(one(a).page.history.at(-1)!.added, HAD);
  await changeSite(a);
  assert.deepEqual([asaOf(one(a).entry), one(a).entry.site, one(a).entry.reconcile], [4, "West", undefined]);
  const b = await launch(a.disk);
  assert.equal(same(b.lists()), same(a.lists()), "saved");
});

test("S-552 (D-13): a sent entry stays as it was sent; its page shows it", async () => {
  const { disk, entry } = await damaged({ [ID]: submitted });
  const a = await launch(disk);
  await a.records.restore(1);
  assert.equal(JSON.stringify(one(a).entry), JSON.stringify(entry));
  assert.deepEqual([asaOf(one(a).page.draft), a.lists().filing[ID]], [4, submitted]);
});

test("S-552: closed or refused at any step, Restore leaves the case named or back, and the next launch has it matched", async () => {
  const { disk } = await damaged();
  const whole = await launch(disk.clone());
  await whole.records.restore(1);
  for (const how of ["closed", "refused"])
    for (let k = 0, on = true; on; k++) {
      const a = await launch(disk.clone());
      const from = a.raw.steps;
      if (how === "closed") a.raw.killAt = from + k;
      else a.raw.refuse = (_, n) => n < from + k;
      let failed = false;
      await a.records.restore(1).catch(() => (failed = true));
      on = how === "closed" ? a.raw.dead : a.raw.steps > from + k;
      const back = !failed && a.lists().log.length === 1;
      assert.equal(back, a.named().length === 0, `${how} ${k}: back, or still named`);
      const b = await launch(a.disk);
      if (b.named().length) await b.records.restore(1);
      await finishLogged(b.cases, NOW);
      const words = one(b).page.history.filter((h) => h.added === HAD).length;
      assert.deepEqual([asaOf(one(b).page.draft), asaOf(one(b).entry), words], [4, 4, 1], `${how} ${k}`);
    }
});

test("S-552: on the old stores, Restore previous and Reset end with the same match; nothing is joined while the filing record is unread", async () => {
  const lists = { pages: [page("p1", ID)], log: [row(ID, "2026-12-01", { asa: 4 })], trash: [], filing: { [ID]: heldBy } };
  for (const part of ["log", "pages"] as const) {
    const d = await oldPhone(lists);
    await new IosStorage(d).setItem(OLD_KEYS[part], "{");
    const a = await old(d);
    await finishLogged(a.cases, NOW);
    await a[part].recoverPrevious();
    assert.deepEqual([asaOf(one(a).page.draft), asaOf(one(a).entry), one(a).page.history.at(-1)!.added], [4, 4, HAD], part);
    const b = await old(a.disk);
    assert.equal(same(b.lists()), same(a.lists()), `${part}, saved`);
  }
  // The filing record cannot be read: what was sent is not known, so the pair waits for it.
  for (const how of ["recoverPrevious", "startFresh"] as const) {
    const d = await oldPhone(lists);
    await new IosStorage(d).setItem(OLD_KEYS.filing, "{");
    await new IosStorage(d).setItem(OLD_KEYS.log, "{");
    const a = await old(d);
    await a.log.recoverPrevious();
    assert.deepEqual([asaOf(one(a).page.draft), asaOf(one(a).entry)], [2, 4], "not joined");
    await a.filing[how]();
    assert.deepEqual([asaOf(one(a).page.draft), asaOf(one(a).entry)], [4, 4], how);
  }
});

test("S-552: on the old stores a match the phone refuses does not fail the restore, and the next launch does it", async () => {
  const d = await oldPhone({ pages: [{ ...page("p1", ID), notes: "long ".repeat(300) }], log: [row(ID, "2026-12-01", { asa: 4 })], trash: [], filing: {} });
  await new IosStorage(d).setItem(OLD_KEYS.log, "{");
  const a = await old(d);
  a.raw.refuse = (_, __, key) => !!recordNumber(key) || key.startsWith(OLD_KEYS.pages);
  await a.log.recoverPrevious();
  assert.deepEqual([asaOf(one(a).page.draft), asaOf(one(a).entry), a.log.snapshot().error], [2, 4, null]);
  const b = await old(a.disk);
  await finishLogged(b.cases, NOW);
  assert.deepEqual([asaOf(one(b).page.draft), asaOf(one(b).entry)], [4, 4]);
});

test("S-552: Restore in Recovery does it", async (t) => {
  const { data } = appStores(t, (await damaged()).disk);
  await data.caseRecords.load();
  const s = screen("features/Recovery.tsx", data);
  press(s.draw(), `Restore ${ID}`);
  await press(s.draw(), "Confirm recovery action");
  const [p, r] = [data.workspaceStore.snapshot().data[0], data.acgmeCaseStore.snapshot().data[0]];
  assert.deepEqual([asaOf(p.draft), asaOf(r), p.history.at(-1)!.added], [4, 4, HAD]);
});

test("S-552: on the case records Reset and Remove end with the match too, so no page says it is logged with no entry", async () => {
  const stores = (a: Launch) => ({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash }) as unknown as FilingStores;
  const settled = async (a: Launch, what: string) => {
    const b = await launch(a.disk);
    await finishLogged(b.cases, NOW);
    assert.equal(same(b.lists()), same(a.lists()), `${what}: nothing left for the next launch`);
  };
  const a = await launch(await oldPhone({ pages: [page("p1", ID)], log: [row(ID)], trash: [], filing: {} }));
  await a.log.startFresh();
  assert.deepEqual([one(a).page.loggedAt, a.lists().filing[ID]?.status], [undefined, "held"], "can be logged again, and is checked first");
  await settled(a, "Reset case log");
  const b = await launch(await oldPhone({ pages: [page("p1", ID)], log: [], trash: [], filing: { [ID]: submitted } }));
  await resetFilings(stores(b), NOW);
  assert.deepEqual([one(b).page.loggedAt, b.lists().filing[ID].status], [undefined, "held"]);
  await settled(b, "Reset ACGME filing status");
  // A page with no entry waits while another case is unread; Remove ends the wait.
  const c = await launch(await oldPhone({ pages: [page("p1", ID)], log: [row("G-BBBBB")], trash: [], filing: {} }));
  const n = c.disk.keys().map((k) => recordNumber(k)?.n).find((x) => x && c.disk.text(recordKey(x))!.includes("G-BBBBB"))!;
  c.disk.manifest[recordKey(n)] = "{";
  const d = await launch(c.disk);
  await d.records.remove([n]);
  assert.equal(one(d).page.loggedAt, undefined);
  await settled(d, "Remove");
});

const facts = (c: AcgmeCase) => [asaOf(c), (c as ProcedureCase).emergency, c.ageBand];

test("S-553: an edit of the site leaves the entry's class and band as they were, from every screen and on both back ends", async () => {
  let seen = 0;
  for (const open of [(d: Disk) => launch(d), old])
    for (const logged of [true, false])
      for (const asks of [["asa", "ageBand"], ["asa"], ["ageBand"], []] as ("asa" | "ageBand")[][])
        for (const note of [undefined, "Finish: Site", "Finish: Site, ASA class", "Imported from a CSV: check the technique"])
          for (const way of ["log sheet", "Wrap up"]) {
            // With every question open the page holds nobody's values. A page not logged that was answered counts (S-456).
            if (!logged && asks.length < 2) continue;
            // An entry that owes the class itself takes the page's answer.
            if (note?.includes("ASA") && !asks.includes("asa")) continue;
            const entry = row(ID, "2026-12-01", { asa: 4, emergency: true, ageBand: "≥65 years", ...(note ? { reconcile: [note] } : {}) });
            const p: GasCase = { ...page("p1", ID, logged), ...(asks.length ? { asks: confirmAsks(asks) } : {}) };
            const a = await open(await oldPhone({ pages: [p], log: [entry], trash: [], filing: {} }));
            if (way === "log sheet") await changeSite(a);
            else await editPages(a.cases, (v) => v.map(answer("site", "West")));
            const at = `${logged}, ${asks}, ${note}, ${way}`;
            assert.deepEqual(facts(one(a).entry), [4, true, "≥65 years"], at);
            assert.deepEqual(one(a).page.asks?.map((x) => x.field) ?? [], asks, `${at}: still asked`);
            assert.equal(one(a).page.draft.site, "West");
            seen++;
          }
  assert.equal(seen, 72);
});

test("S-553: an answer given in the edit still goes on the entry, also when it is the value that stood in its place", async () => {
  for (const open of [(d: Disk) => launch(d), old])
    for (const logged of [true, false])
      for (const value of [2, 3])
        for (const way of ["log sheet", "Wrap up"]) {
          const entry = row(ID, "2026-12-01", { asa: 4, reconcile: ["Finish: Site"] });
          const p = { ...page("p1", ID, logged), asks: confirmAsks(["asa"]) };
          const a = await open(await oldPhone({ pages: [p], log: [entry], trash: [], filing: {} }));
          const say = answer("asa", String(value));
          if (way === "log sheet") await editCaseFields(a.cases, "p1", say, (b, c) => savedFields("asa", b, c));
          else await editPages(a.cases, (v) => v.map(say));
          assert.deepEqual([asaOf(one(a).entry), one(a).page.asks ?? []], [value, []], `${logged}, ${value}, ${way}`);
        }
});

// ---- Progress ----

const LAST_YEAR: Residency = { start: "2024-07-01", years: 3 };
const BRAIN = "Intracerebral procedures";
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
type Data = ReturnType<typeof appStores>["data"];
const words = (tree: Tree) => tree.filter((x) => x.type === "Txt" || x.type === "Notice").map((x) => textIn(x).replace(/\s+/g, " ").trim());
const LETTERS = "23456789ABCDEFGHJKLM";
const brains = (n: number, open: number) =>
  Array.from({ length: n }, (_, i) =>
    row(`G-${LETTERS[Math.floor(i / 20)]}${LETTERS[i % 20]}222`, "2026-10-01", {
      category: i < open ? "Intracerebral, open vascular" : "Intracerebral, endovascular",
    } as Partial<AcgmeCase>),
  );
const unsaid = (n: number) =>
  Array.from({ length: n }, (_, i): CaseRecord => ({ id: `o${i}`, month: "2026-10", ageMonths: 600, asa: 2, emergency: false, procedure: "Synthetic", techniques: ["general"], credits: ["brain"], note: "" }));
const others = Object.fromEntries(requirements.filter(([id]) => id !== "brain").map(([, , min, ruleId]) => [ruleId, min]));

async function app(t: TestContext, { log = [], counts = others, today = new Date(2026, 11, 23, 12) }: { log?: AcgmeCase[]; counts?: Record<string, number>; today?: Date }) {
  t.mock.reset();
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: today });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.acgmeCaseStore.update(() => log);
  await data.startingTotalsStore.update(() => startingTotals("2026-09-01", counts, new Date(2026, 8, 1, 18), null));
  await data.preferencesStore.update((p) => ({ ...p, residencyStart: LAST_YEAR.start, residencyYears: "3" as const }));
  return { data, progress: progressScreen(data) };
}
const weekly = (data: Data, today = TODAY) => screen("app/weekly-review.tsx", data, { "features/QuickLog": { localDate: () => today } }).draw();
const ring = (data: Data) =>
  textIn(
    screen("app/(tabs)/today/index.tsx", data, {
      "features/today/todayView": todayView,
      "features/AppLock": { useLock: () => ({ locked: false }) },
      "features/QuickLog": { localDate: () => TODAY, summary: () => "" },
    }).draw().filter((x) => x.type === "ChartValue"),
  );
const card = (tree: Tree, title = BRAIN) => {
  const parts = [tree.find((n) => n.type === "Card" && [n.props.children].flat().some((x: any) => x?.type === "Progress" && x.props.label === title))!.props.children].flat();
  return { bar: parts.find((x: any) => x?.type === "Progress").props, lines: parts.filter((x: any) => x?.type === "Txt").map(textIn) as string[] };
};

test("S-556: what every split of ACGME's own number decides is said on Progress, Today and the weekly review", async (t) => {
  for (const [acgme, cases, open, group, line] of [
    [5, 40, 0, "Behind · 1", "0 open of 45, 5 unclassified; a majority of 20 needs up to 11 more open · "],
    [5, 40, 38, null, "Met · "],
    [18, 12, 0, "Not known · 1", "Expected 17 by today · check on ACGME how many were open: a majority of 20 is 11 · "],
  ] as const) {
    const { data, progress } = await app(t, { log: brains(cases, open), counts: { ...others, intracerebral: acgme } });
    const at = `${acgme} and ${open} of ${cases}`;
    const said = words(progress.folded());
    assert.equal(said.includes(group ? "14 of 15" : "15 of 15"), true, at);
    assert.deepEqual(said.filter((x) => /^(Behind|Not known|On pace) · /.test(x)), group ? [group] : [], at);
    const { bar, lines } = card(progress.draw());
    assert.ok(lines[1].startsWith(line), lines[1]);
    assert.deepEqual([bar.value, bar.start, bar.owed], [acgme + cases, acgme, group === "Behind · 1" ? 11 : 0], at);
    const week = words(weekly(data));
    assert.equal(week.includes("Every minimum is on pace or met."), !group, at);
    assert.equal(week.includes(`${BRAIN}: ${line.replace(" · ", ".")}`), group === "Behind · 1", week.join("\n"));
    assert.match(ring(data), group === "Behind · 1" ? /93%/ : /100%/, at);
  }
});

test("S-556: generated numbers: a row with ACGME's number stands where every split of it stands, and is not known only when splits differ", () => {
  const seen: Record<string, number> = {};
  const base = { id: "brain", ruleId: "intracerebral", title: BRAIN };
  const inGas = new Map<string, string>();
  for (let count = 0; count <= 30; count += 3)
    for (let cases = 0; cases <= 42; cases += 3)
      for (let open = 0; open <= cases; open++)
        for (const old of [0, 2])
          for (const minimum of [20, 30])
            for (const today of ["2024-08-01", "2025-12-01", TODAY, null]) {
              const completed = count + cases + old;
              const r: RequirementRow = { ...base, minimum, completed, open, unclassified: count + old, fromAcgme: { count, asOf: "2026-09-01" } };
              const stand = (x: RequirementRow) => (today ? paceRows([x], LAST_YEAR, today)[0].status : withoutPace([x])[0].status);
              // The same cases in Gas, with nothing unsaid (S-542's own rule).
              const known = (all: number) => {
                const key = [completed, all, minimum, today].join();
                if (!inGas.has(key)) inGas.set(key, stand({ ...base, minimum, completed, open: all, unclassified: 0 }));
                return inGas.get(key)!;
              };
              const splits = new Set(Array.from({ length: count + old + 1 }, (_, k) => known(open + k)));
              const at = `${count} + ${open} of ${cases}, ${old} older, ${minimum}, ${today}`;
              const status = stand(r);
              assert.equal(status, splits.size === 1 ? [...splits][0] : completed >= minimum || today ? "unsure" : "not met", at);
              assert.equal(openNotKnown(r) && majorityShort(r), false, at);
              seen[status] = (seen[status] ?? 0) + 1;
            }
  for (const status of ["met", "behind", "majority short", "on pace", "unsure", "not met"]) assert.ok(seen[status] > 50, `${status}: ${seen[status]}`);
});

test("S-556: where ACGME's own number leaves the open majority open, no screen says that fewer cases finish it than may be needed", async (t) => {
  // 12 on ACGME, none here: 8 more make 20, but if none of the 12 were open it takes 11.
  const { data, progress } = await app(t, { counts: { ...others, intracerebral: 12 } });
  assert.match(card(progress.folded()).lines[1], / · check on ACGME how many were open: a majority of 20 is 11 · .* · at least 1\.3 a month to reach the minimum · /);
  assert.ok(weekly(data).some((x) => x.props.accessibilityLabel === `${BRAIN}, 5 behind, at least 1.3 a month to finish`));
  // "At least" exactly when some split of the unsaid cases takes more than the number that is named; "up to" when all take it or less.
  const base = { id: "brain", ruleId: "intracerebral", title: BRAIN };
  for (const minimum of [20, 30])
    for (let completed = 0; completed <= 30; completed++)
      for (let open = 0; open <= completed; open++)
        for (let count = 0; count <= completed - open; count++) {
          const row = { ...base, minimum, completed, open, unclassified: count, fromAcgme: { count, asOf: "2026-09-01" } };
          const [r] = paceRows([row], LAST_YEAR, TODAY);
          if (!r.missing) continue;
          const takes = (all: number) => Math.max(minimum - completed, 11 - all, 0);
          const want = takes(open) > r.missing ? "at least " : takes(open + count) < r.missing ? "up to " : "";
          assert.equal(/^(at least |up to )?/.exec(needWords(r, "finish"))![0], want, JSON.stringify(row));
        }
});

test("S-557: with the role set to student while Progress is open, the Log tab draws the case log", async (t) => {
  const { data } = await app(t, {});
  const log = screen("app/(tabs)/log/index.tsx", data);
  const has = () => ["ProgressView", "QuickLogProvider", "OlderHistory", "Segmented"].filter((type) => log.draw().some((x) => x.type === type));
  log.draw().find((x) => x.type === "Segmented")!.props.onChange("progress");
  assert.deepEqual(has(), ["ProgressView", "Segmented"]);
  await data.preferencesStore.update((p) => ({ ...p, role: "student" as const }));
  assert.deepEqual(has(), ["QuickLogProvider", "OlderHistory"]);
  assert.ok(button(log.draw(), "Log a case"));
  await data.preferencesStore.update((p) => ({ ...p, role: "resident" as const }));
  assert.deepEqual(has(), ["ProgressView", "Segmented"]);
});

test("S-558: with less than a month left a card names what is missing, not a rate, and never asks for more than that", async (t) => {
  const { data, progress } = await app(t, { today: new Date(2027, 5, 30, 12), counts: { ...others, epidural: 0, spinal: 39 } });
  assert.match(card(progress.folded(), "Epidural anesthesia").lines[1], / · 40 more to reach the minimum · /);
  const week = weekly(data, "2027-06-30");
  assert.ok(week.some((x) => x.props.accessibilityLabel === "Epidural anesthesia, 40 behind, 40 more to finish"), week.map((x) => x.props.accessibilityLabel).filter(Boolean).join("\n"));
  for (const tree of [progress.folded(), week]) assert.equal(words(tree).some((x) => /a month/.test(x)), false);
  // Every day of the last half year, and after it.
  for (let back = 185; back >= -30; back--) {
    const today = addDays("2027-07-01", -back);
    for (const completed of [0, 30, 39]) {
      const [r] = paceRows([{ id: "x", ruleId: "epidural", title: "x", minimum: 40, completed }], LAST_YEAR, today);
      const asked = Number(/^[\d.]+/.exec(needWords(r, "finish"))![0]);
      assert.ok(asked <= 40 - completed, `${today}: ${asked} of ${40 - completed}`);
      assert.equal(r.perMonth === null, back < 30.44, today);
    }
  }
});

test("S-580: the monthly rate says up to where the cases that do not say could make it smaller, on Progress and Weekly review alike", async (t) => {
  for (const [cases, open, older, rate, need] of [
    // The row's own example: 10 cases, none known to be open.
    [9, 0, 1, "up to 1.8 a month", "0 open of 10, 1 unclassified; a majority of 20 needs up to 11 more open"],
    [10, 0, 0, "1.8 a month", "0 open of 10; a majority of 20 needs 11 more open"],
    // The number itself is what is missing: no case that does not say makes it smaller.
    [8, 0, 1, "1.8 a month", null],
  ] as const) {
    const { data, progress } = await app(t, { log: brains(cases, open) });
    await data.caseStore.update(() => unsaid(older));
    const at = `${open} of ${cases}, ${older} older`;
    const { lines } = card(progress.folded());
    assert.ok(lines[0].includes(` · ${rate} to reach the minimum · `), `${at}: ${lines[0]}`);
    assert.equal(lines[0].includes(need ?? "more open"), !!need, at);
    const week = weekly(data);
    assert.ok(words(week).includes(`${rate} to finish`), `${at}: ${words(week).join("\n")}`);
    assert.ok(week.some((x) => x.props.accessibilityLabel?.endsWith(` behind, ${rate} to finish`)), at);
  }
  // "Up to" exactly when fewer would do if they were all open.
  for (let completed = 0; completed <= 40; completed++)
    for (let open = 0; open <= completed; open++)
      for (let unclassified = 0; unclassified <= completed - open; unclassified++) {
        const [r] = paceRows([{ id: "brain", ruleId: "intracerebral", title: BRAIN, minimum: 20, completed, open, unclassified }], LAST_YEAR, TODAY);
        if (!r.missing) continue;
        const best = Math.max(20 - completed, openOwed({ completed, open: open + unclassified }));
        assert.equal(needWords(r, "finish").startsWith("up to "), best < r.missing, majorityWords(r));
      }
});

// ---- The calendar ----

const feed = (...events: [title: string, from: string, to: string][]) =>
  parseFeed(
    ["BEGIN:VCALENDAR", ...events.flatMap(([title, from, to], i) => {
      const when = (x: string) => (x.includes("T") ? `:${x.replace(/[-:]/g, "")}00` : `;VALUE=DATE:${x.replace(/-/g, "")}`);
      return ["BEGIN:VEVENT", `UID:${i}`, `DTSTART${when(from)}`, `DTEND${when(to)}`, `SUMMARY:${title}`, "END:VEVENT"];
    }), "END:VCALENDAR"].join("\r\n"),
    { source: "f", today: TODAY, tz: "America/New_York" },
  ).shifts;
/** All-day entries end on the day after their last. */
const BLOCK = ["Cardiac Anesthesia Rotation", "2026-12-01", "2027-01-04"] as [string, string, string];
const own: Rotation = { id: "c", name: "Cardiac", service: "Cardiac", start: "2026-12-01", end: "2027-01-03" };
const line = (events: [string, string, string][], mine: Rotation[] = []) => rotationLine("cardiac", knownRotations(mine, feed(...events)), TODAY);

test("S-555: a vacation of two days or more on the calendar takes over the rotation line, over the calendar's block and the resident's own", () => {
  const NOW_ON = "On now: Cardiac, to Sun 3 Jan 2027";
  const daily = (title: string, from: string, days: number) => Array.from({ length: days }, (_, i): [string, string, string] => [title, addDays(from, i), addDays(from, i + 1)]);
  const timed = (title: string, from: string, days: number) => Array.from({ length: days }, (_, i): [string, string, string] => [title, `${addDays(from, i)}T07:00`, `${addDays(from, i)}T17:00`]);
  assert.equal(line([BLOCK]), NOW_ON);
  for (const [what, events, want] of [
    ["the row's own", [["Vacation", "2026-12-21", "2026-12-28"]], "Coming up: Cardiac, from Mon 28 Dec"],
    ["an entry a day", daily("Vacation", "2026-12-21", 7), "Coming up: Cardiac, from Mon 28 Dec"],
    ["timed entries", timed("PTO", "2026-12-21", 7), "Coming up: Cardiac, from Mon 28 Dec"],
    ["one timed entry", [["Vacation", "2026-12-21T07:00", "2026-12-27T17:00"]], "Coming up: Cardiac, from Mon 28 Dec"],
    ["leave", [["Parental leave", "2026-12-22", "2026-12-24"]], "Coming up: Cardiac, from Thu 24 Dec"],
    ["away, a week or more", [["Away", "2026-12-20", "2026-12-29"]], "Coming up: Cardiac, from Tue 29 Dec"],
    ["later", [["Vacation", "2026-12-28", "2026-12-30"]], "On now: Cardiac, to Sun 27 Dec"],
    ["to the end of the block", [["Vacation", "2026-12-23", "2027-01-04"]], ""],
    ["one day", daily("Vacation", TODAY, 1), NOW_ON],
    ["one timed day into the next", [["Leave", `${TODAY}T17:00`, "2026-12-24T07:00"]], NOW_ON],
    ["a weekend", daily("Off", "2026-12-26", 2), NOW_ON],
    ["days off", daily("Day off", "2026-12-22", 3), NOW_ON],
    ["post-call", daily("Post-call", "2026-12-22", 2), NOW_ON],
    ["an away rotation", [["Away rotation: Cardiac", "2026-12-20", "2027-01-04"]], NOW_ON],
  ] as [string, [string, string, string][], string][]) {
    if (what !== "an away rotation") assert.equal(line([BLOCK, ...events]), want, what);
    assert.equal(line(events, [own]), want, `${what}, over his own`);
  }
});

test("S-555: an entry about vacations, or a rotation away, takes nobody off the rotation", () => {
  const NOW_ON = "On now: Cardiac, to Sun 3 Jan 2027";
  const week = (title: string): [string, string, string] => [title, "2026-12-21", "2026-12-28"];
  for (const title of [
    "Vacation bids open", "Vacation picks", "Vacation swap", "PTO accrual reminder", "Clean PTO forms", "ICU (vacation ineligible)", "Return from vacation", "Back from leave", "Last day before vacation", "Can leave at 3 pm",
    "Vacation blackout", "No vacation", "No vacation or leave", "Vacation requests due", "PTO requests due", "Vacation request deadline", "Vacation coverage",
    "Covering vacation: Cardiac OR", "Coverage for PTO", "Covering for leave", "Vacation relief - Cardiac", "Vacation call pool", "Leave early",
    "Away - CHOP cardiac", "Away: Children's cardiac", "Cardiac (away)", "Away month", "Away site",
  ]) {
    assert.equal(line([BLOCK, week(title)]), NOW_ON, title);
    assert.equal(line([week(title)], [own]), NOW_ON, `${title}, over his own`);
    assert.equal(line([BLOCK, [title, BLOCK[1], BLOCK[2]]]), NOW_ON, `${title}, all month`);
  }
  for (const title of [
    "Vacation", "Vacation (no call)", "Vacation due to a wedding", "No call - vacation", "Vacation (Smith covering)", "PTO", "Annual leave", "Maternity leave, due any day", "Leave of absence",
    "Sick leave", "Conference leave", "Away", "Away: family", "Away: Orlando", "Away - Maine", "Away: girls trip",
  ])
    for (const got of [line([BLOCK, week(title)]), line([week(title)], [own])]) assert.equal(got, "Coming up: Cardiac, from Mon 28 Dec", title);
});

test("S-555: a week away does not take the calendar's block with it, wherever the block starts", () => {
  for (const title of ["Away", "Away: family", "Vacation"])
    for (const from of ["2026-12-14", "2026-12-21"])
      for (const start of ["2026-12-14", "2026-12-21", "2026-12-23"])
        assert.equal(line([[title, from, "2026-12-28"], [BLOCK[0], start, "2027-01-18"]]), "Coming up: Cardiac, from Mon 28 Dec", `${title} ${from}, block ${start}`);
});

test("S-555: a leave with no real end is read at once", () => {
  const shifts = feed(BLOCK, ["Medical leave", "2026-12-20", "9999-12-31"]);
  const took = cpuMs(() => assert.equal(rotationLine("cardiac", knownRotations([], shifts), TODAY), ""));
  assert.ok(took < 1000, `${took} ms`);
});

test("S-555: generated calendars: a day is on the rotation exactly when no run of two named days holds it", () => {
  let seed = 555;
  const upTo = (n: number) => Math.floor(((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * (n + 1));
  const first = new Set<string>();
  for (let round = 0; round < 300; round++) {
    const named = Array.from({ length: 34 }, (_, i) => addDays("2026-12-01", i)).filter(() => upTo(9) < 4);
    const at = new Set(named);
    const away = (d: string) => at.has(d) && (at.has(addDays(d, -1)) || at.has(addDays(d, 1)));
    const said = line([BLOCK, ...named.map((d): [string, string, string] => [upTo(1) ? "Vacation" : "Annual leave", d, addDays(d, 1)])]);
    assert.equal(said.startsWith("On now"), !away(TODAY), `${named} | ${said}`);
    first.add(said.slice(0, 6));
  }
  assert.ok(first.size >= 2);
});

test("S-555: Progress draws it", async (t) => {
  const { data, progress } = await app(t, { counts: {} });
  const feeds = [{ id: "f", label: "Synthetic", host: "cal.example.test", connectedAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" }];
  await data.scheduleStore.update(() => ({ feeds, shifts: feed(BLOCK, ["Vacation", "2026-12-21", "2026-12-28"]) }));
  assert.ok(card(progress.folded(), "Cardiac surgery").lines.includes("Coming up: Cardiac, from Mon 28 Dec"));
});

test("S-559: only a title that names in-house duty is a workday without a case; a personal entry is not", () => {
  const n = (title: string) => {
    const shifts: Shift[] = feed([title, "2026-12-21T17:00", "2026-12-22T07:00"]);
    // S-602: a personal title is no call for the classifier either, or one the workday count knows for itself.
    assert.deepEqual([shifts.length, shifts[0].kind], [1, classify(title).kind], title);
    const feeds = [{ id: "f", label: "Synthetic", host: "cal.example.test", connectedAt: "", updatedAt: "" }];
    return workdaysWithoutCase({ feeds, shifts } as Parameters<typeof workdaysWithoutCase>[0], [], [], TODAY);
  };
  for (const title of ["Date night", "Call mom", "Call schedule due", "Game night", "Movie night", "Call the bank", "Zoom call", "OB call schedule due", "Night call requests due", "Overnight trip", "24 hour fitness", "Family call", "Call plumber",
    "Friday night", "Sunday night dinner", "Overnight stay", "Swing night", "Children's night", "Call mom on Sunday", "Text or call mom", "Night call swap", "OB call swap",
    "Night float didactics", "Night call lecture", "Night float M&M", "Overnight simulation"])
    assert.equal(n(title), 0, title);
  for (const title of ["Night call", "Call", "On call", "OB call", "OB Night Call", "Peds, In-House Call", "Weekend call", "Late call", "Night float", "Night float week 2", "Night shift", "24h call", "24 hr", "CA-2 call", "1st call", "Call 1", "Call - Main", "Main OR call", "L&D night", "Cardiac call (in house)", "Overnight", "Memorial night call",
    "Sunday call", "Saturday call", "Fri call", "Late call on Sunday", "Christmas call", "Call A", "Call B", "Team A call", "OB and OR call", "OB & Main call", "OB/PACU call", "Children's call", "Children’s call",
    "Neurosurgery call", "Obstetrical call", "Swing call", "Fellow call", "Late stay call", "Call - Room 4", "OR call room 12", "Call 5p to 7a", "5 pm call", "Call until 11 pm", "East campus call", "Smith, OB Call", "OB call Smith"]) {
    assert.equal(classify(title).kind, "callIn", title);
    assert.equal(n(title), 1, title);
  }
});

test("S-591, S-602: home life in the calendar's words is no work, by itself or with its name taken out", () => {
  const days = (title: string, at = ["2026-12-21T08:00", "2026-12-21T17:00"]) => {
    const shifts: Shift[] = feed([title, at[0], at[1]]);
    const feeds = [{ id: "f", label: "Synthetic", host: "cal.example.test", connectedAt: "", updatedAt: "" }];
    return [workdaysWithoutCase({ feeds, shifts } as Parameters<typeof workdaysWithoutCase>[0], [], [], TODAY), shifts[0].title];
  };
  for (const title of ["Package delivery", "Escape room", "Dinner or movie", "Living room paint", "Call Mom", "Call Dentist", "Overnight Stay"])
    assert.equal(days(title)[0], 0, title);
  for (const title of ["Main OR", "main or", "Cardiac or thoracic", "Room 4", "Labor and delivery", "Smith or Jones OR 4"]) assert.equal(days(title)[0], 1, title);
  assert.deepEqual(days("Call Smith"), [1, "Call"], "the name is not kept");
});

test("S-603, S-604: a long entry Gas does not know gives way to the rotation, words for leave are leave, and an ICU month is one", () => {
  const cardiac: [string, string, string] = ["Cardiac", "2026-12-21", "2027-01-18"];
  for (const title of ["Interview season", "Winter schedule"])
    assert.equal(line([[title, "2026-12-14", "2026-12-28"], cardiac]), "On now: Cardiac, to Sun 17 Jan 2027", title);
  for (const title of ["Vac", "LOA", "FMLA", "Out of office", "Honeymoon", "Time off"])
    assert.equal(line([[title, "2026-12-21", "2026-12-28"], cardiac]), "Coming up: Cardiac, from Mon 28 Dec", title);
  for (const title of ["PICU", "NICU", "CVICU", "Cardiac ICU", "ICU block 3"])
    assert.equal(knownRotations([], feed([title, "2026-12-14", "2027-01-11"]))[0].service, "Critical care", title);
});
