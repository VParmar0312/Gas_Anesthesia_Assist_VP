// S-514 (B-14b): with Gas locked, a checklist still opens and ticks; whose version it is, its use on cases and every way to
// change, copy or delete it wait for the unlock, and so do the resident's notes and dates in Preferences. Synthetic data.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { lockedTitle, newVersion } from "../content/checklistVersions";
import { type MyChecklist } from "../content/myChecklists";
import type { ProcedureCase } from "../content/acgme/caseModel";
import { newCase } from "../content/caseWorkspace";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const NOW = new Date("2026-12-23T18:00:00Z");
const list = (id: string, title: string): MyChecklist => ({
  id, title, phases: [{ phase: "Room", items: [{ text: "Suction", done: false }] }], updatedAt: NOW.toISOString(),
});
const ROOT = list("my-1", "Liver setup");
const version = (id: string, tag: object, lists = [ROOT]) => newVersion(lists, ROOT, tag, ["Dr Quill"], id, NOW).list!;
const QUILL = version("my-2", { attending: "Dr Quill" }), EAST = version("my-3", { site: "East Tower" });
const PRIVATE = /Quill|East Tower/;
const CASE: ProcedureCase = {
  kind: "procedure", caseId: "", date: "2026-12-20", yearInProgram: 2, ageBand: "12 to <65 years", site: "Main OR", attending: "Dr Test",
  asa: 2, emergency: false, anesthesia: ["General"], lifeThreatening: "None", difficultAirway: "None",
  airwayTechniques: [], vascularAccess: [], monitoring: [],
};

type Data = ReturnType<typeof appStores>["data"];
async function open(t: TestContext, lists: MyChecklist[]) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.myChecklistStore.update(() => lists);
  await data.workspaceStore.update(() =>
    lists.map((l, i) => {
      const draft = { ...CASE, caseId: `G-7K3Q${i + 1}` };
      const c = newCase(`case-${i}`, draft, "board", "added", NOW);
      return { ...c, checklist: [{ phase: "Room", from: "setup", text: "Suction", done: false, source: `my:${l.id}` }] };
    }),
  );
  return data;
}
const draw = (data: Data, file: string, lock: { locked: boolean }, params: object = {}) =>
  screen(file, data, {
    "features/AppLock": {
      useLock: () => lock,
      Private: ({ children, fallback = { type: "UnlockCard", props: {} } }: any) => (lock.locked ? fallback : children),
      AppLockSettings: "AppLockSettings",
    },
    "expo-router": { useLocalSearchParams: () => params, useRouter: () => ({ push: () => {} }) },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "services/useServiceDay": { useLocalDay: () => "2026-12-23" },
  });
type Tree = ReturnType<ReturnType<typeof draw>["draw"]>;
const titles = (tree: Tree) => tree.map((n) => n.props.title).filter(Boolean) as string[];
/** Everything seen or spoken. */
const all = (tree: Tree) =>
  tree.flatMap((n) => [textIn(n), ...["title", "subtitle", "label", "value", "text"].map((k) => n.props[k])]).filter((x) => typeof x === "string").join(" | ");

test("S-514: a version is named without its attending or site, and two versions stay apart", () => {
  const lists = [QUILL, ROOT, EAST];
  assert.deepEqual(lists.map((l) => lockedTitle(lists, l)), ["Liver setup (version 2)", "Liver setup", "Liver setup (version 1)"], "counted from the oldest, which is last");
  assert.equal(lockedTitle([ROOT, QUILL], QUILL), "Liver setup (version)");
  assert.equal(lockedTitle([QUILL], QUILL), "Checklist (version)", "its list was deleted");
  assert.equal(lockedTitle([ROOT, EAST, { ...EAST, id: "my-4" }], QUILL), "Liver setup (version)", "deleted itself");
  assert.equal(lockedTitle([{ ...ROOT, attending: "Dr Quill", title: "Liver · Dr Quill" }], { ...ROOT, attending: "Dr Quill", title: "Liver · Dr Quill" }), "Checklist (version)");
  const names = (l: MyChecklist[]) => l.map((x) => lockedTitle(l, x));
  assert.deepEqual(names([QUILL, EAST]), ["Checklist (version 2)", "Checklist (version 1)"], "both left behind");
  const twin = { ...ROOT, id: "my-8" };
  assert.deepEqual(names([QUILL, { ...EAST, versionOf: twin.id }, ROOT, twin]).slice(0, 2), ["Liver setup (version 2)", "Liver setup (version 1)"], "two main lists of one name");
  // A version left behind, its tags cleared, still carries the name in its title; so would a version of it.
  const bare: MyChecklist = { ...QUILL, attending: undefined, site: undefined };
  const ofBare = newVersion([bare], bare, { site: "East Tower" }, [], "my-9", NOW).list!;
  assert.match(bare.title + ofBare.title, PRIVATE);
  assert.deepEqual(names([ofBare, bare]), ["Checklist (version 2)", "Checklist (version 1)"]);
});

test("S-514: My checklists while locked names no attending or site and offers no way to add; unlocked it does", async (t) => {
  const data = await open(t, [QUILL, ROOT, EAST]);
  const lock = { locked: false };
  const page = draw(data, "app/my-checklists/index.tsx", lock);
  const before = page.draw();
  assert.match(all(before), PRIVATE);
  for (const x of ["New checklist", "Import"]) assert.ok(titles(before).includes(x), x);
  lock.locked = true;
  const after = page.draw();
  assert.doesNotMatch(all(after), PRIVATE);
  assert.doesNotMatch(all(after), /used on a case/i);
  assert.deepEqual(titles(after).filter((x) => /new|import|create/i.test(x)), []);
  assert.equal(titles(after).filter((x) => /^Liver setup/.test(x)).length, 3, "each list still opens");
  assert.equal(after.filter((n) => n.type === "UnlockCard").length, 1);
});

/** Types into the field with this label. */
const type = (tree: Tree, label: string, text: string) => {
  const field = tree.find((n) => n.type === "Field" && n.props.label === label);
  assert.ok(field, `no field ${label}`);
  field.props.onChange(text);
};
const typed = (tree: Tree) => Object.fromEntries(tree.filter((n) => n.type === "Field" && n.props.value).map((n) => [n.props.label, n.props.value]));

test("S-514: a new checklist and an import half typed are there after the unlock", async (t) => {
  const data = await open(t, []);
  const lock = { locked: false };
  const page = draw(data, "app/my-checklists/index.tsx", lock);
  press(page.draw(), "New checklist");
  const text = { Name: "Neuro", "Items, one per line (optional)": "Pins", Title: "Spine", "Checklist text": "Prone view" };
  for (const [label, x] of Object.entries(text)) type(page.draw(), label, x);
  lock.locked = true;
  assert.deepEqual(typed(page.draw()), {});
  assert.doesNotMatch(all(page.draw()), /Neuro|Spine|Tap “New checklist”/, "nor a button that is not there");
  lock.locked = false;
  assert.deepEqual(typed(page.draw()), text);
});

test("S-514: a list opened before the lock keeps its ticks and loses its editors, which come back after unlock", async (t) => {
  for (const l of [ROOT, QUILL]) {
    const data = await open(t, [QUILL, ROOT]);
    const lock = { locked: false };
    const page = draw(data, "app/my-checklists/[id].tsx", lock, { id: l.id });
    press(page.draw(), "Edit list");
    const change = ["Save name", "Rename phase", "Delete phase", "Add phase", "Duplicate this checklist", "Delete this checklist"];
    for (const x of change) assert.ok(titles(page.draw()).includes(x), x);
    press(page.draw(), "Edit");
    type(page.draw(), "Item text", "Suction, two");
    press(page.draw(), "Rename phase"); // closes the item editor
    type(page.draw(), "Phase name", "Theatre");
    type(page.draw(), "Checklist name", "Liver, big");
    const kept = typed(page.draw());
    assert.equal(kept["Phase name"], "Theatre");
    assert.equal(kept["Checklist name"], "Liver, big");
    assert.match(page.draw().map((n) => n.props.subtitle).join(), /Last used on a case 2026-12-20/);
    lock.locked = true;
    const locked = page.draw();
    assert.doesNotMatch(all(locked), PRIVATE);
    assert.doesNotMatch(all(locked), /used on a case|2026-12-20|Theatre|Liver, big/i);
    assert.deepEqual(titles(locked).filter((x) => /edit|save|rename|delete|remove|add|move|duplicate|version/i.test(x) && !/^Liver setup/.test(x)), []);
    assert.ok(!locked.some((n) => ["Field", "GasUpdates"].includes(n.type as string)));
    assert.ok(locked.some((n) => n.type === "ListVersions"), "mounted, so what is typed in it stays; it hides itself (below)");
    locked.find((n) => n.type === "Check")!.props.onPress();
    await new Promise(setImmediate);
    assert.equal(data.myChecklistStore.snapshot().data.find((x) => x.id === l.id)!.phases[0].items[0].done, true, "it ticks");
    lock.locked = false;
    // The phase's own row is its open name editor, as it was left.
    for (const x of ["Save phase name", ...change.filter((x) => !/(Rename|Delete) phase/.test(x))])
      assert.ok(titles(page.draw()).includes(x), `${x} is back`);
    assert.deepEqual(typed(page.draw()), kept, "as typed");
  }
});

test("S-514: an item half edited is there after the unlock", async (t) => {
  const lock = { locked: false };
  const page = draw(await open(t, [ROOT]), "app/my-checklists/[id].tsx", lock, { id: ROOT.id });
  press(page.draw(), "Edit list");
  press(page.draw(), "Edit");
  type(page.draw(), "Item text", "Suction, two");
  lock.locked = true;
  assert.doesNotMatch(all(page.draw()), /Suction, two/);
  lock.locked = false;
  assert.equal(typed(page.draw())["Item text"], "Suction, two");
});

test("S-514: Versions and the residency form hide themselves while locked and keep what is typed", async (t) => {
  const data = await open(t, [QUILL, ROOT]);
  const lock = { locked: false };
  const versions = draw(data, "features/ChecklistVersions.tsx", lock);
  const tags = () => versions.draw("ListVersions", { list: QUILL });
  press(tags(), "Versions (1)");
  type(tags(), "For site", "East Tower");
  assert.match(all(tags()), PRIVATE);
  const dates = draw(data, "features/TrainingSetup.tsx", lock);
  const form = () => dates.draw("ResidencyForm");
  type(form(), "Residency start (YYYY-MM-DD)", "2026-07-01");
  lock.locked = true;
  assert.deepEqual(tags().map((n) => n.type), ["UnlockCard"]);
  assert.deepEqual(form(), []);
  lock.locked = false;
  assert.deepEqual(typed(tags()), { "For attending": "Dr Quill", "For site": "East Tower" });
  assert.deepEqual(typed(form()), { "Residency start (YYYY-MM-DD)": "2026-07-01" });
});

test("S-514: a version deleted just before the lock is not named after its attending", async (t) => {
  const data = await open(t, [QUILL, ROOT]);
  const lock = { locked: false };
  const page = draw(data, "app/my-checklists/[id].tsx", lock, { id: QUILL.id });
  await press(page.draw(), "Delete this checklist");
  assert.match(all(page.draw()), PRIVATE);
  lock.locked = true;
  assert.match(all(page.draw()), /Deleted “Liver setup \(version\)”/);
  assert.doesNotMatch(all(page.draw()), PRIVATE);
});

test("S-514: an empty list offers no field while locked", async (t) => {
  for (const phases of [[], [{ phase: "Room", items: [] }]]) {
    const data = await open(t, [{ ...ROOT, phases }]);
    const lock = { locked: false };
    const page = draw(data, "app/my-checklists/[id].tsx", lock, { id: ROOT.id });
    assert.ok(titles(page.draw()).includes("Add item"));
    lock.locked = true;
    assert.ok(!titles(page.draw()).includes("Add item"));
  }
});

test("S-514: Preferences shows no local note or residency date while locked, and saves none over them", async (t) => {
  const data = await open(t, []);
  await data.preferencesStore.update((p) => ({ ...p, institution: "East Tower", emergencyContact: "x4000", concentrations: "Quill mix" }));
  const lock = { locked: false };
  const page = draw(data, "app/(tabs)/today/about.tsx", lock);
  const own = ["Save local notes", "Load saved local notes into editor"];
  for (const x of own) assert.ok(titles(page.draw()).includes(x), x);
  press(page.draw(), "Set residency dates");
  lock.locked = true;
  const locked = page.draw();
  assert.doesNotMatch(all(locked), /East Tower|x4000|Quill mix/);
  assert.deepEqual(titles(locked).filter((x) => own.includes(x) || /residency dates/.test(x)), []);
  assert.ok(locked.some((n) => n.type === "ResidencyForm"), "mounted, so typed dates stay; it hides itself (above)");
});
