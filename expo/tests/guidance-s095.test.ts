/**
 * S-095 and K-36a: where the cases for each minimum come from, what is already planned, and the workdays a connected
 * calendar shows without a case. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { guidanceFor, knownRotations, minimumsOnService, plannedLine, rotationLine, servicesLine } from "../content/acgme/guidance";
import { minimumSetups, openBrainSetups } from "../content/acgme/minimumSetups";
import { minimumsCountedBy, type AcgmeCase } from "../content/acgme/caseModel";
import { draftFromTemplate, starterTemplates } from "../content/acgme/quickLog";
import { rules } from "../content/acgme/rules";
import { caseSetupIndex } from "../content/caseSetupIndex";
import { confirmAsks, type GasCase } from "../content/caseWorkspace";
import { rotationOn, services, type Rotation } from "../content/rotations";
import { classify, type Shift, type ShiftKind } from "../content/schedule";
import type { ScheduleState } from "../content/scheduleFeeds";
import { addDays } from "../content/serviceDay";
import { workdaysLine, workdaysWithoutCase } from "../content/workdays";
import { caseNamed, deriveSetups, minimumSetupsFile } from "../scripts/minimumSetups";
import { dayTitleIn } from "../utils/dayTitle";
import { fileText } from "./helpers/source";
import { fromCaseRecord } from "../content/acgme/migrate";
import type { CaseRecord } from "../content/cases";
import { page, row } from "./helpers/cases";

const ids = rules.minimums.map((m) => m.id);
const ctx = { today: "2026-12-23", yearInProgram: 1 as const, site: "", attending: "" };

test("S-095: every one of the 15 minimums has a rotation, a starter or a setup, and none is named that is not one", () => {
  assert.equal(ids.length, 15);
  for (const id of ids) {
    const g = guidanceFor(id, starterTemplates);
    assert.ok(g.services.length, `${id}: no service`);
    assert.ok(g.setups.length + g.starters.length + g.counts.length > 0, `${id}: nothing says what counts`);
    assert.match(servicesLine(g.services), /^Usually on .* rotations\.$/);
  }
  const named = [...Object.values(minimumsOnService).flat(), ...Object.keys(minimumSetups)];
  assert.deepEqual(named.filter((id) => !ids.includes(id)), []);
  assert.deepEqual(Object.keys(minimumsOnService), [...services]);
});

test("S-095: every setup and starter named is logged as a case that counts toward that minimum", () => {
  let checked = 0;
  for (const id of ids) {
    for (const setupId of minimumSetups[id] ?? []) {
      const setup = caseSetupIndex.find((s) => s.id === setupId);
      assert.ok(setup, setupId);
      const c = caseNamed(setup.title.replace(/: case setup$/, ""));
      assert.ok(c && minimumsCountedBy(c).includes(id), `${setupId} does not count toward ${id}`);
      checked++;
    }
    for (const s of guidanceFor(id, starterTemplates).starters)
      assert.ok(minimumsCountedBy(draftFromTemplate(s, ctx)).includes(id), `${s.id} does not count toward ${id}`);
  }
  assert.ok(checked >= 15, `${checked}`);
  for (const id of openBrainSetups) {
    const c = caseNamed(caseSetupIndex.find((s) => s.id === id)!.title.replace(/: case setup$/, ""))!;
    assert.match(c.kind === "procedure" ? c.category! : "", /^Intracerebral, open/);
  }
});

test("S-095: the setups are what the app derives now, not a list kept by hand (npm run gen:minimum-setups)", () => {
  assert.equal(fileText("content/acgme/minimumSetups.ts"), minimumSetupsFile());
  // A title that reads as a spinal anesthetic because the operation is on the spine is never named.
  const { setups } = deriveSetups();
  assert.equal(setups.spinal, undefined);
  assert.equal(setups["peripheral-nerve-block"], undefined);
});

test("S-095: the resident's own templates come first, and without an open majority only open cases are offered", () => {
  const own = { ...starterTemplates.find((t) => t.id === "cesarean-spinal")!, id: "mine", title: "My cesarean" };
  assert.deepEqual(guidanceFor("cesarean", [own, ...starterTemplates]).starters.map((s) => s.id), ["mine", "cesarean-spinal"]);
  const brain = guidanceFor("intracerebral", starterTemplates, true);
  assert.ok(brain.setups.length && brain.setups.every((s) => openBrainSetups.includes(s.id)));
});

const TODAY = "2026-12-23";
const planned = (id: string, date: string, more: Partial<AcgmeCase> = {}, over: Partial<GasCase> = {}): GasCase => ({
  ...page(id, `G-${id}`, false, date),
  draft: row(`G-${id}`, date, more),
  ...over,
});
const cabg = { category: "Cardiac with CPB" } as Partial<AcgmeCase>;

test("S-095: a planned case is named only while it is open, not past, and its given answers count", () => {
  const line = (pages: GasCase[], id = "cardiac") => plannedLine(id, pages, TODAY);
  assert.equal(line([planned("a", "2026-12-24", cabg)]), "Counts: 1 case planned tomorrow");
  assert.equal(line([planned("a", TODAY, cabg)]), "Counts: 1 case planned today");
  assert.equal(line([planned("a", "2026-12-28", cabg)]), "Counts: 1 case planned on Mon 28 Dec");
  assert.equal(line([planned("a", "2027-01-04", cabg)]), "Counts: 1 case planned on Mon 4 Jan 2027");
  assert.equal(line([planned("a", "2026-12-24", cabg), planned("b", "2026-12-24", cabg)]), "Counts: 2 cases planned tomorrow");
  assert.equal(line([planned("b", "2026-12-28", cabg), planned("a", "2026-12-24", cabg)]), "Counts: 2 cases planned, the first tomorrow");
  const no: [string, GasCase][] = [
    ["past", planned("a", "2026-12-22", cabg)],
    ["logged", planned("a", TODAY, cabg, { loggedAt: "2026-12-23T10:00:00Z" })],
    ["not mine", planned("a", TODAY, cabg, { notMine: true })],
    ["the sample", planned("a", TODAY, { ...cabg, sample: true } as Partial<AcgmeCase>)],
    ["another case", planned("a", TODAY)],
  ];
  for (const [what, p] of no) assert.equal(line([p]), "", what);
  // An age band nobody gave is a placeholder, so it promises nothing.
  const child = { ageBand: "<3 months" } as Partial<AcgmeCase>;
  assert.equal(line([planned("a", TODAY, child)], "peds-under-3mo"), "Counts: 1 case planned today");
  assert.equal(line([planned("a", TODAY, child, { asks: confirmAsks(["ageBand"]) })], "peds-under-3mo"), "");
  // S-240: 20 without an open majority are helped by an open case only.
  const coil = planned("a", TODAY, { category: "Intracerebral, endovascular" } as Partial<AcgmeCase>);
  assert.equal(plannedLine("intracerebral", [coil], TODAY, true), "");
  assert.equal(plannedLine("intracerebral", [coil], TODAY), "Counts: 1 case planned today");
  // S-354: ACGME's number of today may hold today's cases, so only a later one moves the bar.
  assert.equal(plannedLine("cardiac", [planned("a", TODAY, cabg)], TODAY, false, TODAY), "");
  assert.equal(plannedLine("cardiac", [planned("a", TODAY, cabg), planned("b", "2026-12-24", cabg)], TODAY, false, TODAY), "Counts: 1 case planned tomorrow");
  assert.equal(plannedLine("cardiac", [planned("a", TODAY, cabg)], TODAY, false, "2026-12-22"), "Counts: 1 case planned today");
});

const own = (service: Rotation["service"], start: string, end: string, name: string = service): Rotation => ({ id: `${service}${start}`, name, service, start, end });
const shift = (date: string, kind: ShiftKind = "or", more: Partial<Shift> = {}): Shift => ({
  id: `f|${date}|${kind}|${more.start ?? ""}`,
  date,
  start: "07:00",
  end: `${date}T17:00`,
  allDay: false,
  kind,
  service: "General OR",
  title: "Synthetic",
  source: "f",
  ...more,
});
const allDay = (date: string, end: string, kind: ShiftKind, more: Partial<Shift> = {}) => shift(date, kind, { allDay: true, start: undefined, end, ...more });
const feed = (...shifts: Shift[]): ScheduleState => ({
  feeds: [{ id: "f", label: "Synthetic", host: "cal.example.test", connectedAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" }],
  shifts,
});

test("S-095: a rotation Gas knows is named, the resident's own before the calendar's", () => {
  const cardiac = allDay("2027-01-04", "2027-01-31", "rotation", { service: "Cardiac" });
  assert.equal(rotationLine("cardiac", knownRotations([], [cardiac]), TODAY), "Coming up: Cardiac, from Mon 4 Jan 2027");
  assert.equal(rotationLine("cardiac", knownRotations([own("Cardiac", "2026-12-01", "2026-12-28")], []), TODAY), "On now: Cardiac, to Mon 28 Dec");
  // His own month over the calendar's block: the calendar's is not named.
  assert.equal(rotationLine("cardiac", knownRotations([own("Neuro", "2027-01-04", "2027-01-31")], [cardiac]), TODAY), "");
  assert.equal(rotationLine("cardiac", knownRotations([own("Cardiac", "2026-11-01", "2026-11-28")], []), TODAY), "");
  assert.equal(rotationLine("cardiac", knownRotations([], []), TODAY), "");
});

test("S-095: where two rotations overlap the later entry wins, as everywhere, so a vacation inside a block is no rotation", () => {
  const block = own("Cardiac", "2026-12-01", "2026-12-31");
  const away = own("Other", "2026-12-20", "2026-12-31", "Vacation");
  const line = (known: Rotation[], today = TODAY) => rotationLine("cardiac", knownRotations(known, []), today);
  assert.equal(line([block, away]), "");
  assert.equal(line([block, away], "2026-12-10"), "On now: Cardiac, to Sat 19 Dec");
  // Entered the other way round, the block is the later entry.
  assert.equal(line([away, block]), "On now: Cardiac, to Thu 31 Dec");
  // The block goes on after the vacation, or its first days are away: the day it is next really on.
  const long = own("Cardiac", "2026-12-01", "2027-01-15");
  assert.equal(line([long, away]), "Coming up: Cardiac, from Fri 1 Jan 2027");
  const next = own("Cardiac", "2027-01-04", "2027-01-31");
  assert.equal(line([next, own("Other", "2027-01-01", "2027-01-10", "Vacation")]), "Coming up: Cardiac, from Mon 11 Jan 2027");
  assert.equal(line([next, own("Other", "2027-01-01", "2027-02-10", "Vacation")]), "");
  // Its last day is the one before the vacation, before another rotation, or of the last of two in a row.
  assert.equal(line([own("Cardiac", "2026-12-01", "2027-01-31"), own("Critical care", "2026-12-24", "2026-12-31")]), "On now: Cardiac, to Wed 23 Dec");
  assert.equal(line([own("Cardiac", "2026-12-01", "2026-12-28"), own("Cardiac", "2026-12-29", "2027-01-25")]), "On now: Cardiac, to Mon 25 Jan 2027");
  // The earliest one that is coming, whatever the order they were entered in.
  assert.equal(line([own("Cardiac", "2027-03-01", "2027-03-28"), next]), "Coming up: Cardiac, from Mon 4 Jan 2027");
});

test("S-095: generated rotations: the line agrees with rotationOn on every day", () => {
  let seed = 7;
  const upTo = (n: number) => Math.floor(((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * (n + 1));
  const said = new Set<string>();
  for (let round = 0; round < 400; round++) {
    const known = Array.from({ length: upTo(5) }, () => {
      const start = addDays(TODAY, upTo(60) - 30);
      return own((["Cardiac", "Neuro", "Other"] as const)[upTo(2)], start, addDays(start, upTo(28)));
    });
    const helps = (back: number) => rotationOn(known, addDays(TODAY, back))?.service === "Cardiac";
    const first = Array.from({ length: 70 }, (_, i) => i).find(helps);
    const line = rotationLine("cardiac", known, TODAY);
    const ends = Array.from({ length: 70 }, (_, i) => i).find((i) => !helps(i))!;
    const want = first === undefined ? "" : first === 0 ? `On now: Cardiac, to ${dayTitleIn(addDays(TODAY, ends - 1), TODAY)}` : `Coming up: Cardiac, from ${dayTitleIn(addDays(TODAY, first), TODAY)}`;
    assert.ok(line === want, `${line} | ${want} | ${JSON.stringify(known)}`);
    said.add(line.slice(0, 6));
  }
  assert.equal(said.size, 3);
});

const n = (schedule: ScheduleState, log: string[] = [], today = TODAY, rotations: Rotation[] = []) =>
  workdaysWithoutCase(schedule, rotations, log.map((date, i) => row(`G-${i}`, date)), today);

test("K-36a: only days the calendar shows as worked, in the last 14, before today, with no case that day", () => {
  assert.equal(n({ feeds: [], shifts: [shift("2026-12-22")] }), null, "no calendar, no line");
  assert.equal(workdaysLine(null), "");
  assert.equal(workdaysLine(0), "");
  assert.equal(workdaysLine(1), "1 workday on your calendar without a case logged in Gas, last 14 days.");
  assert.equal(workdaysLine(3), "3 workdays on your calendar without a case logged in Gas, last 14 days.");
  const worked = ["2026-12-21", "2026-12-22"].map((d) => shift(d));
  assert.equal(n(feed(...worked)), 2);
  assert.equal(n(feed(...worked), ["2026-12-21"]), 1);
  assert.equal(n(feed(shift("2026-12-09"), shift("2026-12-08"))), 1, "the 14th day back counts, the 15th does not");
  assert.equal(n(feed(shift(TODAY), shift("2026-12-24"))), 0, "today and later");
  for (const kind of ["callHome", "didactics", "clinic", "other", "off", "postCall"] as const) assert.equal(n(feed(shift("2026-12-22", kind))), 0, kind);
  assert.equal(n(feed(shift("2026-12-22", "clinic", { service: "Pain medicine" }))), 1, "a pain clinic day has patients to log");
  assert.equal(n(feed(allDay("2026-12-01", "2026-12-28", "rotation"))), 0, "a block does not say which days were worked");
  assert.equal(n(feed(shift("2026-12-22"), allDay("2026-12-20", "2026-12-22", "off"))), 0, "vacation over an OR day");
  assert.equal(n(feed(shift("2026-12-22"), shift("2026-12-22", "callIn", { start: "17:00", end: "2026-12-23T07:00" }))), 1, "one day, one count");
  // The sample case is not a case.
  assert.equal(workdaysWithoutCase(feed(shift("2026-12-22")), [], [{ ...row("G-1", "2026-12-22"), sample: true } as AcgmeCase], TODAY), 1);
});

test("K-36a: a call that runs past midnight is one workday, and its case may carry either date", () => {
  const call = shift("2026-12-20", "callIn", { start: "17:00", end: "2026-12-21T07:00" });
  assert.equal(n(feed(call)), 1);
  assert.equal(n(feed(call), ["2026-12-20"]), 0);
  assert.equal(n(feed(call), ["2026-12-21"]), 0);
  assert.equal(n(feed(call), ["2026-12-19", "2026-12-22"]), 1);
});

test("K-36a: one timed entry over several nights is held by a case of any of its days, and a week of nights does not say which", () => {
  const weekend = shift("2026-12-18", "callIn", { start: "17:00", end: "2026-12-21T07:00", title: "Weekend call" });
  assert.equal(n(feed(weekend)), 1);
  for (const date of ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"]) assert.equal(n(feed(weekend), [date]), 0, date);
  assert.equal(n(feed(weekend), ["2026-12-17", "2026-12-22"]), 1);
  assert.equal(n(feed(shift("2026-12-13", "callIn", { start: "19:00", end: "2026-12-18T07:00", title: "Night float" }))), 0);
});

test("K-36a: a call that is still running, or that ended this morning, is not a day without a case yet", () => {
  const call = shift("2026-12-22", "callIn", { start: "17:00", end: "2026-12-23T07:00" });
  assert.equal(n(feed(call)), 0);
  assert.equal(n(feed(call), [], "2026-12-24"), 1);
  // One that ends at midnight ended the evening before.
  assert.equal(n(feed(shift("2026-12-22", "callIn", { start: "15:00", end: "2026-12-23T00:00" }))), 1);
  // Over a year end.
  const eve = feed(shift("2026-12-31", "callIn", { start: "17:00", end: "2027-01-01T07:00" }));
  assert.deepEqual([n(eve, [], "2027-01-01"), n(eve, [], "2027-01-02")], [0, 1]);
});

test("K-36a: a case in the older log counts on its day, and one that kept only its month leaves that month unsaid", () => {
  const older = (id: string, month: string, date?: string): CaseRecord => ({ id, month, ageMonths: 600, asa: 2, emergency: false, procedure: "Synthetic", techniques: ["general"], credits: [], note: "", ...(date ? { v1: { date } } : {}) });
  const count = (schedule: ScheduleState, records: CaseRecord[], today = TODAY) => {
    const carried = records.map((r) => fromCaseRecord(r));
    const before = workdaysWithoutCase(schedule, [], [], today, records);
    // Carried over to the ACGME form, the same cases say the same, whether or not the old records are still read.
    assert.equal(workdaysWithoutCase(schedule, [], carried, today, records), before);
    assert.equal(workdaysWithoutCase(schedule, [], carried, today), before);
    return before;
  };
  const day = feed(shift("2026-12-21"));
  assert.equal(count(day, []), 1);
  assert.equal(count(day, [older("a", "2026-12", "2026-12-21")]), 0);
  assert.equal(count(day, [older("a", "2026-12", "2026-12-20")]), 1);
  assert.equal(count(day, [older("a", "2026-12")]), 0);
  assert.equal(count(day, [older("a", "2026-11")]), 1);
  // Its month is not the date's: the date is not trusted (caseYear), so only the month is known.
  assert.equal(count(day, [older("a", "2026-11", "2026-12-21")]), 1);
  // Only December is unsaid; a night into it may be the case of either month.
  const both = feed(shift("2026-11-27"), shift("2026-12-02"));
  assert.equal(count(both, [older("a", "2026-12")], "2026-12-05"), 1);
  const night = feed(shift("2026-11-30", "callIn", { start: "17:00", end: "2026-12-01T07:00" }));
  assert.equal(count(night, [older("a", "2026-12")], "2026-12-05"), 0);
  assert.equal(count(night, [older("a", "2026-10")], "2026-12-05"), 1);
});

test("K-36a: an entry that says there is no case, or that covers more than a working week, is no workday", () => {
  for (const title of ["No call", "Jeopardy call", "Preop phone call", "Resident meeting conference room", "Orientation or onboarding", "Labor Day"])
    assert.equal(n(feed(shift("2026-12-21", classify(title).kind, { title }))), 0, title);
  for (const title of ["Main OR", "Room 12", "Late call", "Endo suite", "Night call", "L&D day shift"]) assert.equal(n(feed(shift("2026-12-21", classify(title).kind, { title }))), 1, title);
  // The same day holds real work too.
  assert.equal(n(feed(shift("2026-12-21", "callIn", { title: "No call" }), shift("2026-12-21"))), 1);
  assert.equal(n(feed(allDay("2026-12-14", "2026-12-18", "or"))), 5, "Monday to Friday");
  assert.equal(n(feed(allDay("2026-12-07", "2026-12-20", "callIn"))), 0, "two weeks of nights do not say which");
});

test("K-36a: the resident's own rotation wins over the calendar", () => {
  const worked = feed(shift("2026-12-21"), shift("2026-12-22"));
  assert.equal(n(worked, [], TODAY, [own("Critical care", "2026-12-22", "2026-12-31")]), 1);
  assert.equal(n(worked, [], TODAY, [own("Other", "2026-12-22", "2026-12-31", "Vacation")]), 1);
  assert.equal(n(worked, [], TODAY, [own("Other", "2026-12-22", "2026-12-31", "Block 7")]), 2);
  const icu = feed(shift("2026-12-22", "callIn", { service: "Critical care" }));
  assert.equal(n(icu), 0);
  assert.equal(n(icu, [], TODAY, [own("Cardiac", "2026-12-22", "2026-12-31")]), 1);
});

test("K-36a: generated calendars with known gaps, over month ends, a year end and a leap day", () => {
  let seed = 95;
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (const today of ["2026-12-02", "2027-01-05", "2027-03-01", "2028-03-04", "2027-07-01"])
    for (let round = 0; round < 40; round++) {
      const shifts: Shift[] = [];
      const log: string[] = [];
      let gaps = 0;
      for (let back = 25; back >= -10; back--) {
        const date = addDays(today, -back);
        const pick = random();
        const worked = pick < 0.6;
        if (worked) shifts.push(shift(date));
        else if (pick < 0.7) shifts.push(allDay(date, date, "off"), shift(date));
        const logged = random() < 0.5;
        if (logged) log.push(date);
        if (worked && !logged && back >= 1 && back <= 14) gaps++;
      }
      assert.equal(n(feed(...shifts), log, today), gaps, `${today}, round ${round}`);
    }
});
