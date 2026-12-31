/**
 * S-482: a test for each rule of the case change that broke silently: change() waits for the load, the receipt is written
 * first, a list that cannot be read stops what needs it, a backup marks its pages, held wins in Restore previous, and a list
 * in doubt stays so until its repair is saved. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { confirmPlanned, isPlanned, parseBoard, planFromLines, type PlannedCase } from "../content/acgme/board";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { isFilingStates } from "../content/acgme/filingStatus";
import { matchCard } from "../content/acgme/matchCard";
import { isAcgmeCases } from "../content/acgme/quickLog";
import type { GasCase } from "../content/caseWorkspace";
import { changeLogAnswer } from "../content/logQuestions";
import { recordNumber, type CaseLists } from "../content/storedCase";
import { logFromBoard, moveToPlan } from "../services/boardTransfer";
import { casesOver, NotSaved, type CasesNow } from "../services/caseChange";
import { openCases } from "../services/caseRecords";
import { recordTap, sayListedOnAcgme, sayOnAcgme } from "../services/filingAttempt";
import { previousFilings } from "../services/filingRestore";
import { GasStorage } from "../services/gasStorage";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { Store } from "../services/store";
import { addPages, addRows, confirmLogged, editCaseFields } from "../services/workspaceLog";
import { bin, filed, heldBy, launch, later, NOW, oldPhone, OLD_KEYS, page, row, submitted, type Launch } from "./helpers/cases";
import { type Disk, IosStorage } from "./helpers/iosStorage";

const REFUSED = { message: "Storage is unavailable. Recover it before saving." };
const asaOf = (c: AcgmeCase) => (c as { asa?: number }).asa;
const full = (disk: Disk) => new IosStorage(disk, Infinity, (_, __, key) => !!recordNumber(key));
const more = (n: number) => Array.from({ length: 6 }, (_, i) => `G-M${n + 1}${i + 2}XX`);
/** The next launch of a phone of the shipped build whose `part` cannot be read: Gas stays on the four old stores. */
async function damaged(part: keyof CaseLists, lists: Partial<CaseLists>) {
  const d = await oldPhone({ pages: [], log: [], trash: [], filing: {}, ...lists });
  d.files.delete(OLD_KEYS[part]);
  d.manifest[OLD_KEYS[part]] = "{damaged";
  const a = await launch(d);
  assert.ok(a.records.onOld, "on the old stores");
  assert.ok(a[part].snapshot().error, `${part} cannot be read`);
  return a;
}
const text = (a: Launch) => JSON.stringify(a.lists());

// ---- change() waits for the load ----
test("S-482: a change asked for before the cases are read sees every case, on both kinds of phone, and loses none", async () => {
  for (const [name, raw] of [["records", (d: Disk) => new IosStorage(d)], ["old stores", full]] as const) {
    const d = await oldPhone({ log: [row("G-AAAAA"), row("G-BBBBB")], pages: [page("p1", "G-AAAAA")], trash: [], filing: { "G-AAAAA": submitted } });
    if (name === "records") await launch(d);
    const records = openCases(new GasStorage(raw(d)), () => NOW);
    let saw: string[] = [];
    await records.change((now) => ((saw = now.log.map((r) => r.caseId)), { next: { ...now, log: [...now.log, row("G-CCCCC")] }, result: undefined }));
    assert.deepEqual(saw, ["G-AAAAA", "G-BBBBB"], name);
    const b = await launch(d, NOW, raw(d));
    assert.deepEqual(b.lists().log.map((r) => r.caseId), ["G-AAAAA", "G-BBBBB", "G-CCCCC"], name);
    assert.equal(b.lists().filing["G-AAAAA"].status, "submitted", name);
  }
});

// ---- The receipt first, on the old stores ----
test("S-482 (D-13): old stores: a case brought in on the resident's word is never in the log without it, at any stop", async () => {
  const lists = { log: more(1).map((id) => row(id)), pages: [page("p1", "G-M22XX")], trash: more(2).map((id) => bin(id)), filing: { "G-M22XX": filed() } };
  const base = await oldPhone(lists);
  let steps = 0;
  for (let dead = true; dead; steps++) {
    const a = await launch(base.clone(), NOW, full(base.clone()));
    a.raw.killAt = a.raw.steps + steps;
    await addRows(a.cases, [row("G-NEWW2")], () => false, ["G-NEWW2"]).catch(() => {});
    dead = a.raw.dead;
    const l = (await launch(a.raw.disk, NOW, full(a.raw.disk))).lists();
    if (l.log.some((r) => r.caseId === "G-NEWW2")) assert.equal(l.filing["G-NEWW2"]?.status, "byWord", `stopped after ${steps} steps`);
  }
  assert.ok(steps > 3);
});
test("S-482 (D-13): old stores: the same for a change that writes Trash last", async () => {
  const base = await oldPhone({ log: more(1).map((id) => row(id)), pages: [], trash: [bin("G-GGNEE"), ...more(2).map((id) => bin(id))], filing: { "G-M22XX": filed() } });
  for (let k = 0, dead = true; dead; k++) {
    const a = await launch(base.clone(), NOW, full(base.clone()));
    a.raw.killAt = a.raw.steps + k;
    await a.cases
      .change((now) => ({ next: { ...now, log: [...now.log, row("G-GGNEE")], trash: now.trash.slice(1), filing: { ...now.filing, "G-GGNEE": heldBy } }, result: undefined, trashLast: true }))
      .catch(() => {});
    dead = a.raw.dead;
    const l = (await launch(a.raw.disk, NOW, full(a.raw.disk))).lists();
    if (l.log.some((r) => r.caseId === "G-GGNEE")) assert.equal(l.filing["G-GGNEE"]?.status, "held", `stopped after ${k} steps`);
  }
});

// ---- A list that could not be read ----
const asa = (c: GasCase) => changeLogAnswer(c, "asa", ["4"], later(1));
test("S-482: an answer given while the pages cannot be read is refused, not taken as saved", async () => {
  const a = await damaged("pages", { pages: [page("p1", "G-AAAAA")], log: [row("G-AAAAA")] });
  await assert.rejects(editCaseFields(a.cases, "p1", asa, ["asa"]), REFUSED);
});
test("S-482: an answer on a logged case is refused while the log cannot be read, so page and row do not part", async () => {
  const a = await damaged("log", { pages: [page("p1", "G-AAAAA")], log: [row("G-AAAAA")] });
  const was = text(a);
  await assert.rejects(editCaseFields(a.cases, "p1", asa, ["asa"]), REFUSED);
  assert.equal(text(a), was);
});
test("S-482: Restore and Delete are refused while the pages cannot be read, so no page is left out of step", async () => {
  const a = await damaged("pages", { log: [row("G-AAAAA")], trash: [bin("G-BBBBB")] });
  const was = text(a);
  await assert.rejects(restoreLogged(a.cases, a.lists().trash[0], later(1)), REFUSED);
  await assert.rejects(deleteLogged(a.cases, a.lists().log[0], later(1)), REFUSED);
  assert.equal(text(a), was);
});
test("S-482 (D-13): new words for a case are refused while the pages, or the filing record, cannot be read: it may be on ACGME", async () => {
  for (const part of ["pages", "filing"] as const) {
    const a = await damaged(part, { log: [row("G-AAAAA")] });
    const was = text(a);
    await assert.rejects(confirmLogged(a.cases, a.lists().log[0], row("G-AAAAA", "2026-12-01", { monitoring: ["TEE"] } as Partial<AcgmeCase>)), REFUSED, part);
    assert.equal(text(a), was, part);
  }
});
test("S-482 (D-13): the resident's word is refused for a list's repeats while the pages, which may ask a required question, cannot be read", async () => {
  const a = await damaged("pages", { log: [row("G-AAAAA")], filing: { "G-AAAAA": { status: "ready" } } });
  await assert.rejects(sayListedOnAcgme(a.cases, ["G-AAAAA"], NOW, "2026-12-31"), REFUSED);
  assert.equal(a.lists().filing["G-AAAAA"].status, "ready");
  const f = await damaged("filing", { log: [row("G-AAAAA")] });
  await assert.rejects(sayOnAcgme(f.cases, "G-AAAAA", NOW), REFUSED);
});

const DAY = "2026-12-22";
const [item] = planFromLines(parseBoard("Lap chole GA", []), DAY, { site: "Main OR", yearInProgram: 2 });
const planned = confirmPlanned(item, { asa: 3, ageBand: "≥65 years", attending: "Attending A", anesthesia: ["General"] });
const boardOf = (start: PlannedCase) => {
  const disk = new Map<string, string>();
  return new Store({ getItem: async (k: string) => disk.get(k) ?? null, setItem: async (k: string, v: string) => void disk.set(k, v) }, "board", [start], isPlanned);
};
test("S-482: Move to Plan is refused while the log, which may have the label, cannot be read; the line stays on the board", async () => {
  const board = boardOf(item);
  const a = await damaged("log", { log: [row(item.draft.caseId)] });
  await assert.rejects(moveToPlan(board, a.cases, item.draft.caseId, NOW), /Check the case log before moving this entry/);
  assert.deepEqual([a.lists().pages.length, board.snapshot().data.length], [0, 1]);
});
test("S-482: Log from the board is refused while Plan, where the line may be already, cannot be read", async () => {
  const board = boardOf(planned);
  const a = await damaged("pages", {});
  await assert.rejects(logFromBoard(board, a.cases, [planned.draft.caseId], NOW, DAY), /Check Plan first/);
  assert.deepEqual([a.lists().log.length, board.snapshot().data[0].loggedAt], [0, undefined]);
});

// ---- Marks set when a backup adds rows ----
test("S-482: a page whose row a backup adds is marked logged in the same write, not at the next launch", async () => {
  const a = await launch(await oldPhone({ pages: [page("p1", "G-AAAAA", false)], log: [], trash: [], filing: {} }));
  await addRows(a.cases, [row("G-AAAAA")]);
  assert.ok(a.lists().pages[0].loggedAt, "the log's backup");
  const b = await launch(await oldPhone({ pages: [], log: [row("G-BBBBB")], trash: [], filing: {} }));
  await addPages(b.cases, [page("p2", "G-BBBBB", false)]);
  assert.ok(b.lists().pages[0].loggedAt, "the plans' backup");
});

// ---- Held wins in Restore previous ----
test("S-482 (D-13): Restore previous never makes a held case ready again, and with the record damaged holds what it called ready", async () => {
  const lists: CaseLists = { log: [row("G-AAAAA"), row("G-BBBBB")], pages: [], trash: [], filing: { "G-AAAAA": { status: "ready" }, "G-BBBBB": { status: "ready" } } };
  const d = await oldPhone(lists);
  const a = await launch(d, NOW, full(d));
  await a.filing.update((s) => ({ ...s, "G-AAAAA": heldBy }));
  const stores = { filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash };
  await previousFilings(stores, NOW);
  assert.equal(a.lists().filing["G-AAAAA"].status, "held");
  const b = await damaged("filing", lists);
  await previousFilings({ filing: b.filing, log: b.log, workspace: b.pages, trash: b.trash }, NOW);
  assert.deepEqual(Object.values(b.lists().filing).map((s) => s.status), ["held", "held"]);
});

// ---- A list in doubt ----
test("S-482: old stores: a list whose refused text the phone still holds stays in doubt until its repair, and the manifest after it, are saved", async () => {
  const [mem, disk] = [new Map<string, string>(), new Map<string, string>()];
  /** What the next writes of the log do: "kept" is refused with the new text held in memory, "lost" is refused with nothing. */
  let log: ("kept" | "lost" | "ok")[] = [];
  let manifests: ("refused" | "ok")[] = [];
  let asked = 0;
  const save = () => mem.forEach((v, k) => disk.set(k, v));
  const kv = {
    getItem: async (k: string) => mem.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      const what = (k === "log" && log.shift()) || "ok";
      if (what !== "lost") mem.set(k, v);
      if (what !== "ok") throw Error("full");
      save();
    },
  };
  mem.set("log", JSON.stringify({ version: 1, data: [row("G-AAAAA")] }));
  save();
  const cases = casesOver({ log: new Store(kv, "log", [], isAcgmeCases), filing: new Store(kv, "filing", {}, isFilingStates) }, async () => {
    asked++;
    if (manifests.shift() === "refused") throw Error("full");
    save();
  });
  const receipt = (id: string) => cases.change((now) => ({ next: { ...now, filing: { ...now.filing, [id]: heldBy } }, result: undefined }));
  const onDisk = () => JSON.parse(disk.get("log")!).data.length;
  log = ["kept", "lost", "lost"]; // the write, the store's put-back, the change's
  await assert.rejects(cases.change((now) => ({ next: { ...now, log: [] }, result: undefined })));
  assert.equal(JSON.parse(mem.get("log")!).data.length, 0, "the phone holds the refused text");
  log = ["lost"];
  await assert.rejects(receipt("G-BBBBB"), NotSaved, "the repair is refused, so nothing else is written over it");
  assert.deepEqual([onDisk(), disk.has("filing")], [1, false]);
  manifests = ["refused"];
  await assert.rejects(receipt("G-BBBBB"), NotSaved, "the manifest is refused");
  const before = asked;
  await receipt("G-BBBBB");
  assert.equal(asked, before + 1, "so the next change repairs once more");
  assert.deepEqual([onDisk(), JSON.parse(disk.get("filing")!).data["G-BBBBB"].status], [1, "held"]);
  await receipt("G-CCCCC");
  assert.equal(asked, before + 1, "and then no more");
});

// ---- Submit with an answer from ACGME's page ----
test("S-482 (D-13): while the log cannot be read, Submit with an answer set on ACGME's page is refused before a receipt is written", async () => {
  const c = { ...row("G-AAAAA"), attending: "" };
  const intended = intendedValues(c);
  const readBack = { ...Object.fromEntries(intended.map((f) => [f.id, f.value])), attending: "Attending B" };
  const card = matchCard(intended, { type: "filled", mapVersion: fieldMap.version, readBack, notFound: [], notOffered: {} });
  assert.ok(card.ready && card.rows.some((r) => r.intended === null && r.onPage === "Attending B"), "an answer Gas did not have");
  const a = await damaged("log", { log: [c] });
  const told = await recordTap(a.filing, "G-AAAAA", card, NOW, () => false, () => assert.fail("sent"), { cases: a.cases, row: c });
  assert.equal(told, "unsaved");
  assert.equal(a.raw.sets.some(([k]) => k === OLD_KEYS.filing), false, "no receipt was written");
});

// ---- Page and row, while what was sent is not known ----
test("S-482 (D-13): while the filing record cannot be read, a change to the row does not go on to its page: the case may be sent", async () => {
  const lists = { pages: [page("p1", "G-AAAAA")], log: [row("G-AAAAA")], filing: { "G-AAAAA": submitted } };
  const edit = (now: CasesNow) => ({ next: { ...now, log: now.log.map((r) => ({ ...r, asa: 4 }) as AcgmeCase) }, result: undefined });
  const a = await damaged("filing", lists);
  await a.cases.change(edit);
  assert.deepEqual([asaOf(a.lists().log[0]), asaOf(a.lists().pages[0].draft), a.lists().pages[0].history.length], [4, 2, lists.pages[0].history.length]);
});
