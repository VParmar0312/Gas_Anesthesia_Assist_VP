/**
 * What cannot be counted is not shown as counted: S-734 the weekly review, S-735 Progress, S-738 Pace with the
 * preferences unreadable, S-739 a count that is short, and the line after a save. Over the app's own screens and stores,
 * each store damaged on the disk. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { startingTotals } from "../content/acgme/startingTotals";
import { MARKER, previousKey, recordKey } from "../content/storedCase";
import { OLD_KEYS, oldPhone, page, row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, progressScreen, screen, textIn } from "./helpers/screen";

const real = createRequire(__filename);
const TODAY = "2026-12-24";
const DAMAGED = "{not json";
const LOG = MARKER, OLDER = "gas:cases:v1", TOTALS = "gas:starting-totals:v1", PREFS = "gas:preferences:v1", TARGETS = "gas:targets:v1";
/** The second case damaged, with the copy before its last change sound: its label is known, so a case logged now is not held. */
const KNOWN = [previousKey(2), recordKey(2)];
type Data = ReturnType<typeof appStores>["data"];
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
const spinal = (n: number, date = "2026-12-22"): AcgmeCase => row(`G-7K3Q${n}`, date, { anesthesia: ["Spinal"] } as Partial<AcgmeCase>);
const OLD = { id: "o1", month: "2026-11", ageMonths: 480, asa: 2, emergency: false, procedure: "Lap chole", techniques: ["spinal"], credits: [], note: "" };

/** Whether the resident has a target of 60 spinals. */
let own = false;
/** One older case, ACGME's totals and a residency start. */
async function fill(data: Data) {
  await data.caseStore.update(() => [OLD] as never);
  if (own) await data.targetStore.update(() => ({ spinal: 60 }) as never);
  await data.startingTotalsStore.update(() => startingTotals("2026-11-30", { spinal: 5 }, new Date(2026, 10, 30, 18), null));
  await data.preferencesStore.update((p) => ({ ...p, residencyStart: "2024-07-01", residencyYears: "3" as const }));
}

/** A phone with two cases, one older case, ACGME's totals and a residency start, then the next launch with `damaged` unreadable. */
async function phone(t: TestContext, ...damaged: string[]): Promise<Data> {
  t.mock.reset();
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 24, 12) });
  const d = new Disk();
  const open = async () => {
    const { data } = appStores(t, d);
    await Promise.all(data.allStores.map(({ store }) => store.load()));
    return data;
  };
  const first = await open();
  await first.acgmeCaseStore.update(() => [spinal(2), spinal(3, "2026-12-23")]);
  await fill(first);
  if (damaged.includes(previousKey(2))) d.manifest[previousKey(2)] = d.text(recordKey(2))!;
  for (const key of damaged.filter((k) => k !== previousKey(2))) {
    assert.ok(d.text(key), key);
    d.manifest[key] = DAMAGED;
  }
  return damaged.length ? open() : first;
}

/** The same phone still on the four old stores (ADR-007 §5.3), one of them unreadable. */
async function onOldStores(t: TestContext, damaged: "pages" | "filing"): Promise<Data> {
  t.mock.reset();
  const d = await oldPhone({ log: [spinal(2), spinal(3, "2026-12-23")], pages: [page("p1", "G-7K3Q2")], filing: {} });
  delete d.manifest[PREFS];
  d.manifest[OLD_KEYS[damaged]] = DAMAGED;
  const { data } = appStores(t, d);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await fill(data);
  assert.ok(data.caseRecords.onOld);
  assert.deepEqual(data.allStores.filter(({ store }) => store.snapshot().error).map((x) => x.name), [damaged === "pages" ? "cases" : "ACGME filing status"]);
  return data;
}

const words = (tree: Tree) => tree.filter((n) => ["Txt", "Heading", "Notice"].includes(n.type as string)).map((n) => textIn(n).replace(/\s+/g, " ").trim());
const numbers = (tree: Tree) => tree.filter((n) => ["ChartValue", "BehindRow"].includes(n.type as string)).map(textIn);
/** The words of the section with this heading, up to the next heading. */
const under = (tree: Tree, heading: string) => {
  const parts = tree.filter((n) => ["Heading", "Txt", "ChartValue"].includes(n.type as string));
  const from = parts.findIndex((n) => n.type === "Heading" && textIn(n) === heading);
  assert.ok(from >= 0, `${heading} in ${words(tree).join(" | ")}`);
  const to = parts.findIndex((n, i) => i > from && n.type === "Heading");
  return parts.slice(from + 1, to < 0 ? undefined : to).map(textIn);
};
const weekly = (data: Data) => screen("app/weekly-review.tsx", data, { "features/QuickLog": { localDate: () => TODAY } }).draw();
const progress = (data: Data) => progressScreen(data, { "services/useServiceDay": { useLocalDay: () => TODAY } }).draw();
/** Today's two cards, each by the words after its title. */
const cards = (data: Data) => {
  const tree = screen("app/(tabs)/today/index.tsx", data, {
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "features/AppLock": { Private: ({ children }: { children: unknown }) => children, useLock: () => ({ locked: false }) },
    "features/today/todayView": real("../features/today/todayView"),
    "features/dev/crashProbe": { crashProbe: () => {} },
  }).draw();
  const said = tree.filter((n) => n.type === "Txt").map(textIn);
  const [pace, week] = [said.indexOf("Pace"), said.indexOf("This week")];
  return { pace: said.slice(pace + 1, week), week: said.slice(week + 1, week + 3), rings: tree.filter((n) => n.type === "PaceRing").length };
};

// ---- S-734 ----

test("S-734: with the case log unreadable the weekly review counts nothing and calls no minimum behind", async (t) => {
  const well = weekly(await phone(t));
  assert.ok(words(well).includes("2 logged this week"));
  assert.ok(!words(well).some((x) => /annot be counted|not counted/.test(x)), "nothing new while all is read");
  assert.ok(numbers(well).length > 5);

  const tree = weekly(await phone(t, LOG));
  assert.deepEqual(numbers(tree), []);
  assert.ok(!words(tree).some((x) => /\d+ (logged|last week)|Nothing owed|on pace/.test(x)), words(tree).join(" | "));
  assert.ok(!tree.some((n) => /^Monday \d/.test(n.props.accessibilityLabel ?? "")), "no bars");
  for (const heading of ["Logged this week", "To finish", "Behind pace"]) assert.deepEqual(under(tree, heading), ["Cannot be counted"], heading);
  assert.equal(tree.filter((n) => n.props.title === "Open the case log").length, 1);
});

test("S-734: with the older log or the totals unreadable only the minimums cannot be counted", async (t) => {
  for (const key of [OLDER, TOTALS]) {
    const tree = weekly(await phone(t, key));
    assert.deepEqual(under(tree, "Behind pace"), ["Cannot be counted"], key);
    assert.ok(words(tree).includes("2 logged this week"), key);
  }
});

test("S-734, S-465: on the old stores, with the case pages or the filing status unreadable, no list or filed case is counted", async (t) => {
  for (const part of ["pages", "filing"] as const) {
    const data = await onOldStores(t, part);
    const tree = weekly(data);
    assert.deepEqual(under(tree, "To finish"), ["Cannot be counted"], part);
    assert.ok(!words(tree).some((x) => /Logged but not filed|Ready to file|Nothing owed/.test(x)), part);
    assert.ok(words(tree).includes("2 logged this week"), part);
    assert.equal(cards(data).week[0], part === "filing" ? "Cannot be counted" : "2 logged · 0 filed", part);
  }
});

// ---- S-735 ----

test("S-735: with the case log, the older log or the totals unreadable, no minimum card or group shows a count", async (t) => {
  const groups = (tree: Tree) => words(tree).filter((x) => /^(Behind|Not met yet|Not known|On pace).* · \d+$/.test(x));
  const well = progress(await phone(t));
  assert.equal(well.filter((n) => n.type === "Progress").length, 15);
  assert.ok(groups(well).length && !words(well).some((x) => /annot be counted|not counted/.test(x)));

  for (const key of [LOG, OLDER, TOTALS]) {
    const tree = progress(await phone(t, key));
    assert.equal(tree.filter((n) => n.type === "Progress" || n.type === "PaceRing").length, 0, key);
    assert.deepEqual(groups(tree), [], key);
    assert.ok(!tree.some((n) => /^\d+ met$/.test(n.props.title ?? "")), key);
    assert.equal(under(tree, "Experience progress & requirements")[0], "Cannot be counted", key);
    // The year and the open intracerebral cases are of the two logs alone; the case log's own are not hidden.
    const year = tree.filter((n) => n.type === "YearInGas");
    assert.deepEqual(year.map((n) => n.props.year.cases), key === LOG ? [] : [2], key);
    assert.equal(words(tree).some((x) => /^Open intracerebral procedures/.test(x)), key !== LOG, key);
    const first = under(tree, "Your year in Gas")[0];
    if (key === TOTALS) assert.match(first, /^Open intracerebral/);
    else assert.equal(first, key === LOG ? "Cannot be counted" : "Older cases not counted", key);
  }

  // With no case of its own to show, the year does not say that there is none.
  const none = await phone(t, OLDER);
  await none.acgmeCaseStore.update(() => []);
  const tree = progress(none);
  assert.equal(tree.filter((n) => n.type === "YearInGas").length, 0);
  assert.equal(under(tree, "Your year in Gas")[0], "Cannot be counted");
});

// ---- S-738 ----

test("S-738: with the preferences unreadable no page asks for the residency start that is saved", async (t) => {
  const data = await phone(t, PREFS);
  assert.ok(data.preferencesStore.snapshot().error);
  assert.deepEqual(cards(data).pace, ["Cannot be counted"]);
  assert.deepEqual(under(weekly(data), "Behind pace"), ["Cannot be counted"]);
  const tree = progress(data);
  assert.ok(!tree.some((n) => n.type === "ResidencyForm"));
  assert.ok(!words(tree).some((x) => /residency started/.test(x)));
  // The minimums themselves are counted.
  assert.equal(tree.filter((n) => n.type === "Progress").length, 15);

  const none = await phone(t);
  await none.preferencesStore.update((p) => ({ ...p, residencyStart: undefined }));
  assert.deepEqual(cards(none).pace, ["Set your residency start"]);
  assert.ok(progress(none).some((n) => n.type === "ResidencyForm"));
});

// ---- S-739 ----

test("S-739: with one of two cases unreadable every count says that it is short, and still counts the other", async (t) => {
  const well = cards(await phone(t));
  assert.deepEqual([well.pace, well.week[0]], [["of minimums on pace"], "2 logged · 0 filed"]);
  assert.notEqual(well.week[1], "1 case not counted");

  const data = await phone(t, recordKey(2));
  assert.equal(data.acgmeCaseStore.snapshot().data.length, 1);
  assert.deepEqual(cards(data), { pace: ["of minimums on pace", "1 case not counted"], week: ["1 logged · 0 filed", "1 case not counted"], rings: 1 });
  const review = weekly(data);
  assert.ok(under(review, "1 logged this week").includes("1 case not counted"));
  for (const heading of ["Logged but not filed", "To finish", "Behind pace", "Next seven days"]) assert.ok(under(review, heading).includes("1 case not counted"), heading);
  assert.ok(!words(review).some((x) => /Nothing owed|No cases planned/.test(x)), "the unreadable one may be owed or planned");
  const tree = progress(data);
  assert.ok(words(tree).includes("1 case not counted"));
  // A workday without a case may be the unreadable one's.
  const workday = async (on: Data) => {
    const at = "2026-12-01T00:00:00Z";
    const shift = { id: "s", source: "f", date: "2026-12-21", start: "07:00", end: "2026-12-21T17:00", allDay: false, title: "Main OR", kind: "or", service: "Other" };
    await on.scheduleStore.update(() => ({ feeds: [{ id: "f", label: "Synthetic", host: "cal.example.test", connectedAt: at, updatedAt: at }], shifts: [shift] }) as never);
    return words(progress(on)).filter((x) => /without a case logged/.test(x)).length;
  };
  assert.deepEqual([await workday(data), await workday(await phone(t))], [0, 1]);
  await data.scheduleStore.update((v) => ({ ...v, feeds: [], shifts: [] }));
  assert.equal(tree.filter((n) => n.type === "Progress").length, 15);

  // A student has the week alone.
  await data.preferencesStore.update((p) => ({ ...p, role: "student" as const }));
  assert.deepEqual(cards(data).week, ["1 logged", "1 case not counted"]);
});

// ---- S-787 to S-791 ----

const LIST = {
  "features/log/logListsModel": real("../features/log/logListsModel"),
  "features/log/caseLine": real("../features/log/caseLine"),
  "features/log/olderLogModel": real("../features/log/olderLogModel"),
  "features/log/QuickLog": { useQuickLog: () => null },
  "components/ui/usePagedCount": { usePagedCount: (_: string, n: number) => [n, () => {}] },
};

test("S-787: with ACGME's totals saved and the filing status unreadable, no minimum is counted", async (t) => {
  const data = await onOldStores(t, "filing");
  const tree = progress(data);
  assert.equal(tree.filter((n) => n.type === "Progress" || n.type === "PaceRing").length, 0);
  assert.equal(under(tree, "Experience progress & requirements")[0], "Cannot be counted");
  assert.deepEqual(cards(data).pace, ["Cannot be counted"]);
  assert.deepEqual(under(weekly(data), "Behind pace"), ["Cannot be counted"]);
  // Without the totals each case counts as it stands.
  await data.startingTotalsStore.update(() => null);
  assert.equal(progress(data).filter((n) => n.type === "Progress").length, 15);
});

test("S-788: the Log tab names a list that could not be read without a number, and says when one case is left out", async (t) => {
  const titles = (data: Data) =>
    [["features/CaseList.tsx", "Logged", "default"], ["features/log/OlderHistory.tsx", "Older log", "OlderHistory"]].map(([file, title, part]) => {
      const n = screen(file, data, LIST).draw(part).find((x) => String(x.props.title ?? "").startsWith(title));
      return [n?.props.title, n?.props.detail];
    });
  const exported = (data: Data) => words(screen("features/ExportCases.tsx", data).draw()).find((x) => /Exports stay/.test(x));
  const well = await phone(t);
  assert.deepEqual(titles(well), [["Logged (2)", undefined], ["Older log (1)", undefined]]);
  assert.match(exported(well)!, /^2 cases\. Exports stay/);
  assert.deepEqual(titles(await phone(t, LOG))[0], ["Logged", undefined]);
  assert.match(exported(await phone(t, LOG))!, /^Exports stay/);
  assert.deepEqual(titles(await phone(t, OLDER))[1], ["Older log", undefined]);
  assert.deepEqual(titles(await phone(t, recordKey(2)))[0], ["Logged (1)", "1 case not counted"]);
});

test("S-789: with the resident's own targets unreadable the pages name the numbers as ACGME's minimums", async (t) => {
  const on = async (...damaged: string[]) => {
    own = true;
    return phone(t, ...damaged).finally(() => (own = false));
  };
  const says = (tree: Tree) => words(tree).filter((x) => /own targets could not be read/.test(x)).length;
  const well = await on();
  assert.deepEqual([says(progress(well)), says(weekly(well))], [0, 0]);
  const data = await on(TARGETS);
  assert.ok(data.targetStore.snapshot().error);
  assert.deepEqual([says(progress(data)), says(weekly(data))], [1, 1]);
  const before = data.acgmeCaseStore.snapshot().data;
  await data.acgmeCaseStore.update((v) => [...v, spinal(4)]);
  const line = screen("features/log/useCountLine.ts", data, { "features/log/logView": real("../features/log/logView") }).module.useCountLine()(before, data.acgmeCaseStore.snapshot().data);
  assert.equal(line, null, "8 of 40 would hide that the target is 60");
});

test("S-790, S-791: Today does not ask again what is saved, and unreadable totals are not offered as new", async (t) => {
  const asks = (data: Data) => {
    const tree = screen("app/(tabs)/today/index.tsx", data, {
      "services/useServiceDay": { useLocalDay: () => TODAY },
      "features/AppLock": { Private: ({ children }: { children: unknown }) => children, useLock: () => ({ locked: false }) },
      "features/today/todayView": real("../features/today/todayView"),
      "features/dev/crashProbe": { crashProbe: () => {} },
    }).draw();
    return tree.filter((n) => n.type === "Txt").map(textIn).includes("How will you use Gas?");
  };
  assert.ok(asks(await phone(t)), "asked once on a phone that has not answered");
  assert.ok(!asks(await phone(t, PREFS)));
  const row = (data: Data) => screen("features/log/StartingTotalsSheet.tsx", data).draw("StartingTotalsEntry").find((n) => n.type === "Row")!.props;
  assert.match(row(await phone(t)).detail, /^From /);
  const { title, detail, disabled } = row(await phone(t, TOTALS));
  assert.deepEqual([title, detail, disabled], ["ACGME totals", "Could not be read.", true]);
});

// ---- The line after a save ----

test("S-735: a save announces no minimum and moves no count that could not be read", async (t) => {
  const said = async (data: Data, n: number, ...entries: AcgmeCase[]) => {
    const hook = screen("features/log/useCountLine.ts", data, { "features/log/logView": real("../features/log/logView") });
    const before = data.acgmeCaseStore.snapshot().data;
    await data.acgmeCaseStore.update((v) => [...v, ...(entries.length ? entries : [spinal(n)])]);
    return hook.module.useCountLine()(before, data.acgmeCaseStore.snapshot().data) as string | null;
  };
  // Two in Gas, the older one and 5 from ACGME: the 40th spinal is a save away with 37 typed.
  const near = (data: Data) => data.startingTotalsStore.update(() => startingTotals("2026-11-30", { spinal: 37 }, new Date(2026, 10, 30, 18), null));
  const well = await phone(t);
  await near(well);
  assert.equal(await said(well, 4), "Minimum met: Spinal anesthesia. On Progress: Spinal anesthesia 39 → 40 of 40");

  const short = await phone(t, recordKey(2));
  await near(short);
  // With the unreadable one it was met a save ago.
  for (const n of [4, 5]) assert.equal(await said(short, n), null, "one of the cases could not be read");
  for (const key of [OLDER, TOTALS]) assert.equal(await said(await phone(t, key), 4), null, key);
  for (const part of ["pages", "filing"] as const) assert.equal(await said(await onOldStores(t, part), 4), null, part);
  // That a case counts once it is filed is no count.
  const early = spinal(4, "2026-11-20");
  for (const damaged of [[], KNOWN, [OLDER]]) assert.equal(await said(await phone(t, ...damaged), 4, early), "Counts toward Progress once it is filed", damaged[0]);
  assert.equal(await said(await phone(t, ...KNOWN), 4), null, "a case that moves a count");
  assert.equal(await said(await phone(t, ...KNOWN), 4, early, spinal(5)), null, "one of the two counts now");
  assert.equal(await said(await phone(t, TOTALS), 4, early), null);
  assert.equal(await said(await phone(t, ...KNOWN), 4, { ...spinal(4), sample: true }), null, "the sample's line is of counts");

  // The Log tab's receipt, too.
  const receipt = (data: Data, n = 1) => {
    const cases = data.acgmeCaseStore.snapshot().data;
    const shown = screen("features/log/Receipt.tsx", data, { "features/log/logView": real("../features/log/logView") });
    const props = { saved: cases.at(-1), savedAll: cases.slice(-n), cases, acgme: true, canFile: false, onFile() {}, onUndo() {} };
    return words(shown.draw("Receipt", props)).filter((x) => / → |toward Progress/.test(x));
  };
  assert.deepEqual(receipt(await phone(t)), ["On Progress: Spinal anesthesia 6 → 7 of 40"]);
  for (const key of [OLDER, TOTALS, recordKey(2)]) assert.deepEqual(receipt(await phone(t, key)), [], key);
  for (const part of ["pages", "filing"] as const) assert.deepEqual(receipt(await onOldStores(t, part)), [], part);
  const late = await phone(t, ...KNOWN);
  await late.acgmeCaseStore.update((v) => [...v, early]);
  assert.deepEqual(receipt(late), ["Counts toward Progress once it is filed."]);
  assert.deepEqual(receipt(late, 2), [], "one of the two counts now");
});
