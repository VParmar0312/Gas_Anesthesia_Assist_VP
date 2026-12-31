/**
 * S-595, S-597, S-598: what is left when the phone refuses a save, or iOS closes Gas half way through one. The real
 * stores and pages over a model of iOS storage (helpers/iosStorage.ts). Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import type { OpenCapture } from "../content/captureHold";
import { addMyChecklist, enrichFromPlan, newCase, startFromText, toggleCaseItem, withBuild, type GasCase } from "../content/caseWorkspace";
import { setAlsoUpdate } from "../content/caseListEdits";
import { newChecklist } from "../content/myChecklists";
import { startingTotals } from "../content/acgme/startingTotals";
import { CAPTURE_NOTE_KEY, CaptureNotes, noteUsed } from "../services/captureNote";
import * as undoDelete from "../features/case/undoDelete";
import { NOT_SAVED, Store } from "../services/store";
import { row } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen, textIn, textSize } from "./helpers/screen";

const TODAY = "2026-12-22", now = new Date(2026, 11, 22, 12);
const real = createRequire(__filename);
type Data = Parameters<typeof screen>[1];
type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
const has = (tree: Tree, title: string) => tree.some((n) => n.props.title === title);
const settle = async () => {
  for (let i = 0; i < 40; i++) await new Promise(setImmediate);
};
async function phone(t: TestContext, disk = new Disk()) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now });
  const { data, raw } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return { data, raw };
}
const refuseAll = (raw: IosStorage, on: boolean) => void (raw.refuse = () => on);
/** The page's own storage notice, as it is drawn now. */
const storage = (data: Data) => screen("features/StoreHealth.tsx", data).draw("StoreHealth").map(textIn).join(" ");
const LOCK = { useLock: () => ({ locked: false }), Private: ({ children }: { children: unknown }) => children };

const list = newChecklist("Heart room", "Before:\nSuction\nMachine check\nAfter:\nWarm the room", "my-1", now).list;
async function checklistPage(t: TestContext) {
  const a = await phone(t);
  await a.data.myChecklistStore.update(() => [list]);
  const s = screen("app/my-checklists/[id].tsx", a.data, {
    "features/AppLock": LOCK,
    "expo-router": { useLocalSearchParams: () => ({ id: "my-1" }), useRouter: () => ({ push() {}, replace() {} }) },
  });
  const lists = () => a.data.myChecklistStore.snapshot().data;
  const items = () => lists()[0].phases.flatMap((p) => p.items.map((i) => `${i.text}${i.done ? " x" : ""}`));
  return { ...a, draw: () => s.draw(), lists, items };
}

test("S-595: Undo delete of an own checklist, refused: the Undo stays, the page says so, and a second tap brings the list back", async (t) => {
  const p = await checklistPage(t);
  await press(p.draw(), "Delete this checklist");
  assert.deepEqual(p.lists(), []);
  refuseAll(p.raw, true);
  press(p.draw(), "Undo delete");
  await settle();
  const tree = p.draw();
  assert.ok(has(tree, "Undo delete"), "the Undo button stays");
  assert.ok(tree.some((n) => n.type === "StoreHealth"));
  assert.match(storage(p.data), /My checklists was not saved on this phone/);
  assert.deepEqual(p.lists(), []);
  refuseAll(p.raw, false);
  press(tree, "Undo delete");
  await settle();
  assert.deepEqual(p.lists(), [list]);
  assert.equal(storage(p.data), "");
  // And on the next launch.
  const next = await phone(t, p.raw.disk);
  assert.deepEqual(next.data.myChecklistStore.snapshot().data, [list]);
});

test("S-595: Undo of an edit on an own checklist, refused: it stays and works the second time; so does the Undo of the edit before a refused one", async (t) => {
  const p = await checklistPage(t);
  const before = p.items();
  p.draw().find((n) => n.type === "Check" && n.props.label === "Suction")!.props.onPress();
  await settle();
  press(p.draw(), "Untick everything");
  await settle();
  assert.deepEqual(p.items(), before);
  refuseAll(p.raw, true);
  press(p.draw(), "Undo");
  await settle();
  assert.ok(has(p.draw(), "Undo"));
  // A tick the phone refuses is said by the page's notice, and leaves the Undo.
  p.draw().find((n) => n.type === "Check" && n.props.label === "Warm the room")!.props.onPress();
  await settle();
  assert.ok(p.draw().some((n) => n.type === "StoreHealth"));
  assert.match(storage(p.data), /was not saved/);
  refuseAll(p.raw, false);
  press(p.draw(), "Undo");
  await settle();
  assert.deepEqual(p.items(), ["Suction x", ...before.slice(1)]);
  assert.ok(!has(p.draw(), "Undo"));
});

/** The case page's checklist, with the page's message kept as the page keeps it. */
async function caseSections(t: TestContext, effects?: () => void) {
  const a = await phone(t);
  const c = addMyChecklist(newCase("p1", row("G-7K3Q1", TODAY), "name", "synthetic", now), list, now).case;
  await a.data.workspaceStore.update(() => [c]);
  const said: { text: string; back?: { title: string; onPress: () => void } }[] = [];
  const pageState = screen("features/case/usePageState.ts", a.data, { "expo-router": {}, "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 }, "features/case/undoDelete": undoDelete }).module;
  const { CaseSay } = pageState;
  const s = screen("features/CaseSections.tsx", a.data, {
    "features/case/usePageState": pageState,
    "features/case/undoDelete": undoDelete,
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({ push() {} }), useIsFocused: () => true },
    "features/caseMotion": real("../features/caseMotion"),
    "features/CaseTools": { useToolOpener: () => ({ open() {}, sheet: null }) },
    ...(effects ? { "components/ui/useReducedMotion": { useReducedMotion: () => true } } : {}),
  }, effects);
  CaseSay.Provider({ value: (text: string, back?: never) => void said.push({ text, back }), children: null });
  const { caseView } = real("../features/case/caseView") as typeof import("../features/case/caseView");
  const page = () => a.data.workspaceStore.snapshot().data[0];
  const save = (f: (x: GasCase) => GasCase) => a.data.workspaceStore.update((v) => v.map((x) => (x.id === c.id ? f(x) : x)));
  const draw = () => {
    const x = page();
    return s.draw("CaseSections", { c: x, save, place: "page", view: caseView(x, { depth: "full", stage: "prep", profile: { acgme: true } as never, sent: false }) });
  };
  return { ...a, draw, said, lines: () => page().checklist.map((i) => `${i.text}${i.done ? " x" : ""}`) };
}

test("S-595, S-596: a case's own checklist: a refused tick, edit, delete and Undo are each said, and nothing typed or deleted is lost", async (t) => {
  const p = await caseSections(t);
  const all = p.lines();
  const edit = () => p.draw().find((n) => n.type === "Button" && /^Edit list/.test(n.props.label ?? ""))?.props.onPress();
  edit();
  const tap = async (label: string) => {
    p.draw().find((n) => n.props.label === label || (!n.props.label && n.props.title === label))!.props.onPress();
    await settle();
  };
  refuseAll(p.raw, true);
  p.draw().find((n) => n.type === "TodoItem" && n.props.text === "Suction")!.props.onToggle();
  await settle();
  assert.deepEqual(p.said.splice(0).map((s) => s.text), [NOT_SAVED]);
  await tap("Delete “Suction”");
  assert.ok(!has(p.draw(), "Undo delete"), "it was not deleted, so there is nothing to undo");
  await tap("Edit “Machine check”");
  p.draw().find((n) => n.type === "Field" && n.props.label === "Item text")!.props.onChange("Machine check done twice");
  p.draw();
  await tap("Save");
  assert.equal(p.draw().find((n) => n.type === "Field" && n.props.label === "Item text")?.props.value, "Machine check done twice", "the editor keeps what was typed");
  assert.deepEqual(p.lines(), all);
  assert.deepEqual(p.said.splice(0).map((s) => s.text), [NOT_SAVED, NOT_SAVED]);
  await tap("Cancel");
  refuseAll(p.raw, false);
  await tap("Delete “Suction”");
  assert.deepEqual(p.lines(), all.slice(1));
  refuseAll(p.raw, true);
  await tap("Undo delete");
  assert.ok(has(p.draw(), "Undo delete"), "the Undo stays");
  assert.deepEqual(p.said.splice(0).map((s) => s.text), [NOT_SAVED]);
  refuseAll(p.raw, false);
  await tap("Undo delete");
  assert.deepEqual(p.lines(), all);
  assert.ok(!has(p.draw(), "Undo delete"));
});

test("S-596: a case's own checklist: words typed while the line before is being saved stay", async (t) => {
  const p = await caseSections(t);
  p.draw().find((n) => n.type === "Button" && /^Edit list/.test(n.props.label ?? ""))!.props.onPress();
  const field = () => p.draw().find((n) => n.type === "Field")!;
  field().props.onChange("Blood in room");
  p.draw().find((n) => n.props.title === "Add line")!.props.onPress();
  field().props.onChange("Second pump");
  await settle();
  assert.ok(p.lines().includes("Blood in room"));
  assert.equal(field().props.value, "Second pump");
  // Nothing more typed: the field is empty for the next line.
  p.draw().find((n) => n.props.title === "Add line")!.props.onPress();
  await settle();
  assert.ok(p.lines().includes("Second pump"));
  assert.equal(field().props.value, "");
  // The editor of a line closes with the tap, so nothing can be typed into it that the save would not have.
  p.draw().find((n) => n.props.label === "Edit “Suction”")!.props.onPress();
  p.draw().find((n) => n.type === "Field" && n.props.label === "Item text")!.props.onChange("Suction on");
  p.draw().find((n) => n.type === "Button" && n.props.title === "Save")!.props.onPress();
  assert.ok(!p.draw().some((n) => n.type === "Field" && n.props.label === "Item text"));
  await settle();
  assert.ok(p.lines().includes("Suction on"));
});

test("S-642: an edit made while the last is still being saved keeps what that one, or a plan, brought to the case", async (t) => {
  const p = await caseSections(t);
  p.draw().find((n) => n.type === "Button" && /^Edit list/.test(n.props.label ?? ""))!.props.onPress();
  const add = (text: string) => {
    p.draw().find((n) => n.type === "Field")!.props.onChange(text);
    p.draw().find((n) => n.props.title === "Add line")!.props.onPress();
  };
  const all = p.lines();
  // The page as it was drawn before the first line is saved.
  add("Blood in room");
  add("Second pump");
  void p.data.workspaceStore.update((v) => v.map((x) => ({ ...x, checklist: [{ ...x.checklist[0], text: "From the plan" }, ...x.checklist] })));
  p.draw().find((n) => n.props.label === "Delete “Suction”")!.props.onPress();
  await settle();
  const now = p.lines();
  assert.ok(now.includes("From the plan") && !now.includes("Suction"), now.join(" | "));
  assert.equal(now.indexOf("Second pump"), now.indexOf("Blood in room") + 1, "in the order they were typed");
  assert.equal(now.length, all.length + 2);
});

/** The case's checklist under "Also update Heart room", its section being edited. */
async function alsoUpdating(t: TestContext, effects?: () => void) {
  const p = await caseSections(t, effects);
  await p.data.myChecklistStore.update(() => [list]);
  await p.data.workspaceStore.update((v) => v.map((x) => setAlsoUpdate(x, "my-1", true, now)));
  p.draw().find((n) => n.type === "Button" && /^Edit list/.test(n.props.label ?? ""))!.props.onPress();
  const tap = (label: string) => p.draw().find((n) => n.props.label === label || (!n.props.label && n.props.title === label))!.props.onPress();
  return {
    ...p,
    tap,
    onList: () => p.data.myChecklistStore.snapshot().data[0].phases.flatMap((x) => x.items.map((i) => i.text)),
    add: (text: string) => {
      p.draw().find((n) => n.type === "Field" && /^Add to/.test(n.props.label))!.props.onChange(text);
      tap("Add line: " + p.draw().find((n) => n.type === "Field" && /^Add to/.test(n.props.label))!.props.label.slice(7));
    },
    edit: (line: string, text: string) => {
      tap(`Edit “${line}”`);
      p.draw().find((n) => n.type === "Field" && n.props.label === "Item text")!.props.onChange(text);
    },
    words: () => p.draw().map(textIn).join(" | "),
  };
}

test("S-642: with Also update, two lines added while the first is being saved are both on the list, in their order", async (t) => {
  const p = await alsoUpdating(t);
  p.add("Blood in room");
  p.add("Second pump");
  await settle();
  assert.deepEqual(p.onList(), p.lines());
  assert.deepEqual(p.onList().slice(-2), ["Blood in room", "Second pump"]);
});

test("S-642: the same line edited or deleted again before the first edit is saved: never said to be done, and the words are shown", async (t) => {
  const p = await alsoUpdating(t);
  p.edit("Suction", "Suction on");
  p.tap("Save");
  p.edit("Suction", "Suction on and tested");
  p.tap("Save");
  await settle();
  assert.deepEqual([p.lines()[0], p.onList()[0]], ["Suction on", "Suction on"]);
  assert.match(p.words(), /Not changed: this line had changed by then\..* You typed “Suction on and tested”\./);
  assert.doesNotMatch(p.words(), /Also updated/);
  p.edit("Suction on", "Suction checked");
  p.tap("Save");
  p.tap("Delete “Suction on”");
  await settle();
  assert.deepEqual([p.lines()[0], p.onList()[0]], ["Suction checked", "Suction checked"]);
  assert.ok(!has(p.draw(), "Undo delete"), "it was not deleted");
});

test("S-596: words of a refused edit or new line are shown when their field is gone", async (t) => {
  const p = await alsoUpdating(t);
  refuseAll(p.raw, true);
  p.edit("Suction", "Suction on");
  p.tap("Save");
  p.tap("Edit “Machine check”");
  await settle();
  assert.match(p.words(), /Not saved: “Suction on”\./);
  p.tap("Cancel");
  p.add("Blood in room");
  p.draw().find((n) => n.type === "Button" && n.props.title === "Done editing")!.props.onPress();
  await settle();
  assert.match(p.words(), /Not saved: “Blood in room”\./);
});

test("S-317: Undo delete keeps what the list was given since, and an open editor stays with its line", async (t) => {
  const p = await alsoUpdating(t);
  const all = p.lines();
  p.tap("Delete “Suction”");
  await settle();
  p.add("Blood in room");
  await settle();
  p.edit("Machine check", "Machine check twice");
  p.tap("Undo delete");
  await settle();
  p.draw();
  p.tap("Save");
  await settle();
  const want = [all[0], "Machine check twice", ...all.slice(2), "Blood in room"];
  assert.deepEqual([p.lines(), p.onList()], [want, want]);
});

test("S-596: at the accessibility text sizes the case page says it in few words", async (t) => {
  const p = await caseSections(t);
  textSize.scale = 3.571;
  t.after(() => (textSize.scale = 1));
  refuseAll(p.raw, true);
  p.draw().find((n) => n.type === "TodoItem" && n.props.text === "Suction")!.props.onToggle();
  await settle();
  assert.deepEqual(p.said.map((s) => s.text), ["Not saved. Try again."]);
});

test("S-595: Redo on the case page, refused: the message says so and still offers Redo", async (t) => {
  const a = await phone(t);
  const c = addMyChecklist(newCase("p1", row("G-7K3Q1", TODAY), "name", "synthetic", now), list, now).case;
  await a.data.workspaceStore.update(() => [c]);
  const said: { text: string; back?: { title: string; onPress: () => void } }[] = [];
  const pageState = screen("features/case/usePageState.ts", a.data, { "expo-router": {}, "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 }, "features/case/undoDelete": undoDelete }).module;
  const s = screen("features/case/CaseHistory.tsx", a.data, {
    "features/case/usePageState": pageState,
    "features/case/undoDelete": { ...undoDelete, createUndoDelete: () => ({ onFailed() {} }) },
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
  });
  pageState.CaseSay.Provider({ value: (text: string, back?: never) => void said.push({ text, back }), children: null });
  const page = () => a.data.workspaceStore.snapshot().data[0];
  const save = (f: (x: GasCase) => GasCase) => a.data.workspaceStore.update((v) => v.map(f));
  const draw = () => s.draw("CaseHistory", { c: page(), save });
  const undo = draw().find((n) => n.type === "Button" && /^Undo: /.test(n.props.title))!;
  assert.ok(undo, "a step that can be undone");
  refuseAll(a.raw, true);
  undo.props.onPress();
  await settle();
  assert.deepEqual(said.splice(0), [{ text: NOT_SAVED, back: undefined }]);
  refuseAll(a.raw, false);
  undo.props.onPress();
  await settle();
  const [undone] = said.splice(0);
  assert.equal(undone.back?.title, "Redo");
  const without = page().checklist;
  refuseAll(a.raw, true);
  undone.back!.onPress();
  await settle();
  const [refused] = said.splice(0);
  assert.equal(refused.text, NOT_SAVED);
  assert.equal(refused.back?.title, "Redo");
  assert.deepEqual(page().checklist, without);
  refuseAll(a.raw, false);
  refused.back!.onPress();
  await settle();
  assert.equal(without.length, 0);
  assert.equal(page().checklist.length, 3);
});

test("S-596: the first-run sheet, over Today's notice, says itself that Done was refused, and stays with what was typed", async (t) => {
  const a = await phone(t);
  await a.data.acgmeCaseStore.update(() => [row("G-7K3Q1", TODAY, { sample: true } as never)]);
  const s = screen("features/welcome/FirstRunSheet.tsx", a.data, {
    "features/TrainingSetup": DRAWN,
    "features/case/undoDelete": undoDelete,
    "content/shell": { nativeSheetOn: () => false },
    "features/AppLock": LOCK,
    "expo-router": { useRouter: () => ({ push() {} }), useIsFocused: () => true },
    "services/useServiceDay": { useLocalDay: () => TODAY },
    "components/ui/useReducedMotion": { useReducedMotion: () => true },
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
  });
  const draw = () => s.draw("FirstRunSheet");
  press(draw(), "Set up");
  draw().find((n) => n.type === "Field" && /Main site/.test(n.props.label))!.props.onChange("Main OR");
  refuseAll(a.raw, true);
  press(draw(), "Done");
  await settle();
  const tree = draw();
  assert.deepEqual(tree.filter((n) => n.type === "Notice" && n.props.error).map(textIn), [NOT_SAVED]);
  assert.equal(tree.find((n) => n.type === "Field" && /Main site/.test(n.props.label))!.props.value, "Main OR");
  // It is in the form, which scrolls; in the pinned footer it pushed Done off the screen at the accessibility text sizes.
  // C3.6c (T-C3.6), table procedure: was read off a ScrollView and a footer of its own. What scrolls is what CaseEditorSheet holds, and
  // its footer is `actions`; the reason stands first, and the sheet is told to go to it. S-897: at every size, where it was the large ones alone.
  const editor = (x: typeof tree) => x.find((n) => n.type === "CaseEditorSheet")!.props;
  t.after(() => (textSize.scale = 1));
  for (const scale of [3.571, 1]) {
    textSize.scale = scale;
    const now = draw();
    assert.equal(now.filter((n) => n.type === "Notice").length, 1);
    assert.equal(editor(now).shows, "refused 1");
    assert.equal(textIn([editor(now).children].flat()[0]), NOT_SAVED, "first in the form");
    assert.doesNotMatch(textIn(editor(now).actions), new RegExp(NOT_SAVED.slice(0, 20)), "and not in the footer");
  }
  refuseAll(a.raw, false);
  press(tree, "Done");
  await settle();
  assert.equal(a.data.preferencesStore.snapshot().data.homeSite, "Main OR");
  assert.deepEqual(draw().map((n) => n.type).filter((x) => x !== "Fragment"), []);
});

const draft = (text: string, more: Partial<OpenCapture> = {}): OpenCapture => ({ into: "", text, saving: false, ...more });
async function keptOn(disk: Disk) {
  const notes = new CaptureNotes(new IosStorage(disk));
  await notes.load();
  return notes;
}
/** A disk with one kept note whose saved text is `size` characters long. */
async function noteOf(size: number, disk = new Disk()) {
  const at = JSON.stringify({ version: 1, notes: { "": { text: "", day: TODAY, at: now.getTime() } } }).length;
  const text = ("Lap chole GA ASA 2 " + "arterial line and two large IV ".repeat(60)).slice(0, size - at - 1) + "x";
  return { text, saved: disk, size: JSON.stringify({ version: 1, notes: { "": { text, day: TODAY, at: now.getTime() } } }).length };
}

test("S-597: a kept note of 1,042 characters shortened to 794 is there, old or new, after a stop at each step", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now });
  const long = await noteOf(1042), short = await noteOf(794);
  assert.deepEqual([long.size, short.size], [1042, 794]);
  // As Gas keeps it, and as a Gas from before this change left it on the phone.
  const kept = new Disk();
  await (await keptOn(kept)).save([draft(long.text)], [], now);
  const clean = (await keptOn(kept)).get("", TODAY)!.text;
  const old = new Disk();
  await new IosStorage(old).setItem(CAPTURE_NOTE_KEY, JSON.stringify({ version: 1, notes: { "": { text: clean, day: TODAY, at: now.getTime() } } }));
  for (const base of [kept, old])
    for (const how of ["stop", "refuse"] as const)
      for (let k = 0; ; k++) {
        const disk = base.clone(), raw = new IosStorage(disk), notes = new CaptureNotes(raw);
        await notes.load();
        const from = raw.steps;
        let hit = false;
        if (how === "stop") raw.killAt = from + k;
        else raw.refuse = (_, i) => (i === from + k ? (hit = true) : false);
        await notes.save([draft(short.text)], [], now);
        const done = how === "stop" ? !raw.dead : !hit;
        const text = (await keptOn(disk)).get("", TODAY)?.text;
        assert.ok(text === clean || (text && clean.startsWith(text.slice(0, 600)) && text.length < 900), `${how} ${k}: ${text?.length}`);
        if (done) break;
      }
});

test("S-597: a list put back with Restore previous is there, old or new, after a stop at each step", async () => {
  const text = (n: number) => JSON.stringify({ version: 1, data: Array(n).fill("entry") });
  let stops = 0;
  for (let k = 0; ; k++) {
    const disk = new Disk(), raw = new IosStorage(disk);
    await raw.multiSet([["k", text(300)], ["k:previous", text(1)]]);
    const store = new Store<string[]>(raw, "k", [], Array.isArray as never);
    await store.load();
    raw.killAt = raw.steps + k;
    const saved = await store.recoverPrevious().then(() => true, () => false);
    const next = new Store<string[]>(new IosStorage(disk), "k", [], Array.isArray as never);
    await next.load();
    assert.equal(next.snapshot().error, null);
    assert.ok([300, 1].includes(next.snapshot().data.length), `stop ${k}: ${next.snapshot().data.length} entries`);
    if (saved && !raw.dead) {
      assert.equal(next.snapshot().data.length, 1);
      break;
    }
    stops++;
  }
  assert.ok(stops >= 2);
});

test("S-597: a change told as not saved is not there after the next save, and the change after it is", async (t) => {
  const p = await phone(t);
  const { startingTotalsStore: totals, sectionStateStore: other } = p.data;
  const saved = startingTotals("2026-12-20", { cesarean: 25 }, now, null);
  await totals.update(() => saved);
  // iOS keeps what it was refused in memory, and saves it with the next key of any store.
  const onDisk = () => JSON.parse(p.raw.disk.text(totals.key)!).data;
  const from = p.raw.steps;
  p.raw.refuse = (_, i) => i === from + 1;
  await assert.rejects(totals.update(() => null), { message: NOT_SAVED });
  p.raw.refuse = () => false;
  await other.update((v) => ({ ...v }));
  assert.deepEqual(onDisk(), saved);
  // One that came while the refused one was still being saved stands on the old text, and is kept.
  const again = p.raw.steps;
  p.raw.refuse = (_, i) => i === again + 1;
  const first = totals.update(() => null).catch(() => "refused");
  const second = totals.update((v) => startingTotals("2026-12-21", { cesarean: (v ? 25 : 0) + 1 }, now, v));
  assert.equal(await first, "refused");
  await second;
  assert.deepEqual(onDisk(), startingTotals("2026-12-21", { cesarean: 26 }, now, saved));
});

test("S-597: a kept note that could not be read is left alone and read again; damaged text is still replaced", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now });
  const disk = new Disk();
  await (await keptOn(disk)).save([draft("Lap chole GA ASA 2")], [], now);
  const raw = new IosStorage(disk);
  raw.notOpened = 1;
  const notes = new CaptureNotes(raw);
  await notes.load();
  await settle();
  assert.match(disk.text(CAPTURE_NOTE_KEY) ?? "", /Lap chole/);
  notes.subscribe(() => {});
  await settle();
  assert.equal(notes.get("", TODAY)?.text, "Lap chole GA ASA 2", "the next page that opens has it");
  await new IosStorage(disk).setItem(CAPTURE_NOTE_KEY, "{damaged");
  await keptOn(disk);
  assert.equal(disk.text(CAPTURE_NOTE_KEY), undefined);
});

test("S-598: a refused save of the note is tried again by the next one, with the same words", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now });
  const raw = new IosStorage(), notes = new CaptureNotes(raw);
  await notes.load();
  refuseAll(raw, true);
  await notes.save([draft("Lap chole GA ASA 2")], [], now);
  assert.equal(raw.disk.text(CAPTURE_NOTE_KEY), undefined);
  refuseAll(raw, false);
  await notes.save([draft("Lap chole GA ASA 2")], [], now);
  assert.equal((await keptOn(raw.disk)).get("", TODAY)?.text, "Lap chole GA ASA 2");
  // Kept once, the same words are not written again.
  const { steps } = raw;
  await notes.save([draft("Lap chole GA ASA 2")], [], now);
  assert.equal(raw.steps, steps);
  // A refused removal is tried again too.
  refuseAll(raw, true);
  await notes.forget("");
  refuseAll(raw, false);
  await notes.save([draft("")], [], now);
  assert.equal(raw.disk.text(CAPTURE_NOTE_KEY), undefined);
});

/** A plan added to a case, by "Add to this case" and by "Paste plan" alike. */
const plus = (c: GasCase, text: string, at: Date, staff: string[] = []) =>
  enrichFromPlan(c, real("../features/capture/readCapture").readCapture(text, staff, { kind: "note" }).parsed, "plan", at, () => undefined, (x) => x).case;

/** Start a case as the page opens it at the next launch. */
async function capture(t: TestContext, disk: Disk, params: object = {}, shell: object = {}) {
  const p = await phone(t, disk);
  const notes = await keptOn(disk);
  const s = screen("features/capture/CaptureSheet.tsx", p.data, {
    "expo-router": { useLocalSearchParams: () => params, useRouter: () => ({ push() {}, replace() {}, back() {} }), useIsFocused: () => true },
    "services/useServiceDay": { useServiceDay: () => ({ today: TODAY, date: TODAY, choice: "today", choose() {}, retain() {}, reset() {}, pick() {} }) },
    "services/caseBuild": { buildInBackground() {} },
    "services/captureNote": { ...real("../services/captureNote"), captureNote: notes },
    "features/capture/readCapture": real("../features/capture/readCapture"),
    "features/capture/boardStaff": real("../features/capture/boardStaff"),
    ...shell,
  }, true);
  s.draw();
  const field = () => s.draw().find((n) => n.type === "Field")!.props.value as string;
  return { ...p, notes, field, draw: () => s.draw() };
}

test("S-897: on the iPhone's own sheet a save that failed says why at the top of the form, never in the pinned footer", async (t) => {
  for (const params of [{}, { mode: "log" }, { into: "1" }]) {
    const p = await capture(t, new Disk(), params, { "content/shell": { NATIVE_SHEET: true, nativeSheetOn: () => true } });
    const type = (text: string) => p.draw().find((n) => n.type === "Field")!.props.onChange(text);
    type("lap chole");
    const parts = (x: any): any[] => [x].flat(9).filter((n) => n?.props).flatMap((n) => [n, ...parts(n.props.children)]);
    const sheet = () => p.draw().find((n) => n.type === "CaseEditorSheet")!.props;
    const footer = () => parts(sheet().actions).filter((n) => n.type === "AsyncButton");
    const said = () => parts(sheet().children).filter((n) => n.type === "Refused").map((n) => n.props.reason);
    assert.equal(sheet().nativeSheet, true);
    assert.ok(footer().length > 0, JSON.stringify(params));
    for (let i = 0; i < footer().length; i++) {
      assert.equal(typeof footer()[i].props.onError, "function", `${JSON.stringify(params)}: button ${i} would draw it in the footer`);
      footer()[i].props.onError("The phone is full.");
      assert.deepEqual(said(), ["The phone is full."]);
      type("lap chole TAP");
      assert.deepEqual(said(), ["The phone is full."], "the note does not move as it is typed in");
      footer()[i].props.onError("");
      assert.deepEqual(said(), [], "over with the next press");
      type("lap chole");
    }
  }
});

test("S-940: a kept note that was taken out of the field goes with a pull as with Cancel, though it was kept only after that", async (t) => {
  for (const emptied of [true, false]) {
    const p = await phone(t, new Disk());
    const notes = new CaptureNotes(new IosStorage(new Disk()));
    const s = screen("features/capture/CaptureSheet.tsx", p.data, {
      "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({ push() {}, replace() {}, back() {}, canGoBack: () => true }), useIsFocused: () => true },
      "content/shell": { NATIVE_SHEET: true, nativeSheetOn: () => true },
      "services/useServiceDay": { useServiceDay: () => ({ today: TODAY, date: TODAY, retain() {}, pick() {} }) },
      "services/caseBuild": { buildInBackground() {} },
      "services/captureNote": { ...real("../services/captureNote"), captureNote: notes },
    }, () => {});
    const type = (text: string) => s.draw().find((n) => n.type === "Field")!.props.onChange(text);
    type("Lap chole GA ASA 2");
    // Gas goes to the background before the note was read from storage: it is kept when that has ended.
    const slow = notes.save([draft("Lap chole GA ASA 2")], [], new Date());
    if (emptied) type("");
    s.draw();
    await slow;
    assert.ok(notes.get(""), "kept");
    // iOS takes the sheet away; no button was pressed.
    s.close();
    await new Promise(setImmediate);
    assert.equal(!!notes.get(""), !emptied, emptied ? "forgotten" : "words that still stand in the field are not");
  }
});

test("S-898: a save that ends as Crisis is pressed never puts the case page in the place of Crisis", async (t) => {
  for (const crisis of [false, true]) {
    const went: string[] = [];
    const router = { push() {}, back() {}, canGoBack: () => true, replace: (to: string) => void went.push(to) };
    const p = await capture(t, new Disk(), { mode: "log" }, {
      "content/shell": { NATIVE_SHEET: true, nativeSheetOn: () => true },
      "expo-router": { useLocalSearchParams: () => ({ mode: "log" }), useRouter: () => router, useIsFocused: () => true },
    });
    p.draw().find((n) => n.type === "Field")!.props.onChange("lap chole");
    const sheet = p.draw().find((n) => n.type === "CaseEditorSheet")!.props;
    const parts = (x: any): any[] => [x].flat(9).filter((n) => n?.props).flatMap((n) => [n, ...parts(n.props.children)]);
    const saving = parts(sheet.actions).find((n) => n.type === "AsyncButton")!.props.action();
    // What the sheet calls as Crisis leaves it. The page is still in front for the drawing in which the save ends.
    if (crisis) sheet.onLeave();
    await saving;
    p.draw();
    p.draw();
    assert.equal(p.data.workspaceStore.snapshot().data.length, 1, "the case is saved either way");
    assert.equal(went.length, crisis ? 0 : 1, went.join());
  }
});

test("S-598: a note whose words a case made later holds is not offered; one for another case is", async (t) => {
  const hour = 3_600_000;
  const after = (h: number) => new Date(now.getTime() + h * hour);
  const PLAN = "62M lap chole GETA ASA 2 arterial line, two large IVs, aspiration risk";
  const from = (text: string, id: string, at: Date) =>
    startFromText(text, TODAY, { yearInProgram: 1, site: "Main OR" }, [], id, at, () => undefined, (x) => x, () => [])!.case;
  const planned = (id: string, at: Date, planText: string): GasCase => ({ ...newCase(id, row(`G-7K3Q${id}`, TODAY), "plan", "synthetic", at), planText });
  const offers = async (text: string, cases: GasCase[], params: { into?: string } = {}) => {
    const disk = new Disk();
    await (await phone(t, disk)).data.workspaceStore.update(() => cases);
    await (await keptOn(disk)).save([draft(text, { into: params.into ?? "" })], [], now);
    return (await capture(t, disk, params)).field();
  };
  assert.equal(await offers(PLAN, []), PLAN, "no case yet");
  assert.equal(await offers(PLAN, [planned("1", after(1), PLAN)]), "", "the case was made, the note stayed behind");
  assert.equal(await offers(PLAN, [planned("1", after(-1), PLAN)]), PLAN, "a case from before the note is another one");
  assert.equal(await offers(PLAN, [planned("1", after(1), "62M lap chole GETA ASA 2")]), PLAN, "a case that lacks some of its words");
  assert.equal(await offers("Lap chole", [from("Lap chole", "1", after(1))]), "", "a few words, held by the case's first line");
  assert.equal(await offers("Lap chole", [from("Right TKA", "1", after(1))]), "Lap chole");
  // A note to add to one case: only that case counts, once it was added there.
  const add = "difficult airway, awake fiberoptic";
  const held = plus(planned("1", after(-1), PLAN), add, after(1));
  assert.equal(await offers(add, [held], { into: "1" }), "");
  assert.equal(await offers(add, [planned("1", after(-1), PLAN), planned("2", after(1), add)], { into: "1" }), add);
});

test("S-598: a note typed on Add to this case comes back whatever else happened to the case, and stays kept", async (t) => {
  const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
  const plan = "72M lap chole GETA ASA 3, K 4.2, latex allergy, no aspiration risk";
  const base = plus(newCase("p1", row("G-7K3Q1", TODAY), "name", "synthetic", at(-10)), plan, at(-10));
  const since: Record<string, (c: GasCase) => GasCase> = {
    nothing: (c) => c,
    "a line ticked": (c) => toggleCaseItem(c, 0, at(5)),
    // The call for suggestions of the first plan ends later, and says so in the history.
    "suggestions of the plan before": (c) =>
      withBuild(c, { kind: "rules", reason: "budget" } as never, "plan", at(5), () => undefined, (x) => x),
    "another plan from Paste plan": (c) => plus(c, "ASA 3 now, Hgb 9.4, K 4.1, no aspiration risk, latex allergy", at(5)),
  };
  for (const [what, change] of Object.entries(since))
    for (const typed of ["K 3.4", "no latex allergy", "aspiration risk"]) {
      const disk = new Disk();
      await (await phone(t, disk)).data.workspaceStore.update(() => [change(base)]);
      await (await keptOn(disk)).save([draft(typed, { into: "p1" })], [], now);
      const page = await capture(t, disk, { into: "p1" });
      assert.equal(page.field(), typed, `${typed}, ${what}`);
      assert.match(page.draw().filter((n) => n.type === "Txt").map(textIn).join(" "), /Kept from/);
      // Gas goes to the background once more.
      await page.notes.save([draft(page.field(), { into: "p1" })], [], at(6));
      assert.equal((await keptOn(disk)).get("p1", TODAY)?.text, typed);
    }
});

test("S-598: a note that was added to the case is not offered again, whatever was taken out of it", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now });
  const later = new Date(now.getTime() + 60_000);
  const base = plus(newCase("p1", row("G-7K3Q1", TODAY), "name", "synthetic", now), "72M lap chole GETA ASA 3", new Date(now.getTime() - 60_000));
  for (const typed of [
    "K 3.4", "Aspiration risk.", "  latex   allergy \n\n\n two large IVs\t", "difficult airway\r\nawake fiberoptic", "Dr Synthname wants an a-line",
    "Mr Testname, latex allergy", "seen 12/20/2026, K 3.4", "latex allergy, awake Zzyzx", "lap chole\n- 2 large IVs\n- a-line", "91M, frail",
  ]) {
    const notes = await keptOn(new Disk());
    await notes.save([draft(typed, { into: "p1" })], [], now);
    const note = notes.get("p1", TODAY)!;
    const added = plus(base, typed, later);
    assert.ok(noteUsed(note, "p1", [added]), `${typed} | ${note.text} | ${added.planText}`);
    assert.ok(noteUsed(note, "p1", [toggleCaseItem(plus(added, "blood ready", later), 0, later)]), typed);
    assert.ok(!noteUsed(note, "p1", [base]), typed);
  }
});

test("S-598: figures count where the case keeps them", () => {
  const note = { text: "62M TKA spinal", day: TODAY, at: now.getTime() };
  const made = (planText: string) => [{ ...newCase("1", row("G-7K3Q1", TODAY), "text" as never, "synthetic", now), planText }];
  assert.equal(noteUsed(note, "", made("62M TKA spinal")), true);
  assert.equal(noteUsed(note, "", made("71F TKA spinal")), false);
  assert.equal(noteUsed({ ...note, text: "[NAME]" }, "", made("62M TKA spinal")), false, "no words of its own");
});

/** Waits only until `what` holds, not until everything is saved. */
const once = async (what: () => boolean) => {
  for (let i = 0; i < 400 && !what(); i++) await Promise.resolve();
  assert.ok(what(), "it came to that");
};

test("S-653: Undo of a delete made while a line above was being saved puts the line, its tick and its list line back in their places", async (t) => {
  const p = await alsoUpdating(t);
  const all = p.lines();
  void p.data.workspaceStore.update((v) => v.map((x) => ({ ...toggleCaseItem(x, 1, now), checklist: [{ ...x.checklist[0], text: "From the plan", source: "mine" }, ...toggleCaseItem(x, 1, now).checklist] })));
  p.tap(`Delete “${all[1]}”`);
  await settle();
  assert.deepEqual(p.lines(), ["From the plan", all[0], ...all.slice(2)]);
  p.tap("Undo delete");
  await settle();
  assert.deepEqual(p.lines(), ["From the plan", all[0], `${all[1]} x`, ...all.slice(2)]);
  assert.deepEqual(p.onList(), all);
});

test("S-653: a line edited again, or deleted and given back, before its list was drawn anew keeps its list in step", async (t) => {
  for (const second of ["edit", "delete"]) {
    const p = await alsoUpdating(t);
    const all = p.lines();
    p.edit("Suction", "Suction on");
    p.tap("Save");
    await once(() => p.lines()[0] === "Suction on");
    assert.equal(p.onList()[0], "Suction", "the list is not saved yet");
    if (second === "edit") {
      p.edit("Suction on", "Suction tested");
      p.tap("Save");
      await settle();
      assert.deepEqual([p.lines()[0], p.onList()[0]], ["Suction tested", "Suction tested"]);
      assert.match(p.words(), /Also updated “Heart room”\./);
      continue;
    }
    p.tap("Delete “Suction on”");
    await settle();
    assert.deepEqual([p.lines(), p.onList()], [all.slice(1), all.slice(1)]);
    p.tap("Undo delete");
    await settle();
    const want = ["Suction on", ...all.slice(1)];
    assert.deepEqual([p.lines(), p.onList()], [want, want]);
  }
});

for (const drawn of [true, false])
  test(`S-653: an edit refused after a line came above it opens the editor on its own line${drawn ? "" : ", the page not drawn between"}`, async (t) => {
    const p = await alsoUpdating(t, () => undefined);
    void p.data.workspaceStore.update((v) => v.map((x) => ({ ...x, checklist: [{ ...x.checklist[0], text: "From the plan" }, ...x.checklist] })));
    p.edit("Machine check", "Machine check twice");
    p.tap("Save");
    p.raw.refuse = () => p.lines().includes("From the plan");
    await once(() => p.lines().includes("From the plan"));
    if (drawn) p.draw();
    await settle();
    p.raw.refuse = () => false;
    assert.match(p.words(), /Not saved: “Machine check twice”\./);
    p.tap("Save");
    await settle();
    assert.deepEqual(p.lines().slice(0, 3), ["From the plan", "Suction", "Machine check twice"]);
  });

test("S-653: a list edit made on a list drawn before its last save, and refused, is said not to be saved", async (t) => {
  const p = await alsoUpdating(t);
  p.edit("Suction", "Suction on");
  p.tap("Save");
  await once(() => p.lines()[0] === "Suction on");
  p.edit("Suction on", "Suction tested");
  p.tap("Save");
  p.raw.refuse = () => p.lines()[0] === "Suction tested";
  await settle();
  p.raw.refuse = () => false;
  assert.deepEqual([p.lines()[0], p.onList()[0]], ["Suction tested", "Suction on"]);
  assert.doesNotMatch(p.words(), /Also updated/);
  assert.match(p.words(), /“Heart room” was not saved; only this case changed\./);
});

test("S-653: a list that has no such line is not written, so its previous copy stays, and the page says so", async (t) => {
  const p = await alsoUpdating(t);
  await p.data.myChecklistStore.update((v) => v.map((l) => ({ ...l, phases: l.phases.map((x) => ({ ...x, items: x.items.filter((i) => i.text !== "Suction") })) })));
  const was = await p.data.myChecklistStore.previousRaw();
  p.edit("Suction", "Suction on");
  p.tap("Save");
  await settle();
  assert.equal(p.lines()[0], "Suction on");
  assert.equal(await p.data.myChecklistStore.previousRaw(), was);
  assert.match(p.words(), /“Heart room” no longer has that line as it was; only this case changed\./);
});
