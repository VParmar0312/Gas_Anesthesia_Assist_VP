/**
 * S-677, S-678, S-681, S-680, S-502, S-571 and S-682: a search opens what was asked for, a checklist counts what applies,
 * a slip is offered before the case is saved, and a locked phone shows no case. The app's own functions and screens;
 * synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { casePrep } from "../content/casePrep";
import * as caseSections from "../content/caseSections";
import { addChecklist, newCase, type GasCase } from "../content/caseWorkspace";
import { catalog } from "../content/catalog";
import { upcoming } from "../content/todayCases";
import { calculatorViewHref, calculatorViewOf, toolSearch } from "../content/toolGroups";
import { toolDefinitions } from "../content/tools";
import { caseView } from "../features/case/caseView";
import { otherCaseCard } from "../features/case/orCaseCards";
import { planCard } from "../features/plan/planModel";
import * as todayView from "../features/today/todayView";
import { facetSearch } from "../services/librarySearch";
import { searchCases } from "../services/search";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-23";
const NOW = new Date(2026, 11, 23, 12);
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
const titles = (tree: Tree) => tree.map((n) => n.props.title).filter(Boolean);

async function stores(t: TestContext) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: NOW });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
}

test("S-677: ABL and EBV open the blood-loss view, in Library and in Tools", async (t) => {
  const { entryRoute } = screen("features/Discovery.tsx", await stores(t)).module as any;
  for (const q of ["ABL", "EBV", "abl", "ebv"]) {
    assert.equal(entryRoute(facetSearch(catalog, q, "all")[0]), "/appstore/calculators?tab=blood", `Library: ${q}`);
    const view = calculatorViewOf(toolSearch(q)[0].id);
    assert.equal(view && calculatorViewHref(view.tab), "/appstore/calculators?tab=blood", `Tools: ${q}`);
  }
});

const log: AcgmeCase[] = [
  row("G-AAAA2", "2026-12-19", { procedure: "Cesarean delivery", asa: 2 }),
  row("G-AAAA3", "2026-12-02", { procedure: "Lap cholecystectomy", asa: 3 }),
  row("G-AAAA4", "2025-12-19", { procedure: "CABG x3", asa: 4, emergency: true }),
  row("G-AAAA5", "2025-08-14", { procedure: "Spinal fusion", asa: 3 }),
  row("G-AAAA6", "2026-06-30", { procedure: "Decompression, lumbar", asa: 1, note: "echo 2025 EF 55" }),
  row("G-AAAA7", "2025-06-30", { procedure: "Septoplasty", asa: 2 }),
];
const found = (q: string) => searchCases(log, q, (c) => ({ c, title: c.procedure ?? "" })).map((c) => Number(c.caseId.at(-1))).sort();

test("S-678: a case search reads a month-first date, a month alone, an academic year, a half-typed year and a Roman class", () => {
  for (const [q, ids] of [
    ["Dec 19", [2, 4]],
    ["dec 19 2026", [2]],
    ["December 19, 2026", [2]],
    ["Sat Dec 19", [2]],
    ["19 December 2026", [2]],
    ["december", [2, 3, 4]],
    // And the operation that starts with it.
    ["dec", [2, 3, 4, 6]],
    ["cesarean december", [2]],
    ["ASA III", [3, 5]],
    ["asa class iii", [3, 5]],
    ["asa 3", [3, 5]],
    ["ASA IVE", [4]],
    ["asa 2 dec", [2]],
    // The academic year ACGME counts: 1 July to 30 June.
    ["2025-2026", [4, 5, 6]],
    ["2025-26", [4, 5, 6]],
    ["202", [2, 3, 4, 5, 6, 7]],
    ["cabg 202", [4]],
    // A number in the case's own words is still found.
    ["echo 2025", [6]],
  ] as const)
    assert.deepEqual(found(q), ids, q);
});

test("S-678: each way to type a case's day, month, year or class finds that case, and no other day, month or class", () => {
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const roman = ["", "I", "II", "III", "IV", "V"];
  const cases = Array.from({ length: 60 }, (_, i) =>
    row(`G-BB${String.fromCharCode(65 + Math.floor(i / 26))}${String.fromCharCode(65 + (i % 26))}Q`, `${2024 + (i % 3)}-${String((i % 12) + 1).padStart(2, "0")}-${String(((i * 7) % 28) + 1).padStart(2, "0")}`, { procedure: "Craniotomy", asa: ((i % 5) + 1) as 1 }));
  for (const c of cases) {
    const [y, m, d] = c.date.split("-").map(Number), month = months[m - 1], short = month.slice(0, 3), asa = c.kind === "pain" ? 1 : c.asa!;
    for (const [q, same] of [
      [`${short} ${d}`, (x: AcgmeCase) => x.date.slice(5) === c.date.slice(5)],
      [`${month} ${d}, ${y}`, (x: AcgmeCase) => x.date === c.date],
      [`${d} ${short} ${y}`, (x: AcgmeCase) => x.date === c.date],
      [`craniotomy ${month.toLowerCase()}`, (x: AcgmeCase) => x.date.slice(5, 7) === c.date.slice(5, 7)],
      [`${short} ${y}`, (x: AcgmeCase) => x.date.slice(0, 7) === c.date.slice(0, 7)],
      [`ASA ${roman[asa]} ${short}`, (x: AcgmeCase) => x.kind !== "pain" && x.asa === asa && x.date.slice(5, 7) === c.date.slice(5, 7)],
    ] as const)
      assert.deepEqual(
        searchCases(cases, q, (x) => ({ c: x, title: x.procedure ?? "" })).map((x) => x.caseId).sort(),
        cases.filter(same).map((x) => x.caseId).sort(),
        `${q} for ${c.date}`,
      );
  }
});

test("S-678: the right cases come first: the date typed before a note that names it, and a room or a name before a date read into it", () => {
  const cases: AcgmeCase[] = [
    row("G-CCCC2", "2026-06-30", { procedure: "Hip fracture", asa: 3, note: "echo 2025 EF 55. Moved from 19 Dec, MI Dec 2025, cholecystectomy 2025" }),
    row("G-CCCC3", "2025-03-10", { procedure: "Septoplasty", asa: 3, note: "cholecystectomy at 20" }),
    row("G-CCCC4", "2025-12-19", { procedure: "Cholecystectomy", asa: 3 }),
    row("G-CCCC5", "2026-06-20", { procedure: "ORIF left ankle", asa: 2, attending: "Dr. Lane", site: "OR 5" }),
    row("G-CCCC6", "2026-01-05", { procedure: "Colectomy", asa: 2, attending: "Dr. June", site: "OR 20" }),
    row("G-CCCC7", "2026-02-05", { procedure: "Cholecystectomy", asa: 2, attending: "Dr. Mayo", site: "OR 20" }),
    row("G-CCCC8", "2024-05-05", { procedure: "Hernia repair", asa: 1, attending: "Dr. Mayo", site: "OR 3", note: "oral midazolam" }),
    row("G-CCCC9", "2026-07-05", { procedure: "Cholecystectomy", asa: 1, attending: "Dr. Lane", site: "OR 3", note: "may need a line" }),
  ];
  const order = (q: string) => searchCases(cases, q, (c) => ({ c, title: c.procedure ?? "" })).map((c) => Number(c.caseId.at(-1)));
  for (const [q, first] of [
    // The date: its own cases, newest first, then the note that names it.
    ["2025", [4, 3, 2]],
    ["asa 3 2025", [4, 3, 2]],
    ["cholecystectomy 2025", [4, 3, 2]],
    ["19 dec", [4, 2]],
    ["dec 19", [4]],
    ["dec 2025", [4, 2]],
    // The words, then the date they could also be.
    ["or 20", [7, 6]],
    ["cholecystectomy or 20", [7]],
    ["Dr. June", [6]],
    ["Dr. Mayo May", [8]],
    ["Dr. June 2026", [6]],
    ["or 5 jun", [5]],
    // The class given, then the one a note names.
    // A word that could be a month, far from the others, is the month.
    ["hernia may", [8]],
    // Only the month is taken out, not the same letters in a name.
    ["mayo may", [8]],
  ] as const)
    assert.deepEqual(order(q).slice(0, first.length), first, q);
});

const withLists = (procedure: string, more: object = {}): GasCase => {
  let c = newCase("w1", row("G-BBBB2", TODAY, { procedure, ...more }), "name", "", NOW);
  for (const { setupId, title } of checklistsForLabel(procedure)) c = addChecklist(c, checklistFor(setupId)!, title, NOW).case;
  return c;
};
const onPage = (c: GasCase) => caseView(c, { stage: "prep", profile: { acgme: true } });

test("S-681: with only steps that do not apply left, every page says the list is done, with one number, and hides none", () => {
  const start = withLists("laparoscopic appendectomy");
  const c: GasCase = { ...start, checklist: start.checklist.map((i) => ({ ...i, done: !/^if /i.test(i.phase) })) };
  assert.ok(c.checklist.some((i) => !i.done && caseSections.hasCheckbox(i)), "a step for a pregnant patient is left");

  const page = onPage(c);
  assert.equal(page.progress.done, page.progress.total);
  assert.equal(page.progress.next, undefined);
  const count = ({ done, total }: { done: number; total: number }) => `${done} of ${total}`;
  const one = count(page.progress);
  assert.equal(count({ done: page.groups.reduce((n, s) => n + s.done, 0), total: page.groups.reduce((n, s) => n + s.total, 0) }), one, "its sections");
  assert.equal(count(upcoming([c], TODAY)[0]), one, "Today");
  assert.equal(count(planCard(c, "Today", TODAY)), one, "Plan");
  assert.equal(count(otherCaseCard(c, TODAY)), one, "OR");
  assert.equal(casePrep(c, []).find((l) => l.id === "checklist")!.done, true, "the prep line");
  // Every line is still on the page, and a closed section names what it did not count.
  assert.equal(page.groups.reduce((n, s) => n + s.items.length, 0), c.checklist.length);
  assert.ok(page.groups.reduce((n, s) => n + s.ifNeeded, 0) > 0);
  // Ticked, it counts.
  const all = onPage({ ...c, checklist: c.checklist.map((i) => ({ ...i, done: true })) }).progress;
  assert.ok(all.total > page.progress.total && all.done === all.total);
});

test("S-681: a general anesthetic counts its own steps, and a section of steps that do not apply is still drawn", async (t) => {
  const steps = (anesthesia: string[]) => onPage(withLists("cesarean delivery", { anesthesia })).progress.total;
  assert.ok(steps(["General"]) > steps(["Spinal"]));

  const data = await stores(t);
  const section = (props: object) =>
    screen("components/flow/ChecklistSection.tsx", data).draw("ChecklistSection", { title: "Before", done: 0, total: 0, children: null, ...props });
  assert.equal(section({}).length, 0);
  assert.ok(section({ ifNeeded: 1 }).some((n) => textIn(n) === "1 more if it applies"));
  assert.ok(section({ ifNeeded: 2, done: 3, total: 3 }).some((n) => textIn(n) === "2 more if they apply"));
});

const NEAR = "Did you mean cholecystectomy?";
const NO = "No, keep it as typed";

test("S-680: a misspelled operation is offered while it is typed, and a tap puts the word right with nothing else changed", async (t) => {
  const data = await stores(t);
  const near = screen("features/case/DidYouMean.tsx", data).module as any;
  const sheet = screen("features/capture/CaptureSheet.tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}), useIsFocused: () => true },
    "features/capture/readCapture": DRAWN,
    "features/capture/boardStaff": DRAWN,
    "features/case/DidYouMean": near,
  }, true);
  const type = (v: string) => {
    sheet.draw().find((n) => n.props.label === "Note or board")!.props.onChange(v);
    sheet.draw();
    t.mock.timers.tick(400);
    sheet.draw();
    return sheet.draw();
  };
  const text = () => sheet.draw().find((n) => n.props.label === "Note or board")!.props.value;
  await press(type("Lap cholecystetomy 45F"), NEAR);
  assert.equal(text(), "Lap cholecystectomy 45F");
  assert.equal(titles(type("Lap cholecystectomy 45F")).includes(NEAR), false);
  // In a note the word may be history.
  assert.equal(titles(type("Cesarean section, spinal. Prior cholecystetomy.")).includes(NEAR), false);
  assert.ok(titles(type("lap cholecystetomy")).includes(NEAR));
  assert.equal(data.workspaceStore.snapshot().data.length, 0, "nothing is saved yet");
});

test("S-680: an offer put away does not come back for that name, there or on any case, and another slip is still offered", async (t) => {
  const data = await stores(t);
  const draw = (procedure: string) =>
    screen("features/case/DidYouMean.tsx", data).draw("DidYouMean", {
      c: newCase("w1", row("G-BBBB2", TODAY, { procedure }), "name", "", NOW), save: async () => {}, setNote: () => {},
    });
  assert.ok(titles(draw("lap cholecystetomy")).includes(`${NEAR} Add its checklist`));
  await press(draw("lap cholecystetomy"), NO);
  await data.preferencesStore.update((p) => p);
  assert.deepEqual(titles(draw("lap cholecystetomy")), []);
  assert.deepEqual(titles(draw("Cholecystetomy, open")), []);
  assert.equal(titles(draw("apendectomy")).length, 2);
});

test("S-502: while Gas is locked, Today names no unreadable case and the pediatric page shows no age, weight or dose", async (t) => {
  const data = await stores(t);
  // As in tests/page-of-case-s478.test.ts: the form is keyed by its case, and the test needs the key.
  const jsx = (type: unknown, props: object, key?: string) => ({ type, props, key });
  for (const locked of [false, true]) {
    const lock = {
      useLock: () => ({ locked }),
      Private: ({ children, fallback = "Locked" }: { children: unknown; fallback?: unknown }) => (locked ? fallback : children),
    };
    const today = screen("app/(tabs)/today/index.tsx", data, {
      "features/today/todayView": todayView,
      "features/AppLock": lock,
      "features/QuickLog": { localDate: () => TODAY, summary: () => "" },
    }).draw();
    assert.equal(today.some((n) => n.type === "StoreHealth"), !locked, "Today");
    const tree = screen("app/(tabs)/today/pediatric-setup.tsx", data, {
      "features/AppLock": lock,
      "expo-router": { useRouter: () => ({ push() {} }), useLocalSearchParams: () => ({ age: "48", weight: "17", caseId: "a" }) },
      "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "Fragment" },
    }).draw();
    assert.equal(tree.some((n) => n.type === "Field"), !locked, "its age and weight");
    assert.ok(tree.some((n) => n.props.title === "Open pediatric sizing and doses"), "the way on stays");
    assert.equal(tree.some((n) => /\d mg\b/.test(textIn(n).replace(/\s+/g, " "))), !locked, "its doses");
  }
});

test("S-682: on a calculator's page a long list folds to the option chosen, with every option one tap away", async (t) => {
  const data = await stores(t);
  const theme: any = new Proxy({}, { get: (_, k) => (typeof k === "string" ? theme : undefined) });
  const { Choice } = screen("components/ui/Choice.tsx", data).module as any;
  let moved = 0;
  const kit: Record<string, unknown> = {
    Choice,
    useTheme: () => theme,
    useRoleStyle: () => ({}),
    useRevealInScreen: () => () => {},
    useScreenPlace: () => ({ toTop: () => void moved++ }),
  };
  const ui = new Proxy(kit, { get: (o, k: string) => o[k] ?? k });
  const [a, b] = toolDefinitions.find((x) => x.id === "block-compare")!.choices!.map((c) => c.values);
  const page = (pin: boolean) => {
    const s = screen("features/ToolPanel.tsx", data, { "components/ui": ui }, true);
    return () => s.draw("ToolPanel", { id: "block-compare", prefill: {}, answered: {}, pin }).filter((n) => n.type === "Row");
  };
  // In the sheet over a case nothing folds: the page behind it must not move.
  assert.equal(page(false)().length, a.length + 2 * b.length);

  const rows = page(true);
  // The first block is not chosen yet, so its options show; the other two are "None".
  assert.equal(rows().length, a.length + 2);
  rows()[3].props.onPress();
  assert.deepEqual(rows().map((r) => [r.props.title, r.props.value]), [[a[3], "Change"], ["None", "Change"], ["None", "Change"]]);
  assert.equal(moved, 1, "the page goes to the set just answered");
  assert.equal(rows()[0].props.label, `First block: ${a[3]}. Change`);
  rows()[1].props.onPress();
  assert.deepEqual(rows().slice(1, 1 + b.length).map((r) => r.props.title), b, "one tap, and every option is there");
  assert.equal(moved, 1);
  rows()[1 + 5].props.onPress();
  assert.deepEqual(rows().map((r) => r.props.title), [a[3], b[5], "None"]);
});

test("S-571: the case the surface budgets are measured on has an attending", () => {
  const src = fs.readFileSync(path.join(__dirname, "../../scripts/review-pack.js"), "utf8");
  assert.match(src, /stored\.write\("pages", stored\.read\("pages"\)\.map\(\(c\) => \(c\.id === caseId \? .*attending: "Attending A"/);
});
