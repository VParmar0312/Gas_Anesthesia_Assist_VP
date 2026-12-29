/**
 * S-478: a drug, setup or worksheet page opened from a case writes to that case, though another was touched later.
 * S-484: the weight corrected on a case's pediatric page comes back with that case. The real stores, pages and buttons,
 * run by tests/helpers/screen.ts. Synthetic cases only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ProcedureCase } from "../content/acgme/caseModel";
import { catalog } from "../content/catalog";
import { curatedChecklists } from "../content/caseChecklists";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { isPediatricSession } from "../content/pediatric";
import { localDate } from "../content/serviceDay";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, nodes, press, screen, textIn } from "./helpers/screen";

const NOW = "2026-12-22T15:00:00";
const FENTANYL = "drug-2";

function mk(id: string, procedure: string): GasCase {
  const draft: ProcedureCase = {
    kind: "procedure", caseId: `G-${id}`, date: localDate(), procedure, yearInProgram: 2, ageBand: "12 to <65 years", site: "Main OR",
    attending: "Attending A", asa: 2, emergency: false, anesthesia: ["General"], lifeThreatening: "None",
    difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [],
  };
  return newCase(id, draft, "manual", "started", new Date());
}

/** Case a (Lap chole), then case b (TKA) worked on in the room, so b is the current case. */
async function stores(t: TestContext) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date(NOW) });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [mk("a", "Lap chole"), { ...mk("b", "TKA"), roomAt: new Date().toISOString() }]);
  return data;
}
type Data = Awaited<ReturnType<typeof stores>>;
const one = (data: Data, id: string) => data.workspaceStore.snapshot().data.find((c) => c.id === id);

/** What a link asks of the router, and where it goes. */
const router = (params: object = {}) => {
  const pushed: any[] = [];
  return { pushed, "expo-router": { useRouter: () => ({ push: (to: unknown) => void pushed.push(to) }), useLocalSearchParams: () => params } };
};
const kit = {
  "features/AppLock": { Private: ({ children }: { children: unknown }) => children, useLock: () => ({ locked: false }) },
  "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => 0, isPending: () => false } },
};
/** The part of a page that writes to a case, opened by this link. */
const part = (data: Data, params: object, file = "features/case/AddToCase.tsx") => {
  const go = router(params);
  return { ...screen(file, data, { ...kit, "expo-router": go["expo-router"] }), pushed: go.pushed };
};
const drug = { id: FENTANYL, title: "Fentanyl", kind: "drug" };
const titles = (tree: ReturnType<typeof nodes>) => tree.map((n) => n.props.title).filter(Boolean);
/** Any spaces, a no-break one too. */
const plain = (s: string) => s.replace(/\s+/g, " ");
const has = (c: GasCase | undefined, source: string) => !!c?.checklist.some((i) => i.source === source);

test("S-478: Add to case on a drug page opened from case a writes to a, though b was touched later", async (t) => {
  const data = await stores(t);
  const page = part(data, { id: FENTANYL, caseId: "a" });
  const draw = () => page.draw("AddToCase", { entry: drug });
  assert.deepEqual(titles(draw()), ["Add to case · Lap chole"]);
  await press(draw(), "Add to case · Lap chole");
  await new Promise((r) => setImmediate(r));
  assert.ok(has(one(data, "a"), `library:${FENTANYL}`));
  assert.ok(!has(one(data, "b"), `library:${FENTANYL}`));
  assert.deepEqual(titles(draw()), ["On the case · open Lap chole"]);
});

test("S-478: the dose, the ABG values and the ticked part of a setup go to the page's case too", async (t) => {
  const data = await stores(t);
  const notes = part(data, { caseId: "a" }, "features/case/DoseToNotes.tsx");
  await press(notes.draw("DoseToNotes", { drug: { name: "Fentanyl", dose: "1 mcg/kg" } }), "Dose to case notes · Lap chole");
  await press(notes.draw("ReadingToNotes", { line: "ABG values (Gas worksheet): pH 7.31" }), "Values to case notes · Lap chole");
  await new Promise((r) => setImmediate(r));
  assert.match(one(data, "a")!.notes ?? "", /1 mcg\/kg[\s\S]*pH 7\.31/);
  assert.equal(one(data, "b")!.notes ?? "", "");
  const list = curatedChecklists[0];
  const keys = [`${list.phases[0].phase}|0`];
  const add = part(data, { caseId: "a" });
  press(add.draw("AddPartToCase", { list, keys, label: "Setup" }), "Add the 1 ticked to case · Lap chole");
  await new Promise((r) => setImmediate(r));
  assert.deepEqual([has(one(data, "a"), list.setupId), has(one(data, "b"), list.setupId)], [true, false]);
  assert.ok(add.draw("AddPartToCase", { list, keys, label: "Setup" }).map(textIn).includes("Added 1 to Lap chole."));
});

test("S-478: opened with no case, the page's buttons name the current case, as before", async (t) => {
  const data = await stores(t);
  assert.deepEqual(titles(part(data, { id: FENTANYL }).draw("AddToCase", { entry: drug })), ["Add to case · TKA"]);
  const notes = part(data, {}, "features/case/DoseToNotes.tsx").draw("DoseToNotes", { drug: { name: "Fentanyl", dose: "1 mcg/kg" } });
  assert.deepEqual(titles(notes), ["Dose to case notes · TKA"]);
});

test("S-478: a case deleted meanwhile is said, and no other case is offered or written to", async (t) => {
  const data = await stores(t);
  const page = part(data, { caseId: "a" });
  const before = page.draw("AddToCase", { entry: drug });
  await data.workspaceStore.update((all) => all.filter((c) => c.id !== "a"));
  const b = JSON.stringify(one(data, "b"));
  await press(before, "Add to case · Lap chole");
  await new Promise((r) => setImmediate(r));
  assert.equal(JSON.stringify(one(data, "b")), b);
  const after = page.draw("AddToCase", { entry: drug });
  assert.deepEqual([titles(after), after.map(textIn).filter(Boolean)], [[], ["The case this page was opened from is no longer on this phone."]]);
  const notes = part(data, { caseId: "a" }, "features/case/DoseToNotes.tsx");
  assert.deepEqual(titles(notes.draw("DoseToNotes", { drug: { name: "Fentanyl", dose: "1 mcg/kg" } })), []);
});

test("C2.3: what follows Add to case stands 12 pt further down exactly when that draws something", async (t) => {
  const data = await stores(t);
  const agree = (params: object, drawn: boolean, what: string, locked = false) => {
    const lock = { "features/AppLock": { useLock: () => ({ locked }), Private: ({ children }: { children: unknown }) => (locked ? null : children) } };
    const page = screen("features/case/AddToCase.tsx", data, { ...kit, "expo-router": router(params)["expo-router"], ...lock });
    assert.equal(page.draw("AddToCase", { entry: drug }).some((n) => n.type === "Button" || n.type === "Txt"), drawn, `${what}: Add to case`);
    assert.equal(page.draw("AfterAddToCase")[0].props.style.marginTop, drawn ? 12 : 0, `${what}: the space`);
  };
  agree({}, true, "a case open today");
  agree({}, false, "locked", true);
  agree({ caseId: "a" }, true, "opened from a case");
  await data.workspaceStore.update((all) => all.filter((c) => c.id !== "a"));
  agree({ caseId: "a" }, true, "opened from a case that is gone");
  await data.workspaceStore.update(() => []);
  agree({}, false, "no case");
});

test("S-478: a case logged meanwhile says so on each button that would write to it", async (t) => {
  const data = await stores(t);
  await data.workspaceStore.update((all) => all.map((c) => (c.id === "a" ? { ...c, loggedAt: new Date().toISOString() } : c)));
  assert.deepEqual(titles(part(data, { caseId: "a" }).draw("AddToCase", { entry: drug })), ["Add to case · Lap chole · Logged"]);
  const notes = part(data, { caseId: "a" }, "features/case/DoseToNotes.tsx");
  assert.deepEqual(titles(notes.draw("DoseToNotes", { drug: { name: "Fentanyl", dose: "1 mcg/kg" } })), ["Dose to case notes · Lap chole · Logged"]);
});

/** The case a link names, however it is written. */
const caseOf = (to: any) => (typeof to === "string" ? new URL(to, "gas://x").searchParams.get("caseId") : to.params?.caseId ?? null);
const shown = (id: string) => ({
  "features/case/usePageState": { ShownCase: { value: id }, InRoom: { value: false }, CaseSay: { value: () => {} } },
});

test("S-478: from a case page every tool chip and All tools take the case with them, and so do the pages after", async (t) => {
  const data = await stores(t);
  const chips = router();
  const tools = screen("features/CaseTools.tsx", data, { ...kit, ...shown("a"), "features/Discovery": DRAWN, "expo-router": chips["expo-router"] });
  const row = [{ id: FENTANYL, name: "Fentanyl", title: "Fentanyl" }, { id: "block-interscalene", name: "Block", title: "Block" }, { id: "labs", name: "Labs", title: "Labs" }];
  for (const n of tools.draw("CaseTools", { tools: { row, more: 3 }, caseId: "a" })) n.props.onPress?.();
  assert.equal(chips.pushed.length, 4);
  assert.deepEqual(chips.pushed.map(caseOf), ["a", "a", "a", "a"], JSON.stringify(chips.pushed));

  // A related page opened from a page of case a; from a page of no case, no case is added.
  const entry = catalog.find((e) => e.id === FENTANYL)!;
  for (const [params, id] of [[{ id: "x", caseId: "a" }, "a"], [{ id: "x" }, null]] as const) {
    const go = router(params);
    const list = screen("features/Discovery.tsx", data, { ...kit, "expo-router": go["expo-router"] });
    list.draw("EntryRow", { entry }).find((n) => n.type === "PressableScale")!.props.onPress();
    assert.deepEqual(go.pushed.map(caseOf), [id]);
  }
});

test("S-478: every page and part reached from a case opens the next page with the case", () => {
  const bare = /\buseRouter\(\)/;
  for (const file of [
    "features/CaseTools.tsx", "features/CaseChecklist.tsx", "features/CaseSections.tsx", "features/ChecklistVersions.tsx", "features/Labs.tsx",
    "features/case/AddToThisCase.tsx", "features/case/CaseReading.tsx", "features/case/CaseSetupList.tsx", "features/case/SaveAsMine.tsx",
    "app/(tabs)/or/tools.tsx", "app/(tabs)/or/block-checklist.tsx", "app/(tabs)/today/preflight.tsx", "app/my-checklists/index.tsx", "app/my-checklists/[id].tsx",
  ])
    assert.doesNotMatch(readFileSync(join(__dirname, "..", file), "utf8"), bare, file);
  // The pasted plan opens a setup page with the case it was added to.
  assert.deepEqual(readFileSync(join(__dirname, "..", "app/paste-plan.tsx"), "utf8").match(/router\.push\(.*\)/g), ["router.push(withCase(`/library/${id}`, target?.id))"]);
  assert.match(readFileSync(join(__dirname, "..", "features/case/CasePage.tsx"), "utf8"), /<ShownCase\.Provider value=\{c\.id\}>/);
});

/** The pediatric page of a link, as the resident sees it. */
function pediatric(data: Data) {
  let params: Record<string, string> = {};
  const jsx = (type: unknown, props: object, key?: string) => ({ type, props, key });
  let page: ReturnType<typeof screen>;
  const look = () => {
    const tree = page.draw();
    const of = (type: string) => tree.filter((n) => n.type === type);
    return {
      fields: of("Field").map((n) => n.props.value as string),
      doses: of("Txt").map(textIn).map(plain),
      cautions: of("Notice").filter((n) => n.props.caution).map(textIn).map(plain),
      status: of("Panel").filter((n) => n.props.title === "Preparation context").map((n) => n.props.subtitle as string),
      type: (label: string, value: string) => of("Field").find((n) => n.props.label === label)!.props.onChange(value),
      press: (title: string) => press(tree, title),
      tree,
    };
  };
  return {
    look,
    /** Opened anew, as from a case page. */
    open: (next: Record<string, string>) => {
      params = next;
      page = screen("app/(tabs)/today/pediatric-setup.tsx", data, {
        "expo-router": { useRouter: () => ({ push() {} }), useLocalSearchParams: () => params },
        "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: "Fragment" },
      });
      return look();
    },
  };
}
const A = { age: "48", weight: "17", caseId: "a" },
  B = { age: "48", weight: "17", caseId: "b" },
  WEIGHT = "Confirmed measured weight",
  SAVE = "Save preparation session";
const atropine = (seen: { doses: string[] }) => seen.doses.find((x) => /atropine.*0\.\d+ mg/i.test(x));

test("S-484: two cases of 48 months and 17 kg: a's corrected 14 kg comes back with a, its doses too, and b keeps 17", async (t) => {
  const data = await stores(t);
  const page = pediatric(data);
  const first = page.open(A);
  assert.deepEqual(first.fields, ["48", "17"]);
  assert.match(atropine(first) ?? "", /0\.34 mg/);
  first.type(WEIGHT, "14");
  await page.look().press(SAVE);

  assert.deepEqual(page.open(B).fields, ["48", "17"], "never on the other case");
  await page.look().press(SAVE);

  const again = page.open(A);
  assert.deepEqual(again.fields, ["48", "14"]);
  assert.match(atropine(again) ?? "", /0\.28 mg/);
  assert.match(again.cautions.join(" "), /^Saved for this case, .*: age 48 months, weight 14 kg\. The case itself says weight 17 kg\. Check them against the chart\.$/);
  assert.match(again.status[0], /^Saved /);
  assert.ok(isPediatricSession(data.pediatricStore.snapshot().data));
});

test("S-484: it is there the next day and after a new session on another page; a changed case wins over what was saved", async (t) => {
  const data = await stores(t);
  const page = pediatric(data);
  page.open(A).type(WEIGHT, "14");
  await page.look().press(SAVE);
  t.mock.timers.setTime(new Date("2026-12-23T09:00:00").getTime());
  assert.deepEqual(page.open(A).fields, ["48", "14"]);

  const other = page.open({});
  other.press("Start new pediatric session");
  await page.look().press("Confirm new pediatric session");
  assert.deepEqual(page.open(A).fields, ["48", "14"]);

  // The case itself is corrected to 15 kg after the save: that is the newer number, and the old one is said, not used.
  const changed = page.open({ ...A, weight: "15" });
  assert.deepEqual(changed.fields, ["48", "15"]);
  assert.match(changed.cautions.join(" "), /^From the case: age 48 months, weight 15 kg\..* Saved here before the case changed, .*weight 14 kg\./);
  assert.deepEqual(changed.status, ["Not saved since the case changed"]);
});

test("S-484: a case that gives no numbers keeps its own, and never shows another child's", async (t) => {
  const data = await stores(t);
  const page = pediatric(data);
  page.open(A);
  await page.look().press(SAVE);
  const none = page.open({ caseId: "b" });
  assert.deepEqual([none.fields, none.cautions], [["", ""], []]);
  none.type("Age", "24");
  page.look().type(WEIGHT, "12");
  await page.look().press(SAVE);
  assert.deepEqual(page.open({ caseId: "b" }).fields, ["24", "12"]);
  // Opened by a road that gives the case's numbers: what was saved by hand stays, and the case's own are said beside it.
  const both = page.open(B);
  assert.deepEqual(both.fields, ["24", "12"]);
  assert.match(both.cautions.join(" "), /The case itself says age 48 months, weight 17 kg\./);
  assert.deepEqual(page.open(A).fields, ["48", "17"]);
});

test("S-484: saved again from a road that gives no numbers, a case corrected later still wins over what was saved", async (t) => {
  const data = await stores(t);
  const page = pediatric(data);
  page.open(A).type(WEIGHT, "14");
  await page.look().press(SAVE);
  assert.deepEqual(page.open({ caseId: "a" }).fields, ["48", "14"]);
  await page.look().press(SAVE);
  // The case still says 17 kg: the correction stays.
  assert.deepEqual(page.open(A).fields, ["48", "14"]);
  const changed = page.open({ ...A, weight: "15" });
  assert.deepEqual(changed.fields, ["48", "15"]);
  assert.match(atropine(changed) ?? "", /0\.3(0)? mg/);
  assert.match(changed.cautions.join(" "), /^From the case: age 48 months, weight 15 kg\..* Saved here before the case changed, .*weight 14 kg\./);
});

test("S-634: opened with only the case, the pediatric page shows what the case's own chip gives, and a later correction", async (t) => {
  const data = await stores(t);
  const says = (planText: string) => data.workspaceStore.update((all) => all.map((c) => (c.id === "a" ? { ...c, planText } : c)));
  await says("4 yo 17 kg tonsillectomy");
  const page = pediatric(data);
  const seen = page.open({ caseId: "a" });
  assert.deepEqual(seen.fields, ["48", "17"]);
  assert.match(seen.cautions.join(" "), /^From the case: age 48 months, weight 17 kg\./);
  seen.type(WEIGHT, "14");
  await page.look().press(SAVE);
  assert.deepEqual(page.open({ caseId: "a" }).fields, ["48", "14"]);
  await says("4 yo 15 kg tonsillectomy");
  const changed = page.open({ caseId: "a" });
  assert.deepEqual(changed.fields, ["48", "15"]);
  assert.match(changed.cautions.join(" "), /Saved here before the case changed, .*weight 14 kg\./);
  await says("45F 82 kg TKA");
  assert.deepEqual(page.open({ caseId: "a" }).fields, ["48", "14"], "an adult's weight is never a child's: what was saved for the case stays");
});

test("S-478: the pediatric page names its case, and says when the case is gone", async (t) => {
  const data = await stores(t);
  const page = pediatric(data);
  const line = (seen: { doses: string[] }) => seen.doses.filter((x) => /^Opened from |no longer on this phone/.test(x));
  assert.deepEqual(line(page.open(A)), ["Opened from Lap chole."]);
  assert.deepEqual(line(page.open(B)), ["Opened from TKA."]);
  assert.deepEqual(line(page.open({})), []);
  page.open(A);
  await data.workspaceStore.update((all) => all.filter((c) => c.id !== "a"));
  assert.deepEqual(line(page.look()), ["The case this page was opened from is no longer on this phone."]);
});

test("S-484: numbers saved for a case that is gone from the phone are dropped at the next save", async (t) => {
  const data = await stores(t);
  const page = pediatric(data);
  page.open(A);
  await page.look().press(SAVE);
  await data.workspaceStore.update((all) => all.filter((c) => c.id !== "a"));
  page.open(B);
  await page.look().press(SAVE);
  assert.deepEqual(Object.keys(data.pediatricStore.snapshot().data.cases ?? {}), ["b"]);
});

test("S-484: the question after Start new pediatric session is brought into view whole, and spoken", async (t) => {
  const page = pediatric(await stores(t));
  page.open(A).press("Start new pediatric session");
  const shownWhole = page.look().tree.find((n) => n.type === "Revealed")!;
  assert.match(shownWhole.props.say, /^Start a new session with the age and weight above\? Checkmarks are cleared\.$/);
  assert.deepEqual(titles(nodes(shownWhole.props.children)), ["Confirm new pediatric session", "Keep pediatric session"]);
});
