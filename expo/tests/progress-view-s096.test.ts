/**
 * S-096, S-471, S-521: Log's Progress over the app's own screens and stores: which minimums come first, what the three
 * screens say of a number without its open majority, the two parts of a bar, and the year. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { fromCaseRecord } from "../content/acgme/migrate";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { byStanding, majorityShort, openNotKnown, paceRows, type RequirementRow, type Residency, withoutPace } from "../content/acgme/pace";
import { startingTotals } from "../content/acgme/startingTotals";
import { caseYear, dayNear, dayWords, monthsOf, spokenYear, yearWords } from "../content/caseYear";
import { type CaseRecord, requirements } from "../content/cases";
import { addDays } from "../content/serviceDay";
import * as todayView from "../features/today/todayView";
import { weeklyReview } from "../content/weeklyReview";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, progressScreen, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-23";
const LAST_YEAR: Residency = { start: "2024-07-01", years: 3 };
type Tree = ReturnType<ReturnType<typeof progressScreen>["draw"]>;
// C2.4 (T-C2.4): the empty year's sentence is an EmptyState now; it was a Txt.
const words = (tree: Tree) => tree.filter((x) => x.type === "Txt" || x.type === "Notice" || x.type === "EmptyState").map((x) => textIn(x).replace(/\s+/g, " ").trim());
const bars = (tree: Tree) => tree.filter((x) => x.type === "Progress").map((x) => x.props.label as string);

/** Enough of everything but intracerebral, as ACGME's own numbers, so only the intracerebral cases decide. */
const others = Object.fromEntries(requirements.filter(([id]) => id !== "brain").map(([, , min, ruleId]) => [ruleId, min]));
const brains = (n: number, open: number, from = 0) =>
  Array.from({ length: n }, (_, i) =>
    row(`G-${String.fromCharCode(65 + Math.floor((from + i) / 20))}${"23456789ABCDEFGHJKLM"[(from + i) % 20]}222`, "2026-10-01", {
      category: i < open ? "Intracerebral, open vascular" : "Intracerebral, endovascular",
    } as Partial<AcgmeCase>),
  );

async function app(t: TestContext, log: AcgmeCase[], residency: Residency | null = LAST_YEAR, modules = {}) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 23, 12) });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.acgmeCaseStore.update(() => log);
  if (residency) await data.preferencesStore.update((p) => ({ ...p, residencyStart: residency.start, residencyYears: String(residency.years) as "3" | "4" }));
  return { data, progress: progressScreen(data, modules) };
}
const weekly = (data: Awaited<ReturnType<typeof app>>["data"]) =>
  words(screen("app/weekly-review.tsx", data, { "features/QuickLog": { localDate: () => TODAY } }).draw());
const ring = (data: Awaited<ReturnType<typeof app>>["data"]) =>
  textIn(
    screen("app/(tabs)/today/index.tsx", data, {
      "features/today/todayView": todayView,
      "features/AppLock": { useLock: () => ({ locked: false }) },
      "features/QuickLog": { localDate: () => TODAY, summary: () => "" },
    })
      .draw()
      .filter((x) => x.type === "ChartValue"),
  );

test("S-471: 20 intracerebral cases without an open majority are not on pace or met on Progress, Today or the weekly review", async (t) => {
  for (const [log, met] of [
    [brains(20, 0), false],
    [brains(20, 10), false],
    [brains(20, 11), true],
  ] as const) {
    const { data, progress } = await app(t, log);
    await data.startingTotalsStore.update(() => startingTotals("2026-09-01", others, new Date(2026, 8, 1, 18), null));
    const said = words(progress.folded());
    assert.equal(said.includes(met ? "15 of 15" : "14 of 15"), true, said.join("\n"));
    assert.equal(said.includes("Behind · 1"), !met);
    const week = weekly(data);
    assert.equal(week.includes("Every minimum is on pace or met."), met, week.join("\n"));
    assert.equal(week.some((x) => /^Intracerebral procedures: \d+ open of 20; a majority of 20 needs \d+ more open\.$/.test(x)), !met);
    assert.match(ring(data), met ? /100%/ : /93%/);
    t.mock.reset();
  }
});

test("S-471: a target above 20 does not put the missing open majority off", async (t) => {
  const { data, progress } = await app(t, brains(25, 5));
  await data.startingTotalsStore.update(() => startingTotals("2026-09-01", others, new Date(2026, 8, 1, 18), null));
  const words25 = "Intracerebral procedures: 5 open of 25; a majority of 20 needs 6 more open.";
  assert.ok(weekly(data).includes(words25));
  // On pace for 30, behind for 45: a deficit on all three screens either way.
  for (const [target, week] of [
    [30, words25],
    [45, null],
  ] as const) {
    await data.targetStore.update(() => ({ intracerebral: target }));
    const said = weekly(data);
    assert.equal(said.includes("Every minimum is on pace or met."), false, said.join("\n"));
    if (week) assert.ok(said.includes(week), said.join("\n"));
    assert.match(ring(data), /93%/);
    const shown = words(progress.folded());
    assert.ok(shown.includes("Behind · 1") && shown.includes("14 of 15"), shown.join("\n"));
    assert.equal(shown.some((x) => /^On pace/.test(x)), false);
    assert.ok(shown.some((x) => /5 open of 25; a majority of 20 needs 6 more open/.test(x)), shown.join("\n"));
  }
  // Enough open: the target is what is left.
  await data.acgmeCaseStore.update(() => brains(25, 13));
  await data.targetStore.update(() => ({ intracerebral: 30 }));
  assert.ok(weekly(data).includes("Every minimum is on pace or met."));
});

test("S-471: older cases that do not say open or closed leave the majority not known, unless they cannot make one", async (t) => {
  const imports = (n: number, more: Partial<CaseRecord> = {}) => Array.from({ length: n }, (_, i) => older(`o${i}`, "2026-09", { credits: ["brain"], ...more }));
  for (const [open, closed, unsaid, known] of [
    [8, 0, 12, false],
    [8, 9, 3, false],
    [8, 10, 2, true],
    [0, 20, 0, true],
  ] as const) {
    const { data, progress } = await app(t, brains(open + closed, open));
    await data.startingTotalsStore.update(() => startingTotals("2026-09-01", others, new Date(2026, 8, 1, 18), null));
    await data.caseStore.update(() => imports(unsaid));
    const said = words(progress.folded());
    const line = `${open} open of 20${unsaid ? `, ${unsaid} unclassified` : ""}; a majority of 20 needs ${unsaid ? "up to " : ""}${11 - open} more open`;
    assert.ok(said.includes("14 of 15"), said.join("\n"));
    assert.deepEqual([said.includes("Behind · 1"), said.includes("Not known · 1")], [known, !known], `${open}, ${closed}, ${unsaid}`);
    assert.equal(said.some((x) => /^Furthest behind/.test(x)), known);
    assert.ok(said.some((x) => x.startsWith(line)), said.join("\n"));
    const week = weekly(data);
    assert.ok(week.includes(`Intracerebral procedures: ${line}.`), week.join("\n"));
    assert.equal(week.some((x) => /on pace or met|known to be behind/.test(x)), false);
    assert.match(ring(data), known ? /93%/ : /100%/);
    t.mock.reset();
  }
});

test("S-471: generated counts: each minimum stands in one place, met only with its number and a known open majority, and the three screens agree", () => {
  let seed = 471;
  const upTo = (n: number) => Math.floor(((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * (n + 1));
  let shorts = 0;
  let raised = 0;
  for (let round = 0; round < 3000; round++) {
    const counted = requirements.map(([id, title, minimum, ruleId]): RequirementRow => {
      const completed = upTo(minimum * 2);
      // D-18: some have a higher target of the resident's own.
      const aim = upTo(2) ? minimum : minimum + upTo(minimum);
      const from = upTo(5) === 0 ? { fromAcgme: { count: upTo(completed), asOf: "2026-09-01" } } : {};
      return { id, ruleId, title, minimum: aim, completed, ...from, ...(id === "brain" && !("fromAcgme" in from) ? { open: upTo(completed), unclassified: 0 } : {}) };
    });
    const residency: Residency = { start: `${2022 + upTo(4)}-07-01`, years: upTo(1) ? 3 : 4 };
    const paced = paceRows(counted, residency, TODAY);
    for (const rows of [paced, withoutPace(counted)]) {
      const at = byStanding<(typeof rows)[number]>(rows);
      const all = [...at.short, ...at.unsure, ...at.onPace, ...at.met];
      assert.deepEqual(all.map((r) => r.id).sort(), requirements.map(([id]) => id).sort());
      for (const r of at.met) assert.ok(r.completed >= r.minimum && !openNotKnown(r) && (r.open === undefined || r.open >= 11), JSON.stringify(r));
      for (const r of [...at.met, ...at.onPace, ...at.unsure]) assert.ok(!majorityShort(r), JSON.stringify(r));
      const brain = rows.find((r) => r.id === "brain")!;
      if (brain.open !== undefined && brain.completed >= 20 && brain.open < 11) assert.ok(at.short.includes(brain), JSON.stringify(brain));
      if (brain.minimum > 20 && at.short.filter(majorityShort).length) raised++;
      shorts += at.short.filter(majorityShort).length;
    }
    const at = byStanding(paced);
    const today = todayView.paceSummary(paced);
    assert.deepEqual([today.onPace, today.total, today.unsure ?? 0], [at.onPace.length + at.met.length, 15 - at.unsure.length, at.unsure.length]);
    if (today.percent === 100 && today.total === 15) assert.equal(at.short.length, 0);
    const week = weeklyReview([], [], paced, TODAY);
    assert.equal(week.behind.length + week.behindMore + (week.majorityShort ? 1 : 0), at.short.length);
    assert.equal(week.unsure, at.unsure.length);
    // "Furthest behind" names the first ones.
    const by = at.short.map((r) => r.behindBy);
    assert.deepEqual(by, [...by].sort((a, b) => b - a));
    // Deficits first, then what cannot be told or is on pace, then met.
    const rank = paced.map((r) => (at.short.includes(r) ? 0 : at.met.includes(r) ? 2 : 1));
    assert.deepEqual(rank, [...rank].sort());
  }
  assert.ok(shorts > 100 && raised > 100, `${shorts}, ${raised}`);
});

const mixed = () => [
  ...Array.from({ length: 45 }, (_, i) => row(`G-S${"23456789ABCDEFGHJKLM"[i % 20]}${"234"[Math.floor(i / 20)]}22`, "2026-11-02", { anesthesia: ["Spinal"] } as Partial<AcgmeCase>)),
  ...brains(18, 18),
];

test("S-096: Progress shows the deficits first, then on pace, and folds the met ones behind one row", async (t) => {
  const { progress } = await app(t, mixed());
  const folded = progress.folded();
  const said = words(folded);
  assert.ok(said.includes("1 of 15"));
  assert.ok(said.includes("13 behind · 1 on pace"), said.slice(0, 6).join("\n"));
  assert.equal(bars(folded).length, 14);
  // The first three are named at the top, in the rows' own order.
  assert.ok(said.includes(`Furthest behind: ${bars(folded).slice(0, 3).join(", ")}.`), said.join("\n"));
  assert.equal(bars(folded).at(-1), "Intracerebral procedures");
  assert.equal(bars(folded).includes("Spinal anesthesia"), false);
  assert.ok(said.indexOf("Behind · 13") < said.indexOf("On pace · 1"));
  const open = progress.draw();
  assert.equal(open.find((x) => x.type === "Row" && x.props.title === "1 met")!.props.expanded, true);
  assert.deepEqual([bars(open).length, bars(open).at(-1)], [15, "Spinal anesthesia"]);
  t.mock.reset();
  // With no residency start nothing is behind: a minimum is met or not met yet.
  const bare = words((await app(t, mixed(), null)).progress.folded());
  assert.ok(bare.includes("14 not met yet") && bare.includes("Not met yet · 14"), bare.join("\n"));
  assert.equal(bare.some((x) => /behind|on pace(?!\.)/i.test(x)), false);
});

test("S-096: the furthest behind are named, one whose ACGME number has no forecast included", async (t) => {
  const spinals = Array.from({ length: 5 }, (_, i) => row(`G-2222${i + 2}`, `2026-10-0${i + 1}`, { anesthesia: ["Spinal"] } as Partial<AcgmeCase>));
  const { data, progress } = await app(t, spinals, { start: "2023-07-01", years: 4 });
  await data.startingTotalsStore.update(() => startingTotals("2026-09-01", { "peripheral-nerve-block": 1, "peds-under-12y": 10 }, new Date(2026, 8, 1, 18), null));
  const tree = progress.folded();
  assert.ok(words(tree).includes("Furthest behind: Children under 12 years, Vaginal deliveries, Epidural anesthesia."), words(tree).join("\n"));
  const by = words(tree).flatMap((x) => /^Behind by (\d+)/.exec(x)?.[1] ?? []).map(Number);
  assert.ok(by.length > 10);
  assert.deepEqual(by, [...by].sort((a, b) => b - a));
});

test("S-096: with an ACGME number the bar shows it apart, and a majority nobody can know is said to be not known", async (t) => {
  const { data, progress } = await app(t, [...mixed().slice(0, 45), ...brains(18, 10)]);
  await data.startingTotalsStore.update(() => startingTotals("2026-09-01", { intracerebral: 18, epidural: 4 }, new Date(2026, 8, 1, 18), null));
  const tree = progress.folded();
  const bar = (label: string) => tree.find((x) => x.type === "Progress" && x.props.label === label)!.props;
  assert.deepEqual([bar("Intracerebral procedures").value, bar("Intracerebral procedures").start], [36, 18]);
  assert.deepEqual([bar("Epidural anesthesia").value, bar("Epidural anesthesia").start], [4, 4]);
  assert.equal(bar("Cardiac surgery").start, undefined);
  const said = words(tree);
  assert.ok(said.includes("1 of 15") && said.includes("13 behind · 1 not known"), said.slice(0, 6).join("\n"));
  assert.ok(said.includes("From ACGME") && said.includes("In Gas"));

  const drawn = (props: object) => {
    const kit = screen("components/ui/clinical.tsx", data).draw("Progress", { label: "Spinal anesthesia", total: 40, ...props });
    const spoken = kit.find((x) => x.props.accessibilityRole === "progressbar")!.props;
    const parts = kit.filter((x) => x.type === "View" && typeof x.props.style?.width === "string").map((x) => [x.props.style.width, x.props.style.borderWidth ?? 0]);
    return { spoken: spoken["aria-valuetext"], parts };
  };
  assert.deepEqual(drawn({ value: 30, start: 20 }), { spoken: "30 of 40, 20 from ACGME", parts: [["50%", 2], ["25%", 0]] });
  assert.deepEqual(drawn({ value: 10 }), { spoken: "10 of 40", parts: [["25%", 0]] });
  // Past the minimum the two parts still share the whole track.
  assert.deepEqual(drawn({ value: 50, start: 40 }).parts, [["80%", 2], ["20%", 0]]);
  assert.deepEqual(drawn({ value: 0 }).parts, [["0%", 0]]);
});

test("S-095: a minimum not met opens what fills it: a setup opens its page and a starter starts a case on Cases", async (t) => {
  const pushed: unknown[] = [];
  const params: unknown[] = [];
  const router = { "expo-router": { useRouter: () => ({ push: (to: unknown) => pushed.push(to), setParams: (p: unknown) => params.push(p) }), useLocalSearchParams: () => ({}) } };
  const { data, progress } = await app(t, mixed(), LAST_YEAR, router);
  const find = (label: string) => progress.folded().find((x) => x.type === "Button" && x.props.label === label);
  assert.equal(find("Find cases: Spinal anesthesia"), undefined, "met");
  find("Find cases: Cardiopulmonary bypass")!.props.onPress();
  const tree = progress.folded();
  assert.ok(words(tree).includes("Usually on Cardiac rotations."));
  assert.equal(find("Find cases: Cardiopulmonary bypass")!.props.expanded, true);
  press(tree, "Cardiac on bypass");
  assert.deepEqual(progress.opened, ["cardiac-cpb"]);
  tree.find((x) => x.type === "Row" && x.props.detail === "Case setup")!.props.onPress();
  // S-546: the mitral page leads now that no name of it reads as chest surgery.
  assert.deepEqual(pushed, [{ pathname: "/library/[id]", params: { id: "setup-mitral-valve" } }]);
  // No setup says a child's age, so the card says what counts instead.
  find("Find cases: Children under 3 years")!.props.onPress();
  const said = words(progress.folded());
  assert.ok(said.includes("What counts: Patient age <3 months; Patient age 3 months to <3 years."), said.join("\n"));
  assert.equal(said.includes("Usually on Cardiac rotations."), false, "one open at a time");
  // The tab goes to Cases, where the Quick Log takes the starter from the address.
  const log = screen("app/(tabs)/log/index.tsx", data, router);
  log.draw().find((x) => x.type === "Segmented")!.props.onChange("progress");
  log.draw().find((x) => x.type === "ProgressView")!.props.onStarter("cardiac-cpb");
  assert.deepEqual(params, [{ template: "cardiac-cpb" }]);
  assert.equal(log.draw().some((x) => x.type === "ProgressView"), false);
  assert.ok(log.draw().some((x) => x.type === "QuickLogProvider"));
});

test("K-36a: Progress has the workday line only with a connected calendar that shows a gap", async (t) => {
  const { data, progress } = await app(t, [row("G-22222", "2026-12-21")]);
  const line = () => words(progress.folded()).find((x) => /workday/.test(x));
  assert.equal(line(), undefined);
  const day = (date: string) => ({ id: `f|${date}`, date, start: "07:00", end: `${date}T17:00`, allDay: false, kind: "or" as const, service: "General OR" as const, title: "OR day", source: "f" });
  const feeds = [{ id: "f", label: "Synthetic", host: "cal.example.test", connectedAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" }];
  await data.scheduleStore.update(() => ({ feeds, shifts: ["2026-12-21", "2026-12-22"].map(day) }));
  assert.equal(line(), "1 workday on your calendar without a case logged in Gas, last 14 days.");
  // A case in the older log, not carried over: the line and the year on the same screen agree.
  await data.caseStore.update(() => [older("a", "2026-12", { v1: { date: "2026-12-22" } })]);
  assert.equal(line(), undefined);
  assert.deepEqual(progress.folded().find((x) => x.type === "YearInGas")!.props.year.days.map((d: { date: string }) => d.date), ["2026-12-21", "2026-12-22"]);
  await data.caseStore.update(() => [older("a", "2026-12")]);
  assert.equal(line(), undefined, "a case that kept only its month");
  await data.caseStore.update(() => []);
  await data.scheduleStore.update(() => ({ feeds, shifts: [day("2026-12-21")] }));
  assert.equal(line(), undefined);
});

const older = (id: string, month: string, more: Partial<CaseRecord> = {}): CaseRecord => ({ id, month, ageMonths: 600, asa: 2, emergency: false, procedure: "Synthetic", techniques: ["general"], credits: [], note: "", ...more });

test("S-096: the year counts every case in Gas once, on its own day, and leaves out a case that kept only its month", () => {
  const log = [
    row("G-22222", "2026-07-01"),
    row("G-22223", "2026-12-12"),
    row("G-22224", "2026-12-12", { site: "" }),
    row("G-22225", "2026-06-30"),
    { ...row("G-22226", "2026-12-12"), sample: true } as AcgmeCase,
  ];
  const y = caseYear([], log, TODAY);
  assert.deepEqual(y, { start: "2026-07-01", end: "2027-06-30", days: [{ date: "2026-07-01", n: 1 }, { date: "2026-12-12", n: 2 }], cases: 3, monthOnly: 0, unfinished: 1 });
  assert.equal(dayWords(y.days[1], TODAY), "2 cases on 12 Dec");
  assert.equal(yearWords(y), "Jul 2026 to Jun 2027: 3 cases in Gas on 2 days.");
  assert.equal(spokenYear(y), "Jul 2026 to Jun 2027: 3 cases in Gas on 2 days. Jul 1, Dec 2.");
  assert.deepEqual([monthsOf(y)[0], monthsOf(y)[6], monthsOf(y)[11]], ["2026-07", "2027-01", "2027-06"]);

  const records = [older("a", "2026-09", { v1: { date: "2026-09-14" } }), older("b", "2026-09"), older("c", "2025-09")];
  const want = { days: [{ date: "2026-09-14", n: 1 }], monthOnly: 1 };
  const before = caseYear(records, [], TODAY);
  assert.deepEqual({ days: before.days, monthOnly: before.monthOnly }, want);
  // Carried over, the same two cases read the same, and count once.
  const after = caseYear(records, records.map((r) => fromCaseRecord(r)), TODAY);
  assert.deepEqual({ days: after.days, monthOnly: after.monthOnly }, want);
});

test("S-096: a touch picks a day that has a case, in the month touched when it has one; every day gets there", () => {
  const days = ["2026-07-03", "2026-07-20", "2026-09-30", "2027-02-28"].map((date) => row(`G-${date}`, date));
  const y = caseYear([], days, TODAY);
  const at = (month: string, day: number) => y.days[dayNear(y, month, day)].date;
  assert.equal(at("2026-07", 1), "2026-07-03");
  assert.equal(at("2026-07", 31), "2026-07-20");
  assert.equal(at("2026-09", 1), "2026-09-30");
  assert.equal(at("2026-08", 5), "2026-07-20", "a month with none: the nearest day");
  for (const m of monthsOf(y)) for (let d = 1; d <= 31; d++) assert.ok(at(m, d));
  for (const d of y.days) assert.equal(at(d.date.slice(0, 7), Number(d.date.slice(8))), d.date);
});

test("S-096: the year is one image with one sentence, and two full-size buttons read it day by day", async (t) => {
  const { data } = await app(t, []);
  const log = Array.from({ length: 300 }, (_, i) => row(`G-${i}`, addDays("2026-07-01", i % 150)));
  const year = caseYear([], log, TODAY);
  const view = screen("features/log/YearInGas.tsx", data);
  const draw = () => view.draw("YearInGas", { year, today: TODAY });
  const stops = draw().filter((x) => x.type === "Button" || x.props.accessibilityLabel || x.props.accessible);
  assert.deepEqual(stops.map((x) => x.props.title ?? x.props.accessibilityRole), ["image", "Earlier", "Later"]);
  assert.equal(stops[0].props.accessibilityLabel, spokenYear(year));
  const said = () => words(draw()).find((x) => / on \d/.test(x) && !/Jul 2026/.test(x));
  assert.equal(said(), "2 cases on 27 Nov");
  press(draw(), "Earlier");
  assert.equal(said(), "2 cases on 26 Nov");
  press(draw(), "Later");
  assert.equal(said(), "2 cases on 27 Nov");
  // The day's words change in length, so they stand outside the two buttons' row and after it: the buttons never move.
  const tree = draw();
  const day = tree.findIndex((x) => x.props.accessibilityLiveRegion === "polite");
  assert.ok(day > tree.findIndex((x) => x.props.title === "Later"));
  const buttons = tree.find((x) => x.type === "View" && x.props.style?.flexWrap === "wrap")!;
  assert.deepEqual([buttons.props.children].flat().map((x: { props: { title?: string } }) => x.props.title), ["Earlier", "Later"]);
  const picture = () => draw().find((x) => x.props.accessibilityRole === "image")!.props;
  picture().onLayout({ nativeEvent: { layout: { width: 303, height: 216 } } });
  picture().onPress({ nativeEvent: { locationX: 32 + 271 * (11.5 / 31), locationY: 216 * (1.5 / 12) } });
  assert.equal(said(), "2 cases on 12 Aug");
  assert.ok(words(draw()).some((x) => /in Gas only, not your ACGME log/.test(x)));
  assert.match(words(screen("features/log/YearInGas.tsx", data).draw("YearInGas", { year: caseYear([], [], TODAY), today: TODAY })).join(), /^No case in Gas this academic year yet\.$/);
});

test("S-604: an intracerebral count from ACGME that is behind says on the weekly review, as on Progress, to check how many were open", async (t) => {
  const check = "check on ACGME how many were open: a majority of 20 is 11";
  const { data, progress } = await app(t, []);
  await data.startingTotalsStore.update(() => startingTotals("2026-09-01", { ...others, intracerebral: 14 }, new Date(2026, 8, 1, 18), null));
  assert.ok(progress.folded().some((x) => JSON.stringify(x.props).includes(check)), words(progress.folded()).join("\n"));
  assert.ok(weekly(data).includes(`Intracerebral procedures: ${check}.`), weekly(data).join("\n"));
});
