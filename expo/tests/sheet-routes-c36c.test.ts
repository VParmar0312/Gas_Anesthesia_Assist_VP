/**
 * T-C3.6c (Y-11b): Wrap up and the first-run sheet are pages of their own on the iPhone, by the pattern of Starting totals. What is
 * answered, checked or typed outlives Crisis, the app lock and the app switcher, in memory only; a Log that runs ends wherever the
 * resident is, and is said on the Log tab. Run under React, over a stand-in for the router (helpers/sheetPages.ts). Synthetic only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { confirmAsks, newCase, type GasCase } from "../content/caseWorkspace";
import { forgetSheets } from "../content/sheetHold";
import { storeWriteProblems, storeWriteText } from "../content/storeHealth";
import { NOT_SAVED } from "../services/store";
import { row } from "./helpers/cases";
import { DRAWN, textIn } from "./helpers/screen";
import { firstRun, sheetPhone } from "./helpers/sheetPages";
import { fileText } from "./helpers/source";
import { until } from "./helpers/underReact";

const TODAY = "2026-12-22", NOW = new Date(2026, 11, 22, 12);
const LOG = "/log", WRAP = "/wrap-up", FIRST = "/first-run", HOME = "/today";
const real = createRequire(__filename);
type Way = { sheet: boolean };
const BOTH: Way[] = [{ sheet: true }, { sheet: false }];
/** The words on the page, in its order. */
const said = (p: { parts: () => { type: string; props: any }[] }, type: string) => p.parts().filter((x) => x.type === type).map((x) => textIn(x as never));

/** The words that scroll in the sheet: not those of its footer. */
const formOf = (p: { parts: () => { type: string; props: any }[] }) => textIn(p.parts().find((x) => x.type === "ScrollView") as never);

// ---- Wrap up ----

const page = (id: string, label: string, procedure: string, ask = true): GasCase => ({ ...newCase(id, row(label, TODAY, { procedure }), "name", "synthetic", NOW), ...(ask ? { asks: confirmAsks(["asa"]) } : {}) }) as GasCase;
async function wrapUp(t: TestContext, opts: { sheet?: boolean; first?: string[] } = {}, cases = [page("a", "G-22222", "Hernia repair"), page("b", "G-22223", "Tonsillectomy"), page("c", "G-22224", "Thyroidectomy", false)]) {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const felt: string[] = [];
  const own = Object.fromEntries(["logBatch", "wrapUpModel", "wrapUpValues", "wrapUpWrite"].map((f) => [`features/log/${f}`, real(`../features/log/${f}`)]));
  const p = await sheetPhone(t, {
    file: "features/log/WrapUp.tsx", entry: "WrapUp", route: WRAP, ...opts,
    modules: { ...own, "features/log/WrapUpRow": DRAWN, "features/log/IncludeValues": { IncludeValues: "IncludeValues", withValues: (x: unknown) => x }, "features/moveReader": { moveReader() {} }, "services/haptics": { feel: (what: string) => void felt.push(what) } },
    before: (data) => data.workspaceStore.update(() => cases),
  });
  const chip = (name: RegExp) => p.parts().find((x) => name.test(x.props.label ?? ""))!.props;
  return {
    ...p, chip, felt,
    open: () => p.tap("Wrap up"),
    choose: (name: RegExp) => p.step("tap", () => chip(name).onPress()),
    /** What the sheet shows of the three: the folded row, the chosen chip, the check. */
    shows: () => ({
      folded: p.parts().filter((x) => x.type === "Row" && x.props.icon === "tick").map((x) => x.props.title.replace(/\u00a0/g, " ")),
      checked: p.parts().filter((x) => x.type === "Check").map((x) => x.props.checked),
    }),
    logged: () => p.data.workspaceStore.snapshot().data.filter((c) => c.loggedAt).map((c) => c.id),
  };
}
const ASA = /^Hernia repair: .* 3$/;
const answered = { folded: ["Hernia repair · ASA 3"], checked: [true] };

for (const { sheet } of BOTH)
  test(`T-C3.6c: Wrap up ${sheet ? "is a page of its own" : "is drawn over the Log tab"}; its answers and checks are there again after the lock and the app switcher`, async (t) => {
    const p = await wrapUp(t, { sheet });
    await p.open();
    assert.deepEqual(p.nav.now(), sheet ? [LOG, WRAP] : [LOG]);
    await p.choose(ASA);
    await p.choose(/^Log Thyroidectomy/);
    assert.deepEqual(p.shows(), answered);
    for (const away of [{ locked: false, hidden: true }, { locked: true, hidden: false }]) {
      await p.lock(away);
      assert.deepEqual(p.shows(), { folded: [], checked: [] }, "nothing of it is drawn");
      await p.lock({ locked: false, hidden: false });
      assert.deepEqual(p.shows(), answered);
    }
    assert.doesNotMatch(JSON.stringify([...p.raw.disk.files, p.raw.disk.manifest]), /"values"/, "in memory only");
    // Close asks while something is answered; Discard alone drops it.
    await p.tap("Close");
    assert.ok(p.asks());
    await p.tap("Keep editing");
    assert.deepEqual(p.shows(), answered);
    await p.tap("Close");
    await p.tap("Discard");
    assert.deepEqual(p.nav.now(), [LOG]);
    await p.open();
    assert.deepEqual(p.shows(), { folded: [], checked: [false] }, "dropped");
    await p.tap("Close");
    assert.deepEqual([p.asks(), p.has("Close")], [false, false], "with nothing answered it closes at once");
    await p.close();
  });

test("T-C3.6c: Wrap up over Crisis: nothing is asked, and the answers, the checks and an opened case are there again", async (t) => {
  const p = await wrapUp(t);
  await p.open();
  await p.choose(ASA);
  await p.choose(/^Log Thyroidectomy/);
  await p.step("tap", () => p.parts().find((x) => x.type === "Row" && x.props.icon === "tick")!.props.onPress());
  assert.deepEqual(p.shows().folded, answered.folded, "opened again, its row stays over its questions");
  const open = () => p.parts().find((x) => x.type === "Row" && x.props.icon === "tick")!.props.expanded;
  const was = open();
  await p.tap("Crisis");
  assert.deepEqual(p.nav.now(), [LOG, "/(tabs)/or/crisis"]);
  assert.ok(p.nav.did.every((x) => !/values|asa|Hernia/i.test(x)), "nothing of it in an address");
  await p.step("later", () => p.nav.toHome());
  await p.open();
  assert.deepEqual([p.shows(), open()], [answered, was]);
  await p.close();
});

for (const { sheet } of BOTH)
  test(`T-C3.6c: one Log for all that is answered and checked, ${sheet ? "from its page" : "drawn"}: two presses log once, the sheet goes, and the Log tab says it until the next opening`, async (t) => {
    const p = await wrapUp(t, { sheet });
    await p.open();
    await p.choose(ASA);
    await p.choose(/^Log Thyroidectomy/);
    await p.tap("Log 2 cases", 2);
    await until(() => p.logged().length);
    await p.settle();
    assert.deepEqual([p.logged(), p.nav.now()], [["a", "c"], [LOG]]);
    assert.deepEqual(p.felt.filter((x) => x === "caseSaved"), ["caseSaved"], "one Log ran");
    assert.deepEqual(said(p, "Notice"), [said(p, "Notice")[0]]);
    assert.match(said(p, "Notice")[0], /^Logged 2/);
    await p.open();
    assert.deepEqual(said(p, "Notice"), []);
    assert.deepEqual(p.shows(), { folded: [], checked: [] });
    await p.close();
  });

test("T-C3.6c: while it logs the list stands still, and a Log under way when Crisis is opened ends, once, and is said on the Log tab", async (t) => {
  const p = await wrapUp(t);
  await p.open();
  await p.choose(ASA);
  let go = () => {};
  const held = new Promise<void>((done) => (go = done));
  const load = p.data.filingStore.load.bind(p.data.filingStore);
  t.mock.method(p.data.filingStore, "load", async () => (await held, load()));
  await p.tap("Log 1 case");
  // As the save takes the case off the list: the sheet still draws it as it was at the tap.
  await p.step("later", () => void p.data.workspaceStore.update((v) => v.filter((c) => c.id !== "b")), 20);
  assert.deepEqual([p.shows().folded, said(p, "Txt").some((x) => /Tonsillectomy/.test(x))], [answered.folded, true]);
  await p.tap("Crisis");
  assert.deepEqual(p.nav.now().at(-1), "/(tabs)/or/crisis", "a save never holds Crisis back");
  assert.deepEqual(p.logged(), []);
  go();
  await until(() => p.logged().length);
  await p.settle();
  assert.deepEqual([p.logged(), p.nav.now().at(-1)], [["a"], "/(tabs)/or/crisis"], "nothing takes Crisis away");
  await p.step("later", () => p.nav.toHome());
  assert.match(said(p, "Notice")[0], /^Logged 1/);
  await p.open();
  assert.deepEqual(p.shows().folded, [], "and the answer is not there to be logged twice");
  await p.close();
});

test("T-C3.6c: Wrap up's answers are there after a crisis of two hours, over midnight", async (t) => {
  const p = await wrapUp(t);
  await p.open();
  await p.choose(ASA);
  await p.tap("Crisis");
  t.mock.timers.setTime(new Date(2026, 11, 23, 0, 40).getTime());
  await p.step("later", () => p.nav.toHome());
  await p.open();
  assert.deepEqual([p.nav.now(), p.shows().folded], [[LOG, WRAP], answered.folded]);
  await p.close();
});

test("T-C3.6c: Crisis pressed between a Log's two writes: it ends, and is said on the Log tab", async (t) => {
  const p = await wrapUp(t);
  await p.open();
  await p.choose(ASA);
  let go = () => {};
  const held = new Promise<void>((done) => (go = done));
  const change = p.data.caseRecords.change.bind(p.data.caseRecords);
  let asked = 0;
  t.mock.method(p.data.caseRecords, "change", async (...x: Parameters<typeof change>) => (++asked === 2 ? (await held, change(...x)) : change(...x)));
  await p.tap("Log 1 case");
  await until(() => asked === 2);
  // The answer stands on the case by now, so the sheet holds nothing but the Log that runs.
  assert.equal((p.data.workspaceStore.snapshot().data.find((c) => c.id === "a")!.draft as { asa?: number }).asa, 3);
  await p.tap("Crisis");
  await p.step("later", () => p.nav.toHome());
  go();
  await until(() => p.logged().length);
  await p.settle();
  assert.match(said(p, "Notice")[0], /^Logged 1/);
  await p.close();
});

test("T-C3.6c: a Log the phone refuses says why in the sheet, and every answer stays; also when it was left meanwhile", async (t) => {
  for (const left of [false, true]) {
    const p = await wrapUp(t);
    await p.open();
    await p.choose(ASA);
    p.raw.refuse = () => true;
    await p.tap("Log 1 case");
    if (left) {
      await p.tap("Crisis");
      await p.step("later", () => p.nav.toHome());
      // The Log tab's StoreHealth says it there, and stops with the next save; a second notice of ours would not.
      const health = () => storeWriteText(storeWriteProblems(p.data.allStores.map(({ name, store }) => ({ name, sound: store.sound, ...store.snapshot() })) as never));
      await until(() => health());
      assert.match(health()!, /your cases was not saved on this phone/);
      assert.deepEqual(said(p, "Notice"), []);
      await p.open();
    }
    await until(() => said(p, "Notice").length);
    assert.deepEqual([said(p, "Notice"), p.shows().folded, p.logged()], [[NOT_SAVED], answered.folded, []]);
    // S-897: in the form that scrolls, never in the pinned footer.
    assert.ok(formOf(p).includes(NOT_SAVED));
    p.raw.refuse = () => false;
    await p.tap("Log 1 case");
    await until(() => p.logged().length);
    await p.settle();
    assert.deepEqual(p.logged(), ["a"]);
    await p.close();
    t.mock.timers.reset();
  }
});

for (const { sheet } of BOTH)
  test(`T-C3.6c: a page opened from Wrap up comes once the sheet has gone, ${sheet ? "over the Log tab" : "drawn"}, and the answers are there when it is opened again`, async (t) => {
    const p = await wrapUp(t, { sheet }, [page("a", "G-22222", "Hernia repair"), { ...page("x", "G-22223", "Cesarean", false), draft: { ...page("x", "G-22223", "Cesarean", false).draft, caseId: "case7" } } as GasCase]);
    await p.open();
    await p.choose(ASA);
    await p.tap("Open case page");
    assert.deepEqual(p.nav.now(), [LOG, "/case/x?log=1"], "over the Log tab, not over a sheet");
    assert.equal(p.nav.did.at(-1), "push /case/x?log=1");
    await p.step("later", () => p.nav.toHome());
    assert.equal(p.nav.did.filter((x) => /case/.test(x)).length, 1);
    await p.open();
    assert.deepEqual(p.shows().folded, answered.folded);
    // The Log tab on Progress and back: its row goes and comes, and the answers are still held.
    await p.tap("Open case page");
    await p.step("later", () => p.nav.toHome());
    await p.step("later", () => p.nav.leave(), 20);
    assert.equal(p.has("Wrap up"), false);
    await p.step("later", () => p.nav.toHome(), 20);
    await p.open();
    assert.deepEqual(p.shows().folded, answered.folded);
    await p.close();
  });

test("T-C3.6c: Log a case of an empty Wrap up closes it first; its address alone leads to Log", async (t) => {
  const p = await wrapUp(t, {}, [page("a", "G-22222", "Hernia repair")]);
  await p.open();
  await p.step("later", () => void p.data.workspaceStore.update(() => []), 20);
  await p.tap("Log a case");
  assert.deepEqual(p.nav.now(), [LOG, "/capture?mode=log"]);
  await p.close();
  t.mock.timers.reset();
  for (const { sheet } of BOTH) {
    const cold = await wrapUp(t, { sheet, first: [WRAP] });
    await cold.settle();
    assert.deepEqual(cold.nav.now(), [LOG]);
    await cold.close();
    t.mock.timers.reset();
  }
});

// ---- The first run ----

for (const { sheet } of BOTH)
  test(`T-C3.6c: the first-run sheet ${sheet ? "is a page of its own" : "is drawn over Today"}: Skip leads, Crisis is last, Done is the one filled button; Skip is for good`, async (t) => {
    const p = await firstRun(t, { sheet });
    assert.ok(p.has("Set up") && p.has("Skip"));
    await p.tap("Set up");
    assert.deepEqual(p.nav.now(), sheet ? [HOME, FIRST] : [HOME]);
    const inSheet = p.parts().slice(p.parts().findIndex((x) => x.type === "SafeAreaView"));
    const titles = inSheet.map((x) => x.props).filter((x) => x.onPress && x.title && x.title !== "Enter the exact start date").map((x) => [x.title, !!x.danger, !!(x.plain || x.subtle)]);
    assert.deepEqual(titles, [["Skip", false, false], ["Crisis", true, !sheet], ["Done", false, false]]);
    await p.type("Main site", "Synthetic General");
    // By the bar: the card has one of its own under the sheet.
    await p.step("tap", () => inSheet.find((x) => x.props.title === "Skip")!.props.onPress(), 40);
    assert.equal(p.asks(), false, "Skip asks nothing");
    assert.deepEqual([p.nav.now(), p.has("Set up"), p.has("Done")], [[HOME], false, false]);
    const { trainingAsked, homeSite } = p.data.preferencesStore.snapshot().data;
    assert.deepEqual([trainingAsked, homeSite], [true, undefined]);
    await p.close();
  });

test("T-C3.6c: a site and an attending typed on the first run are there again after Crisis and after a pull down, and the card stays", async (t) => {
  const p = await firstRun(t);
  await p.tap("Set up");
  await p.type("Main site", "Synthetic General");
  await p.type("Usual attending", "Synthetic Attending");
  await p.tap("Crisis");
  assert.deepEqual(p.nav.now(), [HOME, "/(tabs)/or/crisis"], "nothing is asked");
  assert.ok(p.nav.did.every((x) => !/Synthetic/.test(x)));
  assert.doesNotMatch(JSON.stringify([...p.raw.disk.files, p.raw.disk.manifest]), /Synthetic General|Synthetic Attending/, "in memory only");
  for (const away of [() => p.nav.toHome(), () => p.nav.pull()]) {
    await p.step("later", away, 20);
    assert.deepEqual([p.asks(), p.nav.now()], [false, [HOME]]);
    await p.tap("Set up");
    assert.deepEqual([p.field("Main site")!.value, p.field("Usual attending")!.value], ["Synthetic General", "Synthetic Attending"]);
  }
  await p.tap("Done");
  await until(() => p.data.preferencesStore.snapshot().data.homeSite);
  await p.settle();
  const { homeSite, homeAttending, trainingAsked } = p.data.preferencesStore.snapshot().data;
  assert.deepEqual([homeSite, homeAttending, trainingAsked, p.nav.now(), p.has("Set up")], ["Synthetic General", "Synthetic Attending", true, [HOME], false]);
  await p.close();
});

test("S-173: a first-run sheet drawn over Today, which the lock does not cover, goes with the card, and what was typed comes back", async (t) => {
  const p = await firstRun(t, { sheet: false });
  await p.tap("Set up");
  await p.type("Main site", "Synthetic General");
  await p.lock({ locked: true, hidden: false });
  assert.deepEqual([p.has("Set up"), p.field("Main site")], [false, undefined]);
  await p.lock({ locked: false, hidden: false });
  assert.equal(p.field("Main site")!.value, "Synthetic General");
  await p.close();
});

test("T-C3.6c: VoiceOver's escape and Android's Back put the first-run sheet away as a pull down does; neither is Skip", async (t) => {
  for (const { sheet } of BOTH) {
    const p = await firstRun(t, { sheet });
    await p.tap("Set up");
    const out = p.parts().find((x) => x.props.onAccessibilityEscape)!.props.onAccessibilityEscape;
    await p.step("tap", out, 20);
    assert.deepEqual([p.nav.now(), p.has("Done"), p.has("Set up")], [[HOME], false, true]);
    assert.equal(p.data.preferencesStore.snapshot().data.trainingAsked, undefined);
    await p.close();
  }
});

test("T-C3.6c: the first-run sheet opens on what is stored, writes nothing over it, and a year chosen before Crisis is still chosen", async (t) => {
  const p = await firstRun(t, { before: (data) => data.preferencesStore.update((v) => ({ ...v, homeSite: "Main OR", homeAttending: "Attending B" })) });
  await p.tap("Set up");
  assert.deepEqual([p.field("Main site")!.value, p.field("Usual attending")!.value], ["Main OR", "Attending B"]);
  const choice = (label: string) => p.parts().find((x) => x.type === "Choice" && x.props.label === label)!.props;
  await p.step("tap", () => choice("Program length").onChange("4 years"));
  await p.step("tap", () => choice("Year").onChange("CA-2"));
  await until(() => p.data.preferencesStore.snapshot().data.residencyStart);
  assert.deepEqual([p.data.preferencesStore.snapshot().data.residencyStart, choice("Year").value], ["2024-07-01", "CA-2"]);
  // With nothing typed there is no draft to give back: the answers come from the store.
  await p.tap("Crisis");
  await p.step("later", () => p.nav.toHome());
  await p.tap("Set up");
  assert.deepEqual([choice("Year").value, choice("Program length").value], ["CA-2", "4 years"]);
  await p.tap("Done");
  await until(() => p.data.preferencesStore.snapshot().data.trainingAsked);
  assert.deepEqual([p.data.preferencesStore.snapshot().data.homeSite, p.data.preferencesStore.snapshot().data.homeAttending], ["Main OR", "Attending B"]);
  await p.close();
});

const EXACT = "Residency start (YYYY-MM-DD)";
type FirstRun = Awaited<ReturnType<typeof firstRun>>;
const prefsOf = (p: FirstRun) => p.data.preferencesStore.snapshot().data;
const choiceOf = (p: FirstRun, label: string) => p.parts().find((x) => x.type === "Choice" && x.props.label === label)!.props;
const chosen = (p: FirstRun) => [choiceOf(p, "Year").value, choiceOf(p, "Program length").value];
const pick = async (p: FirstRun, label: string, to: string) => {
  await p.step("tap", () => choiceOf(p, label).onChange(to));
  await p.settle();
};
/** Every way out that answers nothing; on the iPhone the page goes, elsewhere the drawn sheet is only put away. */
const crisis = async (p: FirstRun) => (await p.tap("Crisis"), await p.step("later", () => p.nav.toHome(), 20));
const pull = (p: FirstRun) => p.step("later", () => p.nav.pull(), 20);
const escape = (p: FirstRun) => p.step("tap", p.parts().find((x) => x.props.onAccessibilityEscape)!.props.onAccessibilityEscape, 20);
const WAYS = [["Crisis", true, crisis], ["a pull down", true, pull], ["VoiceOver's escape", true, escape], ["Escape on a drawn sheet", false, escape]] as const;

for (const [way, sheet, leave] of WAYS)
  test(`T-C3.6c: each first-run answer by itself is there again after ${way}`, async (t) => {
    // Each alone: with two, either one would keep the draft for both.
    const alone: [string, (p: FirstRun) => Promise<unknown>, (p: FirstRun) => unknown, unknown][] = [
      ["the site", (p) => p.type("Main site", "Synthetic General"), (p) => p.field("Main site")!.value, "Synthetic General"],
      ["the attending", (p) => p.type("Usual attending", "Synthetic Attending"), (p) => p.field("Usual attending")!.value, "Synthetic Attending"],
      ["the length", (p) => pick(p, "Program length", "4 years"), chosen, ["", "4 years"]],
      ["the year", (p) => pick(p, "Year", "CA-2"), chosen, ["CA-2", "3 years"]],
      ["a length the phone refused", async (p) => ((p.raw.refuse = () => true), await pick(p, "Program length", "4 years")), chosen, ["", "4 years"]],
      ["a year the phone refused", async (p) => ((p.raw.refuse = () => true), await pick(p, "Year", "CA-2")), chosen, ["CA-2", "3 years"]],
      ["an exact start", async (p) => (await p.tap("Enter the exact start date"), await p.type(EXACT, "2025-08-15")), (p) => p.field(EXACT)?.value, "2025-08-15"],
    ];
    for (const [what, give, read, is] of alone) {
      const p = await firstRun(t, { sheet });
      await p.tap("Set up");
      await give(p);
      assert.deepEqual(read(p), is, what);
      await leave(p);
      assert.deepEqual([p.has("Done"), p.has("Set up")], [false, true], what);
      await p.tap("Set up");
      assert.deepEqual(read(p), is, `${what}, after ${way}`);
      await p.close();
    }
  });

for (const [way, sheet, leave] of WAYS)
  test(`T-C3.6c: an answer stored while a first-run draft is held is never written over by it, after ${way}`, async (t) => {
    const p = await firstRun(t, { sheet });
    await p.tap("Set up");
    await p.type("Main site", "Synthetic General");
    await leave(p);
    // As Preferences, the Log tab's residency form or a restored backup stores them.
    await p.step("later", () => p.data.preferencesStore.update((v) => ({ ...v, homeAttending: "Attending Z", residencyStart: "2025-07-01", residencyYears: "3" as const })), 20);
    await p.tap("Set up");
    assert.deepEqual([p.field("Main site")!.value, p.field("Usual attending")!.value, ...chosen(p)], ["Synthetic General", "Attending Z", "CA-2", "3 years"]);
    // The same field, stored later than it was typed here: the later one counts.
    await p.type("Usual attending", "Attending Q");
    await leave(p);
    await p.step("later", () => p.data.preferencesStore.update((v) => ({ ...v, homeAttending: "Attending Y" })), 20);
    await p.tap("Set up");
    assert.equal(p.field("Usual attending")!.value, "Attending Y");
    await p.tap("Done");
    await until(() => prefsOf(p).trainingAsked);
    const { homeSite, homeAttending, residencyStart, residencyYears } = prefsOf(p);
    assert.deepEqual([homeSite, homeAttending, residencyStart, residencyYears], ["Synthetic General", "Attending Y", "2025-07-01", "3"]);
    await p.close();
  });

test("T-C3.6c: what was typed on the first run is there after a crisis of two hours, over midnight", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 22, 22, 50) });
  const p = await firstRun(t);
  await p.tap("Set up");
  await p.type("Main site", "Synthetic General");
  await p.tap("Crisis");
  t.mock.timers.setTime(new Date(2026, 11, 23, 0, 50).getTime());
  await p.step("later", () => p.nav.toHome());
  await p.tap("Set up");
  assert.equal(p.field("Main site")!.value, "Synthetic General");
  await p.close();
});

test("T-C3.6c: Skip on the card forgets what was typed in the sheet", async (t) => {
  const p = await firstRun(t);
  await p.tap("Set up");
  await p.type("Usual attending", "Synthetic Attending");
  await pull(p);
  await p.tap("Skip");
  await until(() => prefsOf(p).trainingAsked);
  await p.settle();
  await p.step("later", () => p.nav.router.push(FIRST), 60);
  assert.deepEqual([p.nav.now(), p.field("Usual attending")], [[HOME], undefined], "its address leads to Today");
  await p.close();
});

test("T-C3.6c: a year refused as it was chosen is saved with Done, and with Skip; not over a start stored since", async (t) => {
  for (const [end, since, start] of [["Done", false, "2024-07-01"], ["Skip", false, "2024-07-01"], ["Done", true, "2025-08-15"]] as const) {
    const p = await firstRun(t);
    await p.tap("Set up");
    p.raw.refuse = () => true;
    await pick(p, "Program length", "4 years");
    await pick(p, "Year", "CA-2");
    assert.deepEqual([prefsOf(p).residencyStart, chosen(p), said(p, "Notice")], [undefined, ["CA-2", "4 years"], [NOT_SAVED]]);
    p.raw.refuse = () => false;
    if (since) {
      await crisis(p);
      await p.step("later", () => p.data.preferencesStore.update((v) => ({ ...v, residencyStart: "2025-08-15", residencyYears: "4" as const })), 20);
      await p.tap("Set up");
      assert.deepEqual(chosen(p), ["", "4 years"], "no chip for a start that is not 1 July");
    }
    await p.step("tap", () => p.parts().filter((x) => x.props.title === end).at(-1)!.props.onPress(), 40);
    await until(() => prefsOf(p).trainingAsked);
    assert.deepEqual([prefsOf(p).residencyStart, prefsOf(p).residencyYears], [start, "4"], end);
    await p.close();
  }
});

test("T-C3.6c: a length chosen beside an exact start is saved with that start; one chosen before the year is the year's", async (t) => {
  const p = await firstRun(t, { before: (data) => data.preferencesStore.update((v) => ({ ...v, residencyStart: "2024-08-15", residencyYears: "3" as const })) });
  await p.tap("Set up");
  assert.deepEqual(chosen(p), ["", "3 years"]);
  await pick(p, "Program length", "4 years");
  assert.deepEqual([prefsOf(p).residencyStart, prefsOf(p).residencyYears, chosen(p)], ["2024-08-15", "4", ["", "4 years"]]);
  await p.close();
  const q = await firstRun(t);
  await q.tap("Set up");
  await pick(q, "Program length", "4 years");
  assert.deepEqual([prefsOf(q).residencyStart, prefsOf(q).residencyYears], [undefined, "4"]);
  await crisis(q);
  await q.tap("Set up");
  await pick(q, "Year", "CA-2");
  assert.deepEqual([prefsOf(q).residencyStart, prefsOf(q).residencyYears], ["2024-07-01", "4"]);
  await q.close();
});

test("T-C3.6c: a first-run answer the phone refuses is said in the sheet, which stays, and nothing typed is lost", async (t) => {
  const p = await firstRun(t);
  await p.tap("Set up");
  await p.type("Main site", "MRN 12345678");
  await p.tap("Done");
  assert.match(said(p, "Notice")[0], /looks like patient information/);
  assert.equal(p.data.preferencesStore.snapshot().data.homeSite, undefined);
  // C3.6d (S-888, 90), table procedure: was a reason at the top, which stays, or the field would go up under the typing. It stands under
  // its own box now, stays while that is still wrong, and goes once it is put right.
  await p.type("Main site", "MRN 1234567");
  assert.match(said(p, "Notice")[0], /looks like patient information/);
  await p.type("Main site", "Synthetic General");
  assert.deepEqual(said(p, "Notice"), []);
  p.raw.refuse = () => true;
  await p.step("tap", () => p.parts().filter((x) => x.props.title === "Skip").at(-1)!.props.onPress(), 40);
  assert.deepEqual([said(p, "Notice"), p.nav.now()], [[NOT_SAVED], [HOME, FIRST]], "Skip too");
  await p.step("tap", () => p.parts().find((x) => x.props.title === "Done")!.props.onPress(), 40);
  assert.deepEqual([said(p, "Notice"), p.nav.now()], [[NOT_SAVED], [HOME, FIRST]], "and Done");
  // S-897: what the phone refused is about no box: at the top, it stays under the typing until the next press.
  await p.type("Main site", "Synthetic General");
  assert.deepEqual(said(p, "Notice"), [NOT_SAVED]);
  assert.equal(p.field("Main site")!.value, "Synthetic General");
  await p.close();
});

// ---- Both, and the message of Starting totals ----

test("T-C3.6c: Erase everything forgets what Wrap up and the first run hold; each registers itself", async (t) => {
  const w = await wrapUp(t);
  await w.open();
  await w.choose(ASA);
  await w.tap("Crisis");
  for (const src of ["features/log/WrapUp.tsx", "features/welcome/FirstRunSheet.tsx"].map((f) => fileText(f))) {
    assert.match(src, /^import \{ sheetHold \} from "\.\.\/\.\.\/content\/sheetHold";$/m);
    assert.equal((src.match(/= sheetHold</g) ?? []).length, 1);
    assert.doesNotMatch(src, /AsyncStorage|gasStorage|SecureStore|setItem|console\./, "and is written nowhere");
  }
  await w.step("later", forgetSheets, 20);
  await w.step("later", () => w.nav.toHome());
  await w.open();
  assert.deepEqual(w.shows().folded, []);
  await w.close();
});

test("S-888 (77): \"ACGME totals cleared.\" goes as Progress goes, and is not there when it comes back", async (t) => {
  for (const { sheet } of BOTH) {
    const p = await sheetPhone(t, {
      file: "features/log/StartingTotalsSheet.tsx", entry: "StartingTotalsEntry", route: "/starting-totals", sheet,
      before: (data) => data.startingTotalsStore.update(() => ({ asOf: "2026-12-20", cutoff: new Date(2026, 11, 21).toISOString(), counts: { spinal: 31 } })),
    });
    await p.tap("ACGME totals");
    await p.tap("Clear these totals");
    await until(() => p.toast());
    assert.equal(p.toast()!.message, "ACGME totals cleared.");
    await p.step("later", () => p.nav.router.replace("/cases"), 20);
    assert.deepEqual([p.nav.now(), p.toast()], [["/cases"], undefined]);
    await p.step("later", () => p.nav.toHome(), 20);
    assert.deepEqual([p.has("Start from your ACGME totals"), p.toast()], [true, undefined]);
    await p.close();
  }
});

test("T-C3.6c: each route is one line, and its page is a native sheet or nothing", () => {
  for (const [route, file, sheet] of [["wrap-up", "log/WrapUp", "WrapUpSheet"], ["first-run", "welcome/FirstRunSheet", "TrainingSheet"]]) {
    assert.equal(fileText(`app/${route}.tsx`), `export { default } from "../features/${file}";\n`);
    assert.match(fileText(`features/${file}.tsx`), new RegExp(`return sheetIsPage\\(\\) \\? <${sheet} native /> : null;`));
  }
});
