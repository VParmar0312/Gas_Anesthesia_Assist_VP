/**
 * S-482: a test for each rule of the case change that broke silently (which rule each one guards: KIT.md). Green on
 * today's code; each goes red with its fault put back (`python3 mutants.py guard`). Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./root";
const { Store } = app("services/store.ts");
const { openCases } = app("services/caseRecords.ts");
const { GasStorage } = app("services/gasStorage.ts");
const { addPages, addRows, confirmLogged, editCaseFields } = app("services/workspaceLog.ts");
const { deleteLogged, restoreLogged } = app("services/logTrash.ts");
const { logFromBoard, moveToPlan } = app("services/boardTransfer.ts");
const { previousFilings } = app("services/filingRestore.ts");
const { recordTap, sayListedOnAcgme, sayOnAcgme } = app("services/filingAttempt.ts");
const { casesOver } = app("services/caseChange.ts");
const { changeLogAnswer } = app("content/logQuestions.ts");
const { recordNumber } = app("content/storedCase.ts");
const { confirmPlanned, isPlanned, parseBoard, planFromLines } = app("content/acgme/board.ts");
const { bin, filed, heldBy, launch, later, NOW, oldPhone, OLD_KEYS, page, row, submitted } = app("tests/helpers/cases.ts");
const { Disk, IosStorage } = app("tests/helpers/iosStorage.ts");

const REFUSED = { message: "Storage is unavailable. Recover it before saving." };
const full = (disk: any) => new IosStorage(disk, Infinity, (_: any, __: any, key: string) => !!recordNumber(key));
const more = (n: number) => Array.from({ length: 6 }, (_, i) => `G-M${n + 1}${i + 2}XX`);
/** The next launch of a phone of the shipped build whose `part` cannot be read: Gas stays on the four old stores. */
async function damaged(part: "pages" | "log" | "trash" | "filing", lists: any) {
  const d = await oldPhone({ pages: [], log: [], trash: [], filing: {}, ...lists });
  d.files.delete(OLD_KEYS[part]);
  d.manifest[OLD_KEYS[part]] = "{damaged";
  const a = await launch(d);
  assert.ok(a.records.onOld, "on the old stores");
  assert.ok(a[part].snapshot().error, `${part} cannot be read`);
  return a;
}
const text = (a: any) => JSON.stringify(a.lists());

// ---- change() waits for the load ----
test("S-482: a change asked for before the cases are read sees every case, on both kinds of phone, and loses none", async () => {
  for (const [name, raw] of [["records", (d: any) => new IosStorage(d)], ["old stores", full]] as const) {
    const d = await oldPhone({ log: [row("G-AAAAA"), row("G-BBBBB")], pages: [page("p1", "G-AAAAA")], trash: [], filing: { "G-AAAAA": submitted } });
    if (name === "records") await launch(d);
    const records = openCases(new GasStorage(raw(d)), () => NOW);
    let saw: string[] = [];
    await records.change((now: any) => ((saw = now.log.map((r: any) => r.caseId)), { next: { ...now, log: [...now.log, row("G-CCCCC")] }, result: undefined }));
    assert.deepEqual(saw, ["G-AAAAA", "G-BBBBB"], name);
    const b = await launch(d, NOW, raw(d));
    assert.deepEqual(b.lists().log.map((r: any) => r.caseId), ["G-AAAAA", "G-BBBBB", "G-CCCCC"], name);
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
    if (l.log.some((r: any) => r.caseId === "G-NEWW2")) assert.equal(l.filing["G-NEWW2"]?.status, "byWord", `stopped after ${steps} steps`);
  }
  assert.ok(steps > 3);
});
test("S-482 (D-13): old stores: the same for a change that writes Trash last", async () => {
  const base = await oldPhone({ log: more(1).map((id) => row(id)), pages: [], trash: [bin("G-GGNEE"), ...more(2).map((id) => bin(id))], filing: { "G-M22XX": filed() } });
  for (let k = 0, dead = true; dead; k++) {
    const a = await launch(base.clone(), NOW, full(base.clone()));
    a.raw.killAt = a.raw.steps + k;
    await a.cases
      .change((now: any) => ({ next: { ...now, log: [...now.log, row("G-GGNEE")], trash: now.trash.slice(1), filing: { ...now.filing, "G-GGNEE": heldBy } }, result: undefined, trashLast: true }))
      .catch(() => {});
    dead = a.raw.dead;
    const l = (await launch(a.raw.disk, NOW, full(a.raw.disk))).lists();
    if (l.log.some((r: any) => r.caseId === "G-GGNEE")) assert.equal(l.filing["G-GGNEE"]?.status, "held", `stopped after ${k} steps`);
  }
});

// ---- A list that could not be read ----
const asa = (c: any) => changeLogAnswer(c, "asa", ["4"], later(1));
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
    await assert.rejects(confirmLogged(a.cases, a.lists().log[0], row("G-AAAAA", "2026-12-01", { monitoring: ["TEE"] })), REFUSED, part);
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
const boardOf = (start: any) => {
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
  const lists = { log: [row("G-AAAAA"), row("G-BBBBB")], pages: [], trash: [], filing: { "G-AAAAA": { status: "ready" }, "G-BBBBB": { status: "ready" } } };
  const d = await oldPhone(lists);
  const a = await launch(d, NOW, full(d));
  await a.filing.update((s: any) => ({ ...s, "G-AAAAA": heldBy }));
  const stores = { filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash };
  await previousFilings(stores, NOW);
  assert.equal(a.lists().filing["G-AAAAA"].status, "held");
  const b = await damaged("filing", lists);
  await previousFilings({ filing: b.filing, log: b.log, workspace: b.pages, trash: b.trash }, NOW);
  assert.deepEqual(Object.values(b.lists().filing).map((s: any) => s.status), ["held", "held"]);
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
  const { isAcgmeCases } = app("content/acgme/quickLog.ts");
  const { isFilingStates } = app("content/acgme/filingStatus.ts");
  mem.set("log", JSON.stringify({ version: 1, data: [row("G-AAAAA")] }));
  save();
  const cases = casesOver({ log: new Store(kv, "log", [], isAcgmeCases), filing: new Store(kv, "filing", {}, isFilingStates) }, async () => {
    asked++;
    if (manifests.shift() === "refused") throw Error("full");
    save();
  });
  const receipt = (id: string) => cases.change((now: any) => ({ next: { ...now, filing: { ...now.filing, [id]: heldBy } }, result: undefined }));
  const onDisk = () => JSON.parse(disk.get("log")!).data.length;
  log = ["kept", "lost", "lost"]; // the write, the store's put-back, the change's
  await assert.rejects(cases.change((now: any) => ({ next: { ...now, log: [] }, result: undefined })));
  assert.equal(JSON.parse(mem.get("log")!).data.length, 0, "the phone holds the refused text");
  log = ["lost"];
  await assert.rejects(receipt("G-BBBBB"), undefined, "the repair is refused, so nothing else is written over it");
  assert.deepEqual([onDisk(), disk.has("filing")], [1, false]);
  manifests = ["refused"];
  await assert.rejects(receipt("G-BBBBB"), undefined, "the manifest is refused");
  const before = asked;
  await receipt("G-BBBBB");
  assert.equal(asked, before + 1, "so the next change repairs once more");
  assert.deepEqual([onDisk(), JSON.parse(disk.get("filing")!).data["G-BBBBB"].status], [1, "held"]);
  await receipt("G-CCCCC");
  assert.equal(asked, before + 1, "and then no more");
});

// ---- Submit with an answer from ACGME's page ----
test("S-482 (D-13): while the log cannot be read, Submit with an answer set on ACGME's page is refused before a receipt is written", async () => {
  const { fieldMap, intendedValues } = app("content/acgme/fieldmap.ts");
  const { matchCard } = app("content/acgme/matchCard.ts");
  const c = { ...row("G-AAAAA"), attending: "" };
  const intended = intendedValues(c);
  const readBack = { ...Object.fromEntries(intended.map((f: any) => [f.id, f.value])), attending: "Attending B" };
  const card = matchCard(intended, { type: "filled", mapVersion: fieldMap.version, readBack, notFound: [], notOffered: {} });
  assert.ok(card.ready && card.rows.some((r: any) => r.intended === null && r.onPage === "Attending B"), "an answer Gas did not have");
  const a = await damaged("log", { log: [c] });
  const told = await recordTap(a.filing, "G-AAAAA", card, NOW, () => false, () => assert.fail("sent"), { cases: a.cases, row: c });
  assert.equal(told, "unsaved");
  assert.equal(a.raw.sets.some(([k]: [string]) => k === OLD_KEYS.filing), false, "no receipt was written");
});

// ---- Page and row, while what was sent is not known ----
test("S-482 (D-13): while the filing record cannot be read, a change to the row does not go on to its page: the case may be sent", async () => {
  const lists = { pages: [page("p1", "G-AAAAA")], log: [row("G-AAAAA")], filing: { "G-AAAAA": submitted } };
  const edit = (now: any) => ({ next: { ...now, log: now.log.map((r: any) => ({ ...r, asa: 4 })) }, result: undefined });
  const a = await damaged("filing", lists);
  await a.cases.change(edit);
  assert.deepEqual([a.lists().log[0].asa, a.lists().pages[0].draft.asa, a.lists().pages[0].history.length], [4, 2, lists.pages[0].history.length]);
});
