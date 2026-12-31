/**
 * S-354 and S-355: the totals ACGME shows, typed on Progress, over the app's own screens and stores: the sheet, the four
 * places that say a count, and an older copy of a case brought back. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { nextFiling, type FilingState } from "../content/acgme/filingStatus";
import { fromCaseRecord } from "../content/acgme/migrate";
import { rules } from "../content/acgme/rules";
import { startingTotals } from "../content/acgme/startingTotals";
import { requirements, type CaseRecord } from "../content/cases";
import * as logView from "../features/log/logView";
import * as todayView from "../features/today/todayView";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, button, press, progressScreen, screen, textIn } from "./helpers/screen";

const LOG = "app/(tabs)/log/index.tsx";
const SHEET = "features/log/StartingTotalsSheet.tsx";
type App = Awaited<ReturnType<typeof open>>;
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
const at = (d: number, hour = 12) => new Date(2026, 11, d, hour);
const day = (d: number) => `2026-12-${String(d).padStart(2, "0")}`;
const setClock = (t: TestContext, now: Date) => {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now });
};
const spinal = (id: string, d: number, more: Partial<AcgmeCase> = {}) => row(id, day(d), { anesthesia: ["Spinal"], ...more } as Partial<AcgmeCase>);
const words = (tree: Tree) => tree.filter((n) => n.type === "Txt" || n.type === "Notice").map((n) => textIn(n).replace(/\s+/g, " ").trim());

async function open(t: TestContext, now: Date, disk = new Disk()) {
  setClock(t, now);
  const { data } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const log = screen(LOG, data);
  const view = progressScreen(data);
  // T-C3.6b: drawn over Progress, as on the web and Android; the iPhone's own page is in sheet-route-c36b.test.ts.
  const sheet = screen(SHEET, data, { "content/shell": { nativeSheetOn: () => false } });
  const progress = () => {
    log.draw().find((n) => n.type === "Segmented")!.props.onChange("progress");
    assert.equal(log.draw().filter((n) => n.type === "ProgressView").length, 1);
    return view.draw();
  };
  return {
    data,
    totals: () => data.startingTotalsStore.snapshot().data,
    draw: () => sheet.draw("StartingTotalsEntry"),
    openSheet: () => press(sheet.draw("StartingTotalsEntry"), data.startingTotalsStore.snapshot().data ? "ACGME totals" : "Start from your ACGME totals"),
    type: (label: string, text: string) => {
      const field = sheet.draw("StartingTotalsEntry").find((n) => n.type === "Field" && n.props.label.startsWith(label));
      assert.ok(field, label);
      field.props.onChange(text);
    },
    progress,
    /** What Progress draws for one row: its bar, and every line in its card. */
    row: (title: string) => {
      const card = progress().find((n) => n.type === "Card" && [n.props.children].flat().some((x: any) => x?.type === "Progress" && x.props.label === title))!;
      const bar = [card.props.children].flat().find((x: any) => x?.type === "Progress");
      return { value: bar.props.value as number, lines: [card.props.children].flat().filter((x: any) => x?.type === "Txt").map(textIn) as string[] };
    },
  };
}
const residency = (app: App, start = "2024-07-01", years: "3" | "4" = "3") =>
  app.data.preferencesStore.update((p) => ({ ...p, residencyStart: start, residencyYears: years }));

test("S-355: totals typed on Progress start its rows; Clear and Undo; Clear gives today's rows back exactly", async (t) => {
  const app = await open(t, at(21, 18));
  await residency(app);
  await app.data.acgmeCaseStore.update(() => [spinal("G-22222", 18), spinal("G-33333", 10)]);
  const before = JSON.stringify(app.progress());
  assert.match(before, /Counts are Gas's own, not ACGME's/);
  assert.equal(app.draw().some((n) => n.type === "CaseEditorSheet"), false);

  app.openSheet();
  const sheet = app.draw();
  assert.equal(sheet.find((n) => n.type === "CaseEditorSheet")!.props.title, "Totals ACGME shows today");
  const fields = sheet.filter((n) => n.type === "Field");
  assert.deepEqual(fields.map((n) => n.props.label), ["Day ACGME showed these (YYYY-MM-DD)", ...requirements.map(([, title, min]) => `${title} (minimum ${min})`)]);
  assert.equal(fields[0].props.value, day(21));
  assert.ok(fields.slice(1).every((n) => n.props.keyboard === "number-pad" && n.props.value === ""));
  assert.ok(sheet.find((n) => n.type === "CaseEditorSheet")!.props.dirty === false);
  // Gas never says it read them.
  assert.ok(words(sheet).some((x) => x.startsWith("Read the numbers on ACGME and type them now.")));

  await assert.rejects(async () => press(app.draw(), "Save totals"), /Type at least one number/);
  app.type("Spinal anesthesia", "31");
  app.type("Epidural anesthesia", "0");
  assert.equal(app.draw().find((n) => n.type === "CaseEditorSheet")!.props.dirty, true);
  await press(app.draw(), "Save totals");
  assert.deepEqual(app.totals(), { asOf: day(21), cutoff: at(21, 18).toISOString(), counts: { spinal: 31, epidural: 0 } });
  assert.equal(app.draw().some((n) => n.type === "CaseEditorSheet"), false);

  assert.equal(app.row("Spinal anesthesia").value, 31);
  assert.equal(app.row("Spinal anesthesia").lines[0], "31 from ACGME on 21 Dec + 0 in Gas");
  assert.match(app.row("Spinal anesthesia").lines[1], / · in Gas this year 2 · ACGME PR 4\.4\.c\.9\.a$/);
  assert.equal(app.row("Epidural anesthesia").lines[0], "0 from ACGME on 21 Dec + 0 in Gas");
  assert.match(app.row("Cesarean deliveries").lines[0], / · this year 0 · ACGME PR/);
  const said = words(app.progress());
  assert.ok(said.includes("2 cases dated on or before 21 Dec join when they are filed."), said.join("\n"));
  assert.ok(said.some((x) => x.startsWith("A minimum you gave an ACGME total starts from it.")));
  assert.equal(said.some((x) => /Counts are Gas's own/.test(x)), false);

  app.openSheet();
  await press(app.draw(), "Clear these totals");
  assert.equal(app.totals(), null);
  assert.equal(JSON.stringify(app.progress()), before);
  const undo = app.draw().find((n) => n.type === "Toast")!;
  assert.equal(undo.props.message, "ACGME totals cleared.");
  undo.props.onUndo();
  await app.data.startingTotalsStore.update((x) => x); // after the Undo's own write
  assert.equal(app.draw().some((n) => n.type === "Toast"), false);
  assert.deepEqual(app.totals()?.counts, { spinal: 31, epidural: 0 });
  assert.equal(app.totals()?.cutoff, at(21, 18).toISOString());
});

test("S-355: a decimal, a nested number above its parent and a later date save nothing and say why beside the field", async (t) => {
  const app = await open(t, at(21, 18));
  app.openSheet();
  const refused = async (why: RegExp) => {
    await assert.rejects(async () => press(app.draw(), "Save totals"), why);
    assert.equal(app.totals(), null);
    assert.ok(words(app.draw()).some((x) => why.test(x)), "said in the sheet too");
  };
  app.type("Spinal anesthesia", "3.5");
  assert.equal(words(app.draw()).some((x) => /whole number/.test(x)), false, "not before Save is tapped");
  await refused(/Enter a whole number/);
  app.type("Spinal anesthesia", "3");
  app.type("Cardiopulmonary bypass", "11");
  await refused(/Type this number too: Cardiopulmonary bypass is part of it/);
  app.type("Cardiac surgery", "10");
  await refused(/At most 10, the number for Cardiac surgery/);
  app.type("Cardiac surgery", "12");
  app.type("Day ACGME showed", day(22));
  await refused(/today or earlier/);
  app.type("Day ACGME showed", "2026-12-20");
  await press(app.draw(), "Save totals");
  assert.deepEqual(app.totals(), { asOf: day(20), cutoff: at(21, 0).toISOString(), counts: { spinal: 3, cardiac: 12, "cardiac-cpb": 11 } });
});

test("S-897: a refused Save says why at the row it is about, brings that row into view, and keeps the footer to its button", async (t) => {
  const app = await open(t, at(21, 18));
  app.openSheet();
  const save = async () => {
    const { action, onError } = app.draw().find((n) => n.type === "AsyncButton" && n.props.title === "Save totals")!.props;
    onError("");
    await action().catch((e: Error) => onError(e.message));
  };
  const asked = () => app.draw().filter((n) => n.type === "ShownOnAsk" && n.props.ask);
  const errors = () => app.draw().filter((n) => n.type === "Notice" && n.props.error).map(textIn);
  const said = (tree: Tree) => tree.filter((n) => n.type === "Refused").map((n) => n.props.reason);
  await save();
  assert.deepEqual([said(app.draw()), asked().length], [["Type at least one number, or tap Cancel."], 0], "about no row: at the top");
  app.type("Children under 3 years", "5");
  assert.equal(said(app.draw()).length, 1, "nothing above the box typed in goes");
  app.type("Children under 12", "2");
  await save();
  assert.deepEqual(errors(), ["At most 2, the number for Children under 12 years."]);
  assert.deepEqual(said(app.draw()), []);
  const [row, more] = asked();
  assert.ok(!more, "one row");
  /** The field drawn just over it. */
  const over = (n: Tree[number]) => app.draw().slice(0, app.draw().findIndex((x) => x.type === "ShownOnAsk" && x.props.ask === n.props.ask)).filter((x) => x.type === "Field").at(-1)!.props.label;
  assert.match(over(row), /^Children under 3 years/);
  assert.equal(row.props.over, 64, "with its box");
  const first = row.props.ask;
  await save();
  assert.ok(asked()[0].props.ask > first, "the same reason twice comes into view twice");
  // Typed digit by digit, the parent is too small again on the way: nothing comes into view under the typing.
  app.type("Children under 12", "");
  // C3.7 (S-888 item 74), table procedure: was no error, the parent's own reason in grey.
  assert.deepEqual([asked().length, errors()], [0, ["Type this number too: Children under 3 years is part of it."]]);
  for (const text of ["1", "12", "120"]) {
    app.type("Children under 12", text);
    // C3.7 (S-888 item 74), table procedure: was 0 errors, the reason in grey; every wrong row has the error's own notice.
    assert.deepEqual([asked().length, errors().length], [0, text === "1" ? 1 : 0], text);
    assert.equal(words(app.draw()).some((x) => /At most 1, /.test(x)), text === "1", "it is still said");
  }
  app.type("Day ACGME showed", day(22));
  await save();
  assert.match(errors().join(), /today or earlier/);
  assert.match(over(asked()[0]), /^Day ACGME/);
  app.type("Day ACGME showed", day(21));
  assert.deepEqual(errors(), [], "put right, it goes");
});

test("S-888 (74, 80, 81): in Starting totals every wrong row has its box's edge and its reason as an error, from the first Save on; the first of them comes into view", async (t) => {
  const app = await open(t, at(21, 18));
  app.openSheet();
  const { draw } = app;
  const field = (label: string) => draw().find((n) => n.type === "Field" && n.props.label.startsWith(label))!;
  field("Spinal").props.onChange("3.5");
  field("Epidural").props.onChange("x");
  field("Cardiopulmonary").props.onChange("4");
  const wrong = () => draw().filter((n) => n.type === "Field" && n.props.wrong).map((n) => n.props.label.split(" (")[0]);
  const errors = () => draw().filter((n) => n.type === "Notice" && n.props.error);
  assert.deepEqual([wrong(), errors().length], [[], 0], "not before a Save");
  const { action, onError } = draw().find((n) => n.type === "AsyncButton" && n.props.title === "Save totals")!.props;
  const why = await action().catch((e: Error) => e.message);
  onError(why);
  const three = wrong();
  assert.equal(three.length, 3, three.join());
  assert.equal(errors().length, 3, "each says why, none of them in grey");
  assert.ok(why.startsWith(`${three[0]}: `), "the first from the top is the one said and shown");
  const tree = draw();
  const shown = tree.findIndex((n) => n.type === "ShownOnAsk");
  assert.ok(tree.slice(0, shown).filter((n) => n.type === "Field").at(-1)!.props.label.startsWith(three[0]));
  // The box typed in is under the first: put right by it, that one keeps its room, unseen and unread.
  field("Cardiopulmonary").props.onFocus();
  field("Cardiopulmonary").props.onChange("");
  assert.equal(wrong().length, 2);
  draw();
  const kept = draw().filter((n) => n.props.style?.opacity === 0);
  assert.equal(kept.length, 1);
  assert.deepEqual([kept[0].props["aria-hidden"], kept[0].props.accessibilityElementsHidden, kept[0].props.pointerEvents], [true, true, "none"]);
});

test("S-355: Update opens with the saved numbers and today's date; emptied, it clears; saved unchanged the same day, it keeps its time", async (t) => {
  const app = await open(t, at(21, 18));
  app.openSheet();
  app.type("Spinal anesthesia", "31");
  await press(app.draw(), "Save totals");
  const first = app.totals();
  setClock(t, at(21, 20));
  app.openSheet();
  await press(app.draw(), "Save totals");
  assert.deepEqual(app.totals(), first);
  setClock(t, at(23, 9));
  app.openSheet();
  const tree = app.draw();
  assert.equal(button(tree, "Clear these totals").title, "Clear these totals");
  assert.equal(tree.find((n) => n.type === "Field")!.props.value, day(23));
  assert.ok(words(tree).some((x) => /^These are from 21 Dec\. The date goes with every number, so check them all\.$/.test(x)));
  await press(app.draw(), "Save totals");
  assert.deepEqual(app.totals(), { asOf: day(23), cutoff: at(23, 9).toISOString(), counts: { spinal: 31 } });
  app.openSheet();
  app.type("Spinal anesthesia", "");
  await press(app.draw(), "Save totals");
  assert.equal(app.totals(), null);
});

test("S-355: left open past midnight, the sheet's day follows the clock unless another day was typed, so no case counts twice", async (t) => {
  const filedAt6 = nextFiling(
    { status: "submitted", submittedAt: at(22, 6).toISOString(), mapVersion: 1, fingerprint: "aaaaaaaa" },
    { type: "listRead", at: new Date(2026, 11, 22, 6, 30).toISOString(), found: "M-1", mapVersion: 1 },
  );
  const dayShown = (app: App) => app.draw().find((n) => n.type === "Field")!.props.value;
  // Opened on 21 Dec at 23:00 with a finished case of that day. Gas files it at 06:00; at 07:00 ACGME shows 32 with it.
  for (const retype of [false, true]) {
    const app = await open(t, at(21, 23));
    await app.data.acgmeCaseStore.update(() => [spinal("G-22222", 21)]);
    app.openSheet();
    if (retype) {
      // Changed, then put back to the day it is: that is today too.
      app.type("Day ACGME showed", day(20));
      app.type("Day ACGME showed", day(21));
    }
    assert.equal(dayShown(app), day(21));
    setClock(t, at(22, 7));
    await app.data.filingStore.update(() => ({ "G-22222": filedAt6 }));
    app.type("Spinal anesthesia", "32");
    assert.equal(dayShown(app), day(22));
    await press(app.draw(), "Save totals");
    assert.deepEqual(app.totals(), { asOf: day(22), cutoff: at(22, 7).toISOString(), counts: { spinal: 32 } });
    assert.equal(app.row("Spinal anesthesia").value, 32);
  }
  // A day typed on purpose stays, before midnight and after it.
  const app = await open(t, at(21, 23));
  app.openSheet();
  app.type("Day ACGME showed", day(20));
  setClock(t, at(22, 7));
  assert.equal(dayShown(app), day(20));
  app.type("Day ACGME showed", day(21));
  assert.equal(dayShown(app), day(21));
  app.type("Spinal anesthesia", "31");
  await press(app.draw(), "Save totals");
  assert.deepEqual([app.totals()!.asOf, app.totals()!.cutoff], [day(21), at(22, 0).toISOString()]);
  // Saved with too early a day, it is put right by opening the sheet and saving: the day there is today's.
  app.openSheet();
  await press(app.draw(), "Save totals");
  assert.equal(app.totals()!.asOf, day(22));
});

test("S-354: 40 older cases carried over and not finished are not said to join, on Progress or after a save", async (t) => {
  const app = await open(t, at(23));
  const records = Array.from({ length: 40 }, (_, i): CaseRecord => ({ id: `o${i}`, month: "2025-03", ageMonths: 600, asa: 2, emergency: false, procedure: "Synthetic", techniques: ["spinal"], credits: [], note: "" }));
  const copies = records.map((r) => fromCaseRecord(r));
  await app.data.caseStore.update(() => records);
  await app.data.acgmeCaseStore.update(() => copies);
  await app.data.startingTotalsStore.update(() => startingTotals(day(21), { spinal: 31 }, at(21, 18), null));
  assert.equal(app.row("Spinal anesthesia").value, 31);
  assert.deepEqual(words(app.progress()).filter((x) => /\bjoins?\b/.test(x)), []);
  const receipt = screen("features/log/Receipt.tsx", app.data, { "features/log/logView": logView });
  assert.deepEqual(words(receipt.draw("Receipt", { saved: copies[0], savedAll: [copies[0]], cases: copies, acgme: true, canFile: false, onFile() {}, onUndo() {} })), []);
  await app.data.acgmeCaseStore.update(() => [{ ...copies[0], site: "Main OR", attending: "Attending A" }, ...copies.slice(1)]);
  assert.ok(words(app.progress()).includes("1 case dated on or before 21 Dec joins when it is filed."));
});

test("S-355: the Undo after Clear goes with an erase, and a store that cannot be read opens no sheet", async (t) => {
  const app = await open(t, at(21, 18));
  app.openSheet();
  app.type("Spinal anesthesia", "31");
  await press(app.draw(), "Save totals");
  app.openSheet();
  await press(app.draw(), "Clear these totals");
  assert.ok(app.draw().some((n) => n.type === "Toast"));
  await app.data.startingTotalsStore.forget(); // as Account's erase does
  assert.equal(app.draw().some((n) => n.type === "Toast"), false);

  const disk = new Disk();
  const broken = await open(t, at(21, 18), disk);
  await broken.data.gasStorage.setItem("gas:starting-totals:v1", '{"version":1,"data":{"asOf":"x"}}');
  const again = await open(t, at(21, 18), disk);
  assert.ok(again.data.startingTotalsStore.snapshot().error);
  assert.equal(again.draw().find((n) => n.type === "Row")!.props.disabled, true);
});

test("S-354: Log, the save message, Today and the weekly review go from the same totals", async (t) => {
  const app = await open(t, at(23));
  await residency(app);
  const { data } = app;
  const expected = Object.fromEntries(rules.minimums.map((m) => [m.id, m.minimum]));
  await data.startingTotalsStore.update(() => startingTotals(day(21), { ...expected, spinal: 31 }, at(21, 18), null));
  const kept = spinal("G-22222", 22);
  await data.acgmeCaseStore.update(() => [kept, spinal("G-33333", 18)]);
  assert.equal(app.row("Spinal anesthesia").value, 32);

  const receipt = screen("features/log/Receipt.tsx", data, { "features/log/logView": logView });
  const saved = (c: AcgmeCase) => words(receipt.draw("Receipt", { saved: c, savedAll: [c], cases: [c], acgme: true, canFile: false, onFile() {}, onUndo() {} }));
  assert.ok(saved(kept).some((x) => x.includes("Spinal anesthesia 31 → 32 of 40")), saved(kept).join("\n"));
  assert.ok(saved(spinal("G-33333", 18)).includes("Counts toward Progress once it is filed."));

  // The line on the day log, the wrap-up, the case page, Siri's cases and Today.
  const line = screen("features/log/useCountLine.ts", data, { "features/log/logView": logView }).module.useCountLine();
  assert.equal(line([], [kept]), "On Progress: Spinal anesthesia 31 → 32 of 40");
  assert.equal(line([], [spinal("G-33333", 18)]), "Counts toward Progress once it is filed");

  // A CA-3 in December, with every other number at its minimum.
  const weekly = () => words(screen("app/weekly-review.tsx", data, { "features/QuickLog": { localDate: () => day(23) } }).draw());
  const today = () => textIn(screen("app/(tabs)/today/index.tsx", data, { "features/today/todayView": todayView, "features/AppLock": { useLock: () => ({ locked: false }) }, "features/QuickLog": { localDate: () => day(23), summary: () => "" } }).draw().filter((n) => n.type === "ChartValue" || n.type === "Txt" || n.type === "PaceRing"));
  // Spinal is at 32 of the 33 expected by now, on all of them.
  assert.match(app.row("Spinal anesthesia").lines[1], /^Behind by 1 \(expected 33 by today\)/);
  assert.ok(weekly().includes("Spinal anesthesia"));
  assert.match(today(), /93%.*of 14 minimums on pace/s);
  await data.startingTotalsStore.update((v) => ({ ...v!, counts: expected }));
  assert.ok(weekly().some((x) => x.startsWith("No minimum is known to be behind. 1 cannot be judged")), weekly().join("\n"));
  assert.match(today(), /100%.*of 14 minimums on pace/s);
  await data.startingTotalsStore.update(() => null);
  assert.equal(weekly().some((x) => /No minimum|Every minimum/.test(x)), false);
  assert.match(today(), /0%.*of minimums on pace/s);
});

test("S-354: a case said to be on ACGME by hand counts from its date, and only when nothing is missing from it", async (t) => {
  const app = await open(t, at(23));
  await app.data.startingTotalsStore.update(() => startingTotals(day(21), { spinal: 31 }, at(21, 18), null));
  const said: FilingState = { status: "byWord", saidAt: at(23).toISOString() };
  for (const [c, want] of [
    [spinal("G-22222", 22), 32],
    [spinal("G-22222", 22, { attending: "" }), 31],
    [spinal("G-22222", 21), 31],
  ] as const) {
    await app.data.acgmeCaseStore.update(() => [c]);
    await app.data.filingStore.update(() => ({ "G-22222": said }));
    assert.equal(app.row("Spinal anesthesia").value, want);
  }
});

test("S-354: a second phone, or an older backup, never counts a case twice", async (t) => {
  // On 10 December the case is finished and not filed; that is the backup. It is filed on the 12th, and ACGME shows 31 on
  // the 21st, the case among them. The older copy comes back without its receipt.
  const app = await open(t, at(23));
  await app.data.startingTotalsStore.update(() => startingTotals(day(21), { spinal: 31 }, at(21, 18), null));
  const c = spinal("G-22222", 10);
  const receipt = nextFiling({ status: "submitted", submittedAt: at(12).toISOString(), mapVersion: 1, fingerprint: "aaaaaaaa" }, { type: "listRead", at: at(22).toISOString(), found: "M-1", mapVersion: 1 });
  for (const filings of [{}, { "G-22222": { status: "held", heldAt: at(23).toISOString(), from: "restore" } }, { "G-22222": receipt }] as Record<string, FilingState>[]) {
    await app.data.acgmeCaseStore.update(() => [c]);
    await app.data.filingStore.update(() => filings);
    assert.equal(app.row("Spinal anesthesia").value, 31);
  }
});
