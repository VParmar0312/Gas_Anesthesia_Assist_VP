/** U7.3 (F-09, K-24): the page of one attending's preferences, over the real stores. Synthetic data only. */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { Pair } from "../content/acgme/spelling";
import { cardId, digest, itemsOf, people, putBack, renameList, takeOut } from "../content/attendingCard";
import { MAX_PREFS, prefsFor, prefsToAdd, savePref, type AttendingPrefs } from "../content/attendingPrefs";
import * as blocks from "../content/blockChecklist";
import { casePrep } from "../content/casePrep";
import { addAttendingPrefs, addPersonalItem, newCase, type GasCase } from "../content/caseWorkspace";
import { catalog } from "../content/catalog";
import * as setups from "../content/caseSetupBodies";
import * as crises from "../content/crises";
import * as drugs from "../content/drugs";
import * as positions from "../content/positioning";
import * as rooms from "../content/roomSetup";
import { toneFlag } from "../content/toneRules";
import { eraseGas } from "../services/account";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const now = new Date("2026-12-23T18:00:00Z");
const OLD = "Dr Smith", NEW = "Smith, John";
const pair: Pair = { field: "attending", gas: OLD, acgme: NEW };
const at = (id: string, attending = OLD) => newCase(id, row(`G-7K3Q${id}`, "2026-12-23", { attending }), "name", "synthetic", now);
const list = (name: string, ...items: string[]): AttendingPrefs => ({ name, items, updatedAt: now.toISOString() });

async function phone(t: TestContext, prefs: AttendingPrefs[] = [], cases: GasCase[] = [], pairs: Pair[] = []) {
  const { data, raw } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.attendingPrefsStore.update(() => prefs);
  await data.workspaceStore.update(() => cases);
  await data.acgmeSpellingStore.update(() => pairs);
  return { data, raw };
}
type Data = Awaited<ReturnType<typeof phone>>["data"];
function page(data: Data, file: string, params: Record<string, string> = {}) {
  const went: string[] = [];
  const go = (x: string | { params: object }) => void went.push(typeof x === "string" ? x : JSON.stringify(x));
  const router = { push: go, replace: go, setParams: (p: object) => { Object.assign(params, p); went.push(JSON.stringify(p)); } };
  return { went, ...screen(file, data, { "expo-router": { useRouter: () => router, useLocalSearchParams: () => params } }) };
}
type Tree = ReturnType<ReturnType<typeof page>["draw"]>;
const type = (tree: Tree, label: string, text: string) => {
  const field = tree.find((n) => n.type === "Field" && n.props.label === label);
  assert.ok(field, `no field ${label}`);
  field.props.onChange(text);
};
const seen = (tree: Tree) =>
  tree.flatMap((n) => [textIn(n), ...["title", "label", "value", "detail", "message"].map((k) => n.props[k])]).filter((x) => typeof x === "string").join(" | ");
const CARD = "app/attending/[id].tsx";

test("U7.3: the address holds no name, one mark for a name however it is typed, and it opens that person", async (t) => {
  assert.match(cardId(OLD), /^[0-9a-f]{8}$/);
  assert.equal(cardId(" dr smith "), cardId(OLD));
  const many = Array.from({ length: 5000 }, (_, i) => cardId(`Attending ${i}`));
  assert.equal(new Set(many).size, many.length);
  assert.deepEqual(people([OLD, "Dr A", NEW, "dr a"], [pair]), [OLD, "Dr A"]);

  const { data } = await phone(t, [list("Dr A", "Warm room")], [at("1")]);
  const all = page(data, "app/attending/index.tsx");
  const rows = all.draw().filter((n) => n.type === "Row");
  assert.deepEqual(rows.map((r) => [r.props.title, r.props.value]), [["Dr A", "1"], [OLD, undefined]], "those with a list first");
  rows[1].props.onPress();
  assert.deepEqual(all.went, [`/attending/${cardId(OLD)}`]);
  assert.doesNotMatch(all.went.join(), /smith/i);
  const one = page(data, CARD, { id: cardId(OLD) });
  assert.match(seen(one.draw()), /Dr Smith/);
  assert.equal(one.draw().find((n) => n.type === "Screen")!.props.title, "Attending preferences", "the title is the web tab's and the Back menu's");
  const none = page(data, CARD, { id: "00000000" });
  assert.match(seen(none.draw()), /This list is no longer here/);
});

test("U7.3: the case page's row opens the attending's page, for a real case only", async (t) => {
  const { data } = await phone(t, [list(OLD, "Warm room", "Sux for RSI")], [at("1")], [pair]);
  const draw = (c: GasCase) => {
    const p = page(data, "features/case/CaseSetupList.tsx");
    const tree = p.draw("CaseSetupList", { c, staff: [], rest: [], addRoom: async () => {}, setNote: () => {} });
    return { went: p.went, row: tree.find((n) => n.type === "ActionList")!.props.actions.find((a: { title: string }) => /prefers/.test(a.title)) };
  };
  const paired = draw(at("1", NEW));
  assert.deepEqual([paired.row.title, paired.row.detail], [`What ${NEW} prefers`, "2 saved"]);
  paired.row.onPress();
  assert.deepEqual(paired.went, [`/attending/${cardId(NEW)}`]);
  assert.equal(draw(at("2", "Dr B")).row.detail, "None saved yet");
  assert.equal(draw(at("3", " ")).row, undefined);
  const sample = at("4");
  assert.equal(draw({ ...sample, draft: { ...sample.draft, sample: true } }).row, undefined);
});

test("U7.3: add, change, remove with Undo and rename on the page reach the store; both spellings are one list", async (t) => {
  const { data } = await phone(t, [list(OLD, "Art line", "Warm room"), list(NEW, "ART LINE", "No ketamine")], [at("1")], [pair]);
  const stored = () => data.attendingPrefsStore.snapshot().data;
  const p = page(data, CARD, { id: cardId(NEW) });
  const items = () => p.draw().filter((n) => n.type === "Row" && n.props.onPress).map((n) => n.props.title);
  assert.deepEqual(items(), ["ART LINE", "No ketamine", "Warm room"], "an item in both lists shows once");
  assert.equal(p.draw().find((n) => n.props.title === "Save preference")!.props.disabled, true);

  type(p.draw(), "Add a preference", "Sux for RSI, MRN 12345678");
  await press(p.draw(), "Save preference");
  assert.deepEqual(prefsFor(stored(), NEW)!.items.slice(2), ["Sux for RSI, [ID]"]);
  assert.match(seen(p.draw()), /Saved\. Taken out on this phone: 1 record or ID number\./);
  assert.equal(p.draw().find((n) => n.type === "Field")!.props.value, "");
  type(p.draw(), "Add a preference", "warm room");
  await assert.rejects(async () => press(p.draw(), "Save preference"), /^Error: Already on this attending's list\.$/, "under the other spelling");
  assert.equal(p.draw().find((n) => n.type === "Field")!.props.value, "warm room", "the text stays");

  await press(p.draw(), "ART LINE");
  type(p.draw(), "Preference", "Art line before induction");
  await press(p.draw(), "Save change");
  assert.deepEqual(stored().map((x) => x.items[0]), ["Art line before induction", "Art line before induction"], "changed in both lists, in its place");

  const was = JSON.stringify(stored().map((x) => x.items));
  await press(p.draw(), "Art line before induction");
  await press(p.draw(), "Remove");
  assert.ok(!items().includes("Art line before induction"));
  await p.draw().find((n) => n.type === "Toast")!.props.onUndo();
  assert.equal(JSON.stringify(stored().map((x) => x.items)), was);

  await press(p.draw(), "Rename this list");
  type(p.draw(), "Attending", "Patient John 45M");
  await assert.rejects(async () => press(p.draw(), "Save name"), /patient information/);
  type(p.draw(), "Attending", "Dr Lee");
  await press(p.draw(), "Save name");
  assert.deepEqual(stored().map((x) => [x.name, x.items]), [["Dr Lee", ["Art line before induction", "No ketamine", "Sux for RSI, [ID]", "Warm room"]]]);
  assert.equal(p.went.at(-1), JSON.stringify({ id: cardId("Dr Lee") }));
  assert.match(seen(p.draw()), /Dr Lee/);
});

test("U7.3: Undo of the last item of a list nothing else knows; a list too long to join is refused whole", async (t) => {
  const { data } = await phone(t, [list("Dr Q", "Warm room")]);
  const p = page(data, CARD, { id: cardId("Dr Q") });
  await press(p.draw(), "Warm room");
  await press(p.draw(), "Remove");
  assert.deepEqual(data.attendingPrefsStore.snapshot().data, []);
  assert.match(seen(p.draw()), /Dr Q/);
  await p.draw().find((n) => n.type === "Toast")!.props.onUndo();
  assert.deepEqual(data.attendingPrefsStore.snapshot().data.map((x) => [x.name, x.items]), [["Dr Q", ["Warm room"]]]);
  const long = (n: number, w: string) => Array.from({ length: n }, (_, i) => `${w} ${i}`);
  const all = [list("Dr A", ...long(60, "a")), list("Dr B", ...long(60, "b"))];
  assert.equal(renameList(all, "Dr A", "Dr B", [], now), null);
  assert.equal(renameList([all[0], list("Dr B", "a 1")], "Dr A", "dr b", [], now)!.length, 1);
  const { all: less, gone } = takeOut(all, "Dr A", "A 7", [], now);
  assert.equal(less[0].items.length, 59);
  assert.deepEqual(putBack(less, gone, now)[0].items, all[0].items);
  assert.deepEqual(putBack(all, gone, now)[0].items, all[0].items, "already back: not twice");
});

const phoneFull = (data: Data) => {
  const store = data.attendingPrefsStore as unknown as { kv: object };
  const kv = store.kv;
  store.kv = { getItem: (k: string) => data.gasStorage.getItem(k), setItem: async () => { throw Error("synthetic refusal"); } };
  return () => void (store.kv = kv);
};

test("U7.3: an Undo the phone refuses to write stays, and works once it can", async (t) => {
  const { data } = await phone(t, [list("Dr Q", "a", "b")]);
  const p = page(data, CARD, { id: cardId("Dr Q") });
  await press(p.draw(), "b");
  await press(p.draw(), "Remove");
  const toast = () => p.draw().find((n) => n.type === "Toast")?.props;
  const mend = phoneFull(data);
  await toast()!.onUndo();
  assert.deepEqual(data.attendingPrefsStore.snapshot().data[0].items, ["a"]);
  assert.ok(toast()?.onUndo, "Undo is still there");
  mend();
  await toast()!.onUndo();
  assert.deepEqual(data.attendingPrefsStore.snapshot().data[0].items, ["a", "b"]);
  assert.equal(toast(), undefined);
});

test("U7.3: after Erase an open page draws no name and its Undo brings nothing back", async (t) => {
  const { data } = await phone(t, [list("Dr Q", "a", "b")]);
  const p = page(data, CARD, { id: cardId("Dr Q") });
  await press(p.draw(), "b");
  await press(p.draw(), "Remove");
  const old = p.draw().find((n) => n.type === "Toast")!.props.onUndo;
  await eraseGas(data.gasStorage, { stores: data.allStores.map(({ store }) => store), links: null, linkKeys: [], notifications: null });
  assert.doesNotMatch(seen(p.draw()), /Dr Q/);
  assert.equal(p.draw().find((n) => n.type === "Toast"), undefined);
  await old();
  assert.deepEqual(data.attendingPrefsStore.snapshot().data, []);
});

test("U7.3: one list longer than the limit, from a backup, can be renamed; joining may not make it longer", () => {
  const long = list("Dr A", ...Array.from({ length: 1000 }, (_, i) => `item ${i}`));
  assert.deepEqual(renameList([long], "Dr A", "Dr R", [], now)?.map((x) => [x.name, x.items.length]), [["Dr R", 1000]]);
  assert.equal(renameList([long, list("Dr B", "ITEM 3")], "Dr B", "Dr A", [], now)?.[0].items.length, 1000);
  assert.equal(renameList([long, list("Dr B", "new")], "Dr A", "Dr B", [], now), null);
});

test("K-24: more than three items: the three ticked on the most cases, then the newest; the sample does not count", async (t) => {
  const all = [list(OLD, "a", "b", "c", "d", "e")];
  const on = (id: string, ...done: string[]) => {
    const c = addAttendingPrefs(at(id), all[0], now).case;
    return { ...c, checklist: c.checklist.map((i) => ({ ...i, done: done.includes(i.text) })) };
  };
  const cases = [on("1", "b"), on("2", "b", "a"), on("3", "c")];
  assert.deepEqual(digest(all, OLD, [], cases), ["b", "c", "a"]);
  assert.deepEqual(digest(all, NEW, [pair], cases), ["b", "c", "a"]);
  assert.deepEqual(digest(all, OLD, [], []), ["e", "d", "c"]);
  assert.deepEqual(digest([list(OLD, "a", "b", "c")], OLD, [], cases), [], "three are read whole");
  const demo = on("4", "d");
  assert.deepEqual(digest(all, OLD, [], [{ ...demo, draft: { ...demo.draft, sample: true } }]), ["e", "d", "c"]);
  // the same words ticked from another place are not the attending's
  const mine = { ...on("5"), checklist: on("5", "d").checklist.map((i) => ({ ...i, source: "my:x" })) };
  assert.deepEqual(digest(all, OLD, [], [mine]), ["e", "d", "c"]);
  const { data } = await phone(t, all, cases);
  const shown = page(data, CARD, { id: cardId(OLD) }).draw().filter((n) => n.type === "Row" && !n.props.onPress).map((n) => n.props.title);
  assert.deepEqual(shown, ["b", "c", "a"]);
});

test("U7.3: a preference entered after case 1 is offered on case 2, ACGME's spelling included, and becomes its to-dos", async (t) => {
  const { data } = await phone(t, [], [at("1"), at("2", NEW), at("3", "Dr B")], [pair]);
  const p = page(data, CARD, { id: cardId(OLD) });
  type(p.draw(), "Add a preference", "Art line before induction");
  await press(p.draw(), "Save preference");
  const prefs = data.attendingPrefsStore.snapshot().data;
  const line = (c: GasCase, pairs: Pair[]) => casePrep(c, prefs, pairs).find((l) => l.id === "attending")?.text;
  const [, two, three] = data.workspaceStore.snapshot().data;
  assert.equal(line(two, [pair]), `${NEW}'s preferences: 1 saved item, not added yet.`);
  assert.equal(line(two, []), undefined);
  assert.equal(line(three, [pair]), undefined);
  const added = prefsToAdd(prefs, NEW, two.checklist, [pair]).reduce((c, x) => addAttendingPrefs(c, x, now).case, two);
  assert.deepEqual(added.checklist.map((i) => [i.text, i.done, i.from]), [["Art line before induction", false, "attending"]]);
});

test("U7.3: an item typed on the case for every case of the attending is not offered to it again", () => {
  const { all } = savePref([], OLD, "Warm room", [], now);
  const c = addPersonalItem(at("1"), "Warm room", [], now).case;
  const line = casePrep(c, all).find((l) => l.id === "attending")!;
  assert.deepEqual([line.done, line.text], [true, `${OLD}'s preferences: on the checklist.`]);
  const two = savePref(all, OLD, "Art line", [], now).all;
  assert.deepEqual(prefsToAdd(two, OLD, c.checklist)[0].items, ["Warm room", "Art line"], "with one left, the list is offered as before");
});

test("U7.3: a preference that is not kept says why", () => {
  const all = [list(OLD, "Art line")];
  assert.equal(savePref(all, OLD, "art line", [], now).why, "have");
  assert.equal(savePref(all, NEW, "art line", [], now, [pair]).why, "have");
  assert.equal(savePref(all, NEW, "art line", [], now).why, undefined);
  assert.equal(savePref(all, OLD, "MRN 12345678", [], now).why, "empty", "nothing is left but the mark");
  assert.equal(savePref(all, "", "Art line", [], now).why, "empty");
  assert.equal(savePref([list(OLD, ...Array.from({ length: MAX_PREFS }, (_, i) => `x${i}`))], OLD, "one more", [], now).why, "full");
  assert.deepEqual(itemsOf(all, OLD, []), ["Art line"]);
  assert.equal(toneFlag("Art line before induction"), undefined);
});

const INSULTS: [string, string][] = [
  ["Total idiot, just agree", "idiot"],
  ["He is so rude to residents", "rude"],
  ["Lazy, will not come to the room", "Lazy"],
  ["Yells at residents about the lines", "Yells at residents"],
  ["she's mean, keep quiet", "mean"],
  ["Dr Smith is a jerk before noon", "jerk"],
  ["Dr. Quill can be really toxic", "toxic"],
  ["The attending is incompetent with blocks", "incompetent"],
  ["Smith, John is crazy", "crazy"],
  ["Throws instruments if the line is late", "Throws instruments"],
  ["Mean to me every time", "Mean to me"],
  ["Impossible to work with", "Impossible to work with"],
  ["They’re the worst", "the worst"],
  ["Has no clue about airways", "Has no clue"],
  ["Hates residents", "Hates residents"],
  ["Hates students and says so", "Hates students"],
  ["Total jerk, stay quiet", "Total jerk"],
  ["A jerk to nurses", "jerk to nurses"],
  ["Terrible doctor", "Terrible doctor"],
];
/** What a resident writes about the case, with words that could be read two ways. */
const CLINICAL = [
  "Aggressive fluids before induction", "Aggressive warming", "Difficult airway cart in the room", "Difficult IV: ultrasound first",
  "Check uterine tone after delivery", "Low vagal tone, glyco ready", "Mean arterial pressure over 65", "Mean over 70 on bypass",
  "Hates nitrous", "Hates desflurane", "Hates it when the bed is cluttered", "Knee jerk reflexes checked before the spinal",
  "No nuts: nut allergy tray", "Watch for toxic doses of local", "Local anesthetic toxicity kit out", "Incompetent cervix: spinal",
  "Incompetent aortic valve: keep the rate up", "Patient lies supine", "Lazy eye surgery: glyco for the reflex", "Lateral, axillary roll",
  "Is particular about tube taping", "Is strict about the timeout", "Is crazy about remi", "He is at the bedside for induction",
  "She is awake for the block", "Dangerous airway: awake look", "Terrible veins: call early", "Awful reflux: RSI",
  "Dumbbell tumor: neuromonitoring", "Pin prick test before incision", "Pain score before the block", "Pain service called for the epidural",
  "Fluid creep: count the carriers", "Screams at emergence: dexmed for kids", "He is a stickler for normothermia", "Unsafe to extubate deep", "She is a pain attending: ask before opioids",
  "Sloppy tape falls off: use benzoin", "Mean gradient over 40: art line first", "Useless to repeat the twitch before 20 min",
  // US is ultrasound, and "they" a thing, unless the note starts with it.
  "Hates US for IVs, wants landmark", "hates US-guided a-lines", "Hates US.", "No LMAs over BMI 40, they are unsafe",
  "Avoid nasal tubes, they are dangerous with a skull base fracture", "Hates bougies, they are awful",
  "hates residents touching the vaporizer", "Hates people in the room at induction", "Hates students at the head of the bed",
  "Myoclonic jerks to etomidate: fentanyl first", "Lazy Susan for the syringes", "Dumb terminal in room 4: chart on the laptop",
  "Rude awakening avoided: smooth emergence", "Short lines: difficult to work with wet tape",
  "Snaps the vial away from the field", "Creeps the pressure up slowly", "Shouts out the count at the timeout",
];

test("U7.3 tone: insults about a person are found and named; clinical words are not", () => {
  for (const [text, word] of INSULTS) assert.equal(toneFlag(text, [OLD, NEW]), word, text);
  assert.deepEqual(CLINICAL.filter((t) => toneFlag(t, [OLD, NEW])), []);
  // Every sentence of Gas's own library, checklists and crisis pages.
  const texts = new Set<string>();
  const walk = (x: unknown): void => {
    if (typeof x === "string") texts.add(x);
    else if (x && typeof x === "object") Object.values(x).forEach(walk);
  };
  walk([catalog, setups, rooms, blocks, crises, drugs, positions]);
  assert.ok(texts.size > 3000, `${texts.size} texts`);
  assert.deepEqual([...texts].flatMap((x) => toneFlag(x) ?? []), []);
});
