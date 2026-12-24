/**
 * S-396, S-386, S-385, S-392, S-403, S-232, S-429, S-430 and S-205: a search, a checklist, a target or a calculator says
 * what is true and shows all of its answer. The app's own functions, screens and stores; synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { paceRows, type Residency } from "../content/acgme/pace";
import { startingTotals } from "../content/acgme/startingTotals";
import { anticoagulantTable } from "../content/anticoagulants";
import { VITAL_SIGNS } from "../content/appstore/pediatricVitals.v1";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import * as caseSections from "../content/caseSections";
import { addChecklist, newCase, type GasCase } from "../content/caseWorkspace";
import { requirements } from "../content/cases";
import { catalog } from "../content/catalog";
import { checkedDrugs } from "../content/drugChecks";
import { liveResults, spokenResult, splitResult } from "../content/toolLive";
import { toolDefinitions } from "../content/tools";
import { caseView } from "../features/case/caseView";
import * as todayView from "../features/today/todayView";
import { facetSearch } from "../services/librarySearch";
import { searchReferenceAnticoagulants, searchReferenceDrugs } from "../services/referenceSearch";
import { searchCases } from "../services/search";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, progressScreen, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-23";
const NOW = new Date(2026, 11, 23, 12);
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
const words = (tree: Tree) => tree.filter((x) => ["Txt", "Text", "Notice", "Heading"].includes(x.type as string)).map((x) => textIn(x).replace(/\s+/g, " ").trim());

async function stores(t: TestContext) {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
}

const log: AcgmeCase[] = [
  row("G-AAAA2", "2026-12-20", { procedure: "Cesarean delivery", asa: 2 }),
  row("G-AAAA3", "2026-12-12", { procedure: "Cesarean delivery", asa: 3 }),
  row("G-AAAA4", "2025-11-02", { procedure: "Cesarean delivery", asa: 2, emergency: true }),
  row("G-AAAA5", "2025-02-20", { procedure: "CABG x2", asa: 4 }),
  row("G-AAAA6", "2025-02-02", { procedure: "CABG x3", asa: 4 }),
];
const find = (q: string) => searchCases(log, q, (c) => ({ c, title: c.procedure ?? "" })).map((c) => c.caseId);

test("S-396: a number typed in a case search is that number: the ASA class, the year, the month and the graft count", () => {
  assert.deepEqual(find("cesarean"), ["G-AAAA2", "G-AAAA3", "G-AAAA4"]);
  assert.deepEqual(find("cesarean asa 2"), ["G-AAAA2", "G-AAAA4"]);
  assert.deepEqual(find("cesarean ASA 3"), ["G-AAAA3"]);
  assert.deepEqual(find("asa 2e"), ["G-AAAA4"]);
  assert.deepEqual(find("cesarean asa 5"), []);
  assert.deepEqual(find("cesarean 2025"), ["G-AAAA4"]);
  assert.deepEqual(find("cesarean 2024"), []);
  assert.deepEqual(find("december 2026"), ["G-AAAA2", "G-AAAA3"]);
  assert.deepEqual(find("20 february 2025"), ["G-AAAA5"]);
  assert.deepEqual(find("cabg x3"), ["G-AAAA6"]);
});

test("S-396: a date in the app's own 2026-03-12 form narrows from the year on, and an 03 elsewhere in a date is not March", () => {
  const dated = ["2026-03-12", "2026-03-20", "2026-05-03", "2026-11-03", "2025-03-09"].map((d, i) => row(`G-DDDD${i + 2}`, d, { procedure: "Cesarean delivery" }));
  const days = (q: string) => searchCases(dated, q, (c) => ({ c, title: c.procedure ?? "" })).map((c) => c.date);
  const march = ["2026-03-20", "2026-03-12"];
  for (const q of ["2026-03", "2026/03", "2026-3", "2026-03-", "cesarean 2026-03"]) assert.deepEqual(days(q), march, q);
  // Month and year with a space between are no date to the search: March first, as before S-396.
  assert.deepEqual(days("2026 03").slice(0, 2), march);
  // Each key of a date on the way to the whole of it.
  for (const [q, found] of [
    ["2026-", ["2026-11-03", "2026-05-03", ...march]],
    ["2026-1", ["2026-11-03"]],
    ["2026-0", ["2026-05-03", ...march]],
    ["2026-03-1", ["2026-03-12"]],
    ["2026/03/2", ["2026-03-20"]],
    ["2026-03-12", ["2026-03-12"]],
  ] as const) assert.deepEqual(days(q), found, q);
  assert.deepEqual(days("2026-04"), []);
});

const caseOf = (procedure: string): GasCase => newCase("w1", row("G-BBBB2", TODAY, { procedure }), "name", "", NOW);
const withLists = (procedure: string) => {
  let c = caseOf(procedure);
  for (const { setupId, title } of checklistsForLabel(procedure)) c = addChecklist(c, checklistFor(setupId)!, title, NOW).case;
  return c;
};

test("S-385: a step for a pregnant patient says so on the case page and is never the next step", () => {
  let c = withLists("laparoscopic appendectomy");
  const tilt = c.checklist.find((i) => /left uterine displacement/i.test(i.text))!;
  assert.equal(tilt.phase, "If she is pregnant");
  // Everything else done: the conditional lines are left, and none of them is offered.
  c = { ...c, checklist: c.checklist.map((i) => ({ ...i, done: i.phase !== tilt.phase })) };
  assert.equal(caseSections.nextAction(c.checklist), undefined);
  assert.equal(caseSections.checklistProgress(c.checklist).next, undefined);
  const drawn = caseView(c, { stage: "prep", profile: { acgme: true } }).groups.flatMap((g) => g.items);
  const shown = drawn.filter((i) => i.phase === tilt.phase);
  assert.ok(shown.length > 0);
  for (const i of shown) assert.match(i.text, /^If pregnant: /);
  for (const i of drawn) if (!/^if /i.test(i.phase)) assert.doesNotMatch(i.text, /^If pregnant/);
});

test("S-385: a cesarean down as General has its general anesthesia steps as the next ones, and a spinal does not", () => {
  const with_ = (anesthesia: "General" | "Spinal") => {
    let c = withLists("cesarean delivery");
    c = { ...c, checklist: c.checklist.map((i) => ({ ...i, done: i.phase !== "If general anesthesia" })) };
    assert.ok(c.checklist.some((i) => !i.done));
    assert.equal(c.draft.kind, "procedure");
    return { ...c, draft: { ...c.draft, anesthesia: [anesthesia] } } as GasCase;
  };
  const next = (c: GasCase) => caseSections.nextAction(c.checklist, caseSections.plannedAnesthesia(c));
  assert.match(next(with_("General"))!.text, /^Preoxygenate/);
  assert.equal(next(with_("Spinal")), undefined);
  assert.match(todayView.todayView({ work: [with_("General")], log: [], today: TODAY, acgme: true }).hero!.next!, /^Preoxygenate/);
});

test("S-386: one wrong letter in the operation offers the checklist it meant, on a tap and never by itself", async (t) => {
  const { nearProcedure } = await import("../content/nearProcedure");
  for (const [typed, meant] of [
    ["apendectomy", "appendectomy"],
    ["lap cholecystetomy", "cholecystectomy"],
    ["total knee arthroplsty", "arthroplasty"],
  ]) {
    assert.deepEqual(checklistsForLabel(typed), [], typed);
    assert.equal(nearProcedure(typed)?.meant, meant);
  }
  // Another operation is not a slip, nor is a name that already has its checklist or has none at all.
  for (const typed of ["appendectomy", "craniectomy", "gastrostomy tube", "no surgery named here"]) assert.equal(nearProcedure(typed), undefined, typed);

  const data = await stores(t);
  let c = caseOf("lap cholecystetomy");
  let said = "";
  const view = screen("features/case/DidYouMean.tsx", data);
  const draw = () => view.draw("DidYouMean", { c, save: async (f: (x: GasCase) => GasCase) => (c = f(c)), setNote: (s: string) => (said = s) });
  const title = "Did you mean cholecystectomy? Add its checklist";
  assert.ok(draw().some((n) => n.props.title === title));
  assert.equal(c.checklist.length, 0, "nothing is added until the tap");
  await press(draw(), title);
  assert.ok(c.checklist.length > 10);
  assert.equal(c.draft.procedure, "lap cholecystetomy", "the resident's own words stay");
  assert.match(said, new RegExp(`^Added ${c.checklist.length} items from `));
  assert.equal(draw().length, 0, "and the offer goes");
  c = { ...caseOf("lap cholecystetomy"), loggedAt: NOW.toISOString() };
  assert.equal(draw().length, 0, "no offer on a logged case");
});

test("S-392: a met minimum is not behind on Progress, Today or the weekly review, and a higher target is said to be the resident's own", async (t) => {
  const data = await stores(t);
  const residency: Residency = { start: "2024-07-01", years: 3 };
  const totals = Object.fromEntries(requirements.map(([, , min, ruleId]) => [ruleId, min]));
  await data.startingTotalsStore.update(() => startingTotals("2026-09-01", { ...totals, spinal: 45 }, new Date(2026, 8, 1, 18), null));
  await data.preferencesStore.update((p) => ({ ...p, residencyStart: residency.start, residencyYears: "3" as const }));
  await data.targetStore.update(() => ({ spinal: 60 }));
  // As before, the row is behind its own number.
  const [own] = paceRows([{ id: "spinal", ruleId: "spinal", title: "Spinal anesthesia", minimum: 60, completed: 45 }], residency, TODAY);
  assert.equal(own.status, "behind");

  const said = words(progressScreen(data).folded());
  // Every minimum but intracerebral, which ACGME's own number cannot settle (how many were open).
  const met = requirements.length - 1;
  assert.ok(said.includes(`${met} of ${met + 1}`), said.join("\n"));
  assert.ok(said.includes("1 not known · 1 behind your own target"), said.join("\n"));
  assert.ok(said.includes("Behind your own target · 1"), said.join("\n"));
  assert.equal(said.some((x) => /^Behind · |^Furthest behind/.test(x)), false, said.join("\n"));
  assert.ok(said.some((x) => x.startsWith(`Behind your target by ${own.behindBy} `) && x.includes("to reach your target")), said.join("\n"));

  const ring = screen("app/(tabs)/today/index.tsx", data, {
    "features/today/todayView": todayView,
    "features/AppLock": { useLock: () => ({ locked: false }) },
    "features/QuickLog": { localDate: () => TODAY, summary: () => "" },
  }).draw().filter((x) => x.type === "ChartValue");
  assert.equal(textIn(ring), "100%", "of the minimums that can be judged");

  const week = words(screen("app/weekly-review.tsx", data, { "features/QuickLog": { localDate: () => TODAY } }).draw());
  assert.ok(week.includes("Behind pace") && !week.includes("Minimums behind pace"), week.join("\n"));
  assert.ok(week.some((x) => x.includes("Your target 60 · ")), week.join("\n"));

  // With no residency start there is no pace, so nothing is behind: the target is only not reached yet.
  await data.preferencesStore.update((p) => ({ ...p, residencyStart: undefined }));
  const unpaced = words(progressScreen(data).folded());
  assert.ok(unpaced.some((x) => x.startsWith("Set when your residency started")), unpaced.join("\n"));
  assert.ok(unpaced.includes("1 not known · 1 not at your own target yet"), unpaced.join("\n"));
  assert.ok(unpaced.includes("Not at your own target yet · 1"), unpaced.join("\n"));
  assert.equal(unpaced.some((x) => /behind/i.test(x)), false, unpaced.join("\n"));

  // A target the resident is on pace for: the panel says why the list below has one more than ACGME's minimums do.
  await data.preferencesStore.update((p) => ({ ...p, residencyStart: residency.start }));
  await data.targetStore.update(() => ({ spinal: 50 }));
  const pacing = words(progressScreen(data).folded());
  assert.ok(pacing.includes("1 not known · 1 on pace for your own target"), pacing.join("\n"));
  assert.ok(pacing.includes("On pace · 1"), pacing.join("\n"));
  // In a four-year program ACGME's number has no dates, so whether it is on pace for the target is not known.
  await data.preferencesStore.update((p) => ({ ...p, residencyYears: "4" as const }));
  const undated = words(progressScreen(data).folded());
  assert.ok(undated.includes("1 not known · 1 not known for your own target"), undated.join("\n"));
  assert.ok(undated.includes("Not known · 2"), undated.join("\n"));
});

test("S-403: the lowest systolic pressure follows the PALS table at each age, and never lies above the normal range's floor", async (t) => {
  const palette: any = new Proxy({}, { get: () => "#000" });
  const styles: any = new Proxy({}, { get: () => ({}) });
  const s = screen("app/appstore/pediatric.tsx", await stores(t), {
    "features/V1Frame": { V1Title: "V1Title", V1Text: "Text", useTitleOnScroll: () => ({}) },
    "components/ui/legacyPalette": { useLegacyStyles: () => ({ Colors: palette, styles }) },
    "components/ui/clinical": { gridStacked: () => false },
    "components/ui/AdaptiveSlider": { default: "Slider" },
  });
  const tab = s.draw().find((n) => n.type === "Pressable" && textIn(n) === "Vitals");
  tab!.props.onPress();
  for (const [age, limits] of [
    [0, ["60 mmHg", "70 mmHg"]],
    [1, ["72 mmHg"]],
    [5, ["80 mmHg"]],
    [9, ["88 mmHg"]],
    [10, ["90 mmHg"]],
    [16, ["90 mmHg"]],
  ] as const) {
    s.draw().find((n) => n.props.accessibilityLabel === "Age (yr)")!.props.onValueChange(age);
    const tree = s.draw();
    assert.deepEqual(words(tree).filter((x) => /^\d+ mmHg$/.test(x)), limits, `${age} years`);
    assert.ok(tree.some((n) => n.type === "CitationPanel" && n.props.ids.includes("lit-sinton2022")), "with its source");
    const range = VITAL_SIGNS.find((v) => age >= v.minAge && age < v.maxAge)!;
    assert.ok(parseInt(limits[0], 10) <= parseInt(range.sbp, 10), `${age} years: within ${range.sbp}`);
  }
});

test("S-232: MAC, drip and antibiotic in the Library open that calculator, not the Weight page", async (t) => {
  const library = screen("features/Discovery.tsx", await stores(t));
  for (const [q, tab] of [["MAC", "mac"], ["drip", "drip"], ["antibiotic", "abx"]]) {
    const [first] = facetSearch(catalog, q, "all");
    assert.equal((library.module as any).entryRoute(first), `/appstore/calculators?tab=${tab}`, q);
  }
  // Every other word finds the row as it was, and browsing lists the catalog alone.
  assert.ok(facetSearch(catalog, "weight", "all").some((e) => e.id === "gas-calculators"));
  assert.equal(facetSearch(catalog, "", "all").length, catalog.length);
  assert.equal(facetSearch(catalog, "norepinephrine", "all")[0].kind, "drug");
});

const answers = (id: string, at: "first" | "last") => {
  const tool = toolDefinitions.find((x) => x.id === id)!;
  return liveResults(tool, Object.fromEntries((tool.choices ?? []).map((c) => [c.id, c.values.at(at === "first" ? 0 : -1)!])))!;
};

test("S-429: the tray holds the whole answer of the four calculators, and the full rows stay under the inputs", () => {
  for (const [id, at, said] of [
    ["periscope", "last", "Points: 40. Risk: High: 18.8% (95% CI 15.8–21.8)"],
    ["dasi", "first", "DASI score: 58.2 of 58.2. Against the METS threshold of 34: Above 34: lower risk"],
    ["dasi", "last", "DASI score: 0 of 58.2. Against the METS threshold of 34: 34 or below: not reassuring"],
    ["adult-ett", "first", "Depth at the teeth: About 21 cm. Internal diameter: 7–7.5 mm"],
    ["adult-ett", "last", "Depth at the teeth: About 23 cm. Internal diameter: 7.5–8 mm; up to 9 mm (M&M 7e)"],
    ["airway-assessment", "first", "Difficult intubation at that score: 8% in the derivation study. Difficult mask ventilation: High likelihood"],
    ["airway-assessment", "last", "Difficult intubation at that score: 4% in the derivation study. Difficult mask ventilation: Under 2 factors"],
  ] as const) {
    const rows = answers(id, at);
    assert.equal(spokenResult(rows, id), said);
    for (const scale of [1, 1.786, 3.571]) {
      const { hero, pinned, inline } = splitResult(rows, id, scale);
      for (const r of rows)
        assert.ok(inline.includes(r) || hero === r || pinned.includes(r), `${id} at ${scale}: ${r.label} is shown whole`);
      assert.ok(pinned.every((r) => r.value.length <= 40));
    }
  }
});

test("S-430: the older Drug reference finds Toradol, Robinul and Tylenol, puts Epinephrine first for epi, and names the Anticoag tab for heparin", async (t) => {
  const names = (q: string) => searchReferenceDrugs(checkedDrugs, q).map((d) => d.name);
  assert.equal(names("Toradol")[0], "Ketorolac");
  assert.equal(names("Tylenol")[0], "Acetaminophen IV (Ofirmev)");
  assert.equal(names("epi")[0], "Epinephrine");
  assert.deepEqual(names("Robinul"), names("glycopyrrolate"));
  assert.ok(names("Robinul").length > 0);
  assert.equal(facetSearch(catalog, "Toradol", "all")[0]?.id, "rx-ketorolac");
  assert.equal(facetSearch(catalog, "Tylenol", "all")[0]?.id, "rx-acetaminophen-iv-ofirmev");

  const opened: string[] = [];
  const palette: any = new Proxy({}, { get: () => "#000" });
  const styles: any = new Proxy({}, { get: () => ({}) });
  const s = screen("app/appstore/references.tsx", await stores(t), {
    "features/V1Frame": { V1Title: "V1Title", V1Text: "Text" },
    "components/ui/legacyPalette": { useLegacyStyles: () => ({ Colors: palette, styles }) },
    "services/referenceSearch": DRAWN,
    "expo-router": { router: { push: (href: string) => opened.push(href) } },
  });
  const search = (q: string) => {
    s.draw().find((n) => n.type === "TextInput")!.props.onChangeText(q);
    return words(s.draw());
  };
  const n = searchReferenceAnticoagulants(anticoagulantTable, "heparin").length;
  assert.ok(n > 0);
  assert.ok(search("heparin").includes(`The Anticoag tab has ${n} for this search.`));
  assert.equal(search("propofol").some((x) => /Anticoag tab/.test(x)), false);
  // S-679: a drug with a page in the Library and no card is listed first, with the cards that name it under it.
  assert.equal(names("Robinul").length, 1);
  for (const typed of ["glycopyrrolate", "Glyco", "Robinul", "robinal"]) {
    const shown = search(typed);
    assert.ok(shown.includes("Glycopyrrolate"), typed);
    assert.ok(shown.includes("Robinul. Doses and cautions are on its own page."), typed);
    assert.ok(shown.some((x) => /^2 results?$/.test(x)), `${typed}: ${shown.slice(0, 12).join(" | ")}`);
    assert.ok(shown.indexOf("Glycopyrrolate") < shown.indexOf("Neostigmine"), typed);
  }
  const link = () => s.draw().find((n) => n.props.testID === "drug-page");
  link()!.props.onPress();
  assert.deepEqual(opened, ["/library/drug-28"]);
  assert.ok(search("Emend").includes("Aprepitant"));
  assert.equal(search("Emend").some((x) => /No drug matches|^0 results/.test(x)), false);
  search("propofol");
  assert.equal(link(), undefined);
});

test("S-205: a calculator's long set of options is one list with a tick on the chosen row; a short set stays chips", async (t) => {
  const data = await stores(t);
  const row = { Row: (screen("components/ui/Row.tsx", data).module as any).Row, RowGroup: "RowGroup" };
  const chosen: string[] = [];
  const draw = (list: boolean, options: string[]) =>
    screen("components/ui/Choice.tsx", data, { "components/ui/Row": row }).draw("Choice", {
      label: "Product", options, value: options[1], onChange: (v: string) => void chosen.push(v), list,
    });
  const options = toolDefinitions.find((x) => x.id === "local-max")!.choices![0].values;
  assert.ok(options.length > 6);
  const tree = draw(true, options);
  const rows = tree.filter((n) => n.type === "PressableScale");
  assert.deepEqual(rows.map((r) => r.props.accessibilityLabel), options.map((o) => `Product: ${o}`));
  assert.deepEqual(rows.map((r) => r.props.accessibilityState.selected), options.map((_, i) => i === 1));
  assert.deepEqual(tree.filter((n) => n.type === "Icon").map((n) => n.props.name), ["tick"]);
  assert.equal(tree.filter((n) => n.type === "Button").length, 0);
  rows[2].props.onPress();
  assert.deepEqual(chosen, [options[2]]);
  assert.equal(draw(false, ["Yes", "No"]).filter((n) => n.type === "Button").length, 2);
});
