/**
 * S-353 (D-118, D-119): a list and the older log ask which cases are completely logged on ACGME before anything is added.
 * Those are never offered for filing and never shown as filed; one that lacks a detail stays in To finish. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesCsv } from "../content/acgme/exportCases";
import { type FilingState, isBroughtAgain, isRead } from "../content/acgme/filingStatus";
import { countedCases, progressLog, type CaseRecord } from "../content/cases";
import { toFinish } from "../content/todayCases";
import { weeklyReview } from "../content/weeklyReview";
import * as logListsModel from "../features/log/logListsModel";
import { addRows } from "../services/workspaceLog";
import { byWord, filed, heldBy, launch, NOW, row, submitted } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { olderLog } from "./helpers/olderLog";
import { appStores, button, press, screen, textIn } from "./helpers/screen";

const DAY = "2026-12-23";
type Data = ReturnType<typeof appStores>["data"];

/** Five complete cases; the name, MRN and note columns must never be kept. */
const HEAD = "Date,Patient name,MRN,Age,Procedure,Anesthesia,ASA,Site,Attending,Notes";
const line = (day: number, procedure: string, attending = "Attending B", site = "Main OR") =>
  `2026-12-0${day},Zzyzx Placeholder,00987${day},45,${procedure},General,2,${site},${attending},call 555-010-0000`;
const FIVE = [HEAD, line(1, "Hernia repair"), line(2, "Lap chole"), line(3, "Knee scope"), line(4, "Mastectomy"), line(5, "Thyroidectomy")].join("\n");

async function open(t: TestContext, disk = new Disk()) {
  const { data } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return { data, disk };
}
function importer(data: Data, more: Record<string, object> = {}) {
  const s = screen("features/CaseImport.tsx", data, { ...more, "features/QuickLog": { localDate: () => DAY }, "features/log/logListsModel": logListsModel });
  const draw = () => s.draw();
  const add = () => draw().find((n) => n.type === "AsyncButton" && /^Add \d/.test(n.props.title))?.props;
  const checks = (label: string) => draw().filter((n) => n.type === "Check" && n.props.label === label).map((n) => n.props);
  return {
    draw,
    add,
    question: () => draw().find((n) => n.type === "OnAcgmeQuestion")?.props,
    onAcgme: () => checks("On ACGME"),
    another: () => checks("Another patient: add it"),
    note: () => draw().filter((n) => n.type === "Notice").map(textIn).join(" "),
    read: async (text: string) => {
      draw().find((n) => n.type === "Field")!.props.onChange(text);
      await press(draw(), "Read the list");
    },
  };
}
/** What each place that counts the cases says. Log, Today and Weekly review must agree. */
function counts(data: Data) {
  const { data: log } = data.acgmeCaseStore.snapshot();
  const { data: pages } = data.workspaceStore.snapshot();
  const { data: filing } = data.filingStore.snapshot();
  const finish = logListsModel.toFinishCases(log, pages, filing).length;
  assert.equal(toFinish(pages, log, filing).length, finish, "Today");
  assert.equal(weeklyReview(log, pages, null, DAY, filing).toFinish.length, finish, "Weekly review");
  const counting = progressLog(log, data.workspaceStore.snapshot(), data.filingStore.snapshot());
  return {
    log: log.length,
    byWord: log.filter((c) => filing[c.caseId]?.status === "byWord").length,
    states: Object.keys(filing).length,
    finish,
    ready: readyToFile(log, filing, requiredReviews(pages), DAY).length,
    counted: countedCases([], counting).counted.length,
  };
}

test("S-353: Add is off until the question is answered, and says what it will do", async (t) => {
  const { data } = await open(t);
  const s = importer(data);
  await s.read(FIVE);
  assert.ok(s.question(), "asked");
  assert.deepEqual([s.question()!.answer, s.question()!.n, s.add()!.title, s.add()!.disabled], ["", 5, "Add 5", true], "nothing is preselected");
  assert.equal(s.onAcgme().length, 0, "no switches before Some");
  for (const [answer, title] of [["Yes, all", "Add 5: all on ACGME"], ["No", "Add 5: none on ACGME"], ["Some", "Add 5: none on ACGME"]]) {
    s.question()!.onAnswer(answer);
    assert.deepEqual([s.add()!.title, s.add()!.disabled], [title, false]);
  }
  assert.deepEqual(s.onAcgme().map((c) => c.checked), Array(5).fill(false), "one switch per row, off");
  assert.equal(new Set(s.onAcgme().map((c) => c.spoken)).size, 5, "each is told apart when read aloud");
  s.onAcgme()[1].onPress();
  s.onAcgme()[3].onPress();
  assert.equal(s.add()!.title, "Add 5: 2 on ACGME, 3 not");
  // A new answer starts again, and so does a new list.
  s.question()!.onAnswer("No");
  s.question()!.onAnswer("Some");
  assert.equal(s.add()!.title, "Add 5: none on ACGME");
  await press(s.draw(), "Discard");
  await s.read(FIVE);
  assert.deepEqual([s.question()!.answer, s.add()!.disabled], ["", true]);
  assert.equal(counts(data).log, 0, "nothing was written");
});

const after = { log: 5, ready: 0, counted: 5 };
for (const [answer, on, want, note] of [
  ["Yes, all", [], { ...after, byWord: 5, states: 5, finish: 0 }, "5 added, on ACGME by your word."],
  ["No", [], { ...after, byWord: 0, states: 0, finish: 5 }, "5 added under To finish"],
  ["Some", [0, 4], { ...after, byWord: 2, states: 2, finish: 3 }, "5 added: 2 on ACGME by your word, 3 not. 3 are under To finish."],
] as const)
  test(`S-353: five complete rows, ${answer}: ${want.byWord} on ACGME by the resident's word, ${want.finish} to finish, 0 ready, also after the next launch`, async (t) => {
    const a = await open(t);
    const s = importer(a.data);
    await s.read(FIVE);
    s.question()!.onAnswer(answer);
    for (const i of on) s.onAcgme()[i].onPress();
    await s.add()!.action();
    assert.equal(s.note(), note);
    assert.deepEqual(counts(a.data), want);
    const { data: log } = a.data.acgmeCaseStore.snapshot();
    const { data: filing } = a.data.filingStore.snapshot();
    for (const c of log) {
      assert.equal(c.reconcile?.length, 1, "the note stays");
      const { status } = filing[c.caseId] ?? {};
      const card = logListsModel.loggedCard(c, status, false, true, DAY);
      assert.deepEqual([card.stage, card.next], status ? ["planned", "On ACGME, by your word"] : ["toFinish", "check the details carried over, then save"]);
      assert.deepEqual(logListsModel.openTarget(c, { status }, true, true), { to: "review" }, "a tap opens the confirm sheet");
    }
    // Nothing of a column that names a patient is anywhere on the phone.
    const kept = JSON.stringify([a.disk.manifest, [...a.disk.files]]);
    assert.ok(kept.includes("Thyroidectomy"));
    for (const gone of ["Zzyzx", "Placeholder", "00987", "555-010"]) assert.ok(!kept.includes(gone), gone);
    t.mock.reset();
    assert.deepEqual(counts((await open(t, a.disk)).data), want);
  });

test("S-353 (D-119): a row without an attending or a site stays in To finish; the last case's are not taken as given", async (t) => {
  const { data } = await open(t);
  await data.acgmeCaseStore.update(() => [row("G-22222", "2026-11-02", { site: "Old site", attending: "Attending Z" })]);
  const s = importer(data);
  await s.read([HEAD, line(1, "Hernia repair"), line(2, "Lap chole", ""), line(3, "Knee scope", "Attending B", "")].join("\n"));
  const cards = () => s.draw().filter((n) => n.type === "Card").map(textIn).join("\n");
  assert.match(cards(), /Attending Z/, "shown, as before, until the answer");
  s.question()!.onAnswer("Yes, all");
  assert.doesNotMatch(cards(), /Attending Z/);
  assert.match(cards(), /attending to set/);
  await s.add()!.action();
  assert.equal(s.note(), "3 added, on ACGME by your word. 2 are under To finish.");
  const { finish, byWord: said, counted } = counts(data);
  assert.deepEqual([finish, said, counted], [2, 3, 2], "the case here before and the whole one count");
  // With No the draft is as it was before this question: filled in, and to confirm.
  const again = importer(data);
  await again.read([HEAD, line(6, "Hernia repair", "")].join("\n"));
  again.question()!.onAnswer("No");
  await again.add()!.action();
  const { data: log } = data.acgmeCaseStore.snapshot();
  assert.deepEqual([log.at(-1)!.attending, again.note()], ["Attending B", "1 added under To finish"]);
});

test("S-353: the counts follow a row added by Another patient, and one taken back is off again", async (t) => {
  const { data } = await open(t);
  const s = importer(data);
  await s.read([HEAD, line(1, "Labor epidural"), line(1, "Labor epidural"), line(2, "Lap chole")].join("\n"));
  assert.equal(s.question()!.n, 2);
  s.question()!.onAnswer("Yes, all");
  assert.equal(s.add()!.title, "Add 2: all on ACGME");
  s.another()[0].onPress();
  assert.deepEqual([s.question()!.n, s.add()!.title], [3, "Add 3: all on ACGME"]);
  s.question()!.onAnswer("Some");
  assert.equal(s.onAcgme().length, 3);
  s.onAcgme()[1].onPress();
  assert.equal(s.add()!.title, "Add 3: 1 on ACGME, 2 not");
  s.another()[0].onPress();
  assert.deepEqual([s.onAcgme().length, s.add()!.title], [2, "Add 2: none on ACGME"]);
  s.another()[0].onPress();
  assert.equal(s.add()!.title, "Add 3: none on ACGME");
});

test("S-353: a refused write adds no case and no state; a long list refused part way leaves none without its word", async (t) => {
  // 250 rows are saved in groups of 100 (services/caseRecords.ts).
  const long = [HEAD, ...Array.from({ length: 250 }, (_, i) => line(1 + (i % 9), `Synthetic case ${i}`))].join("\n");
  for (const [text, n, groups, saved] of [[FIVE, 5, 0, 0], [long, 250, 0, 0], [long, 250, 2, 200]] as const) {
    const { data, disk } = await open(t);
    const s = importer(data);
    await s.read(text);
    s.question()!.onAnswer("Yes, all");
    const save = AsyncStorage.multiSet;
    let done = 0;
    const refused = t.mock.method(AsyncStorage, "multiSet", async (pairs: [string, string][]) => {
      if (done++ === groups) throw new Error("full");
      return save(pairs);
    });
    await assert.rejects(() => s.add()!.action(), saved ? /200 of 250 cases saved/ : /did not save/);
    assert.deepEqual(counts(data), { log: saved, byWord: saved, states: saved, finish: 0, ready: 0, counted: saved });
    assert.equal(s.add()!.title, `Add ${n}: all on ACGME`, "the list and the answer are still there");
    refused.mock.restore();
    await s.add()!.action();
    const whole = { log: n, byWord: n, states: n, finish: 0, ready: 0, counted: n };
    assert.deepEqual(counts(data), whole);
    t.mock.reset();
    assert.deepEqual(counts((await open(t, disk)).data), whole, "after the next launch");
    t.mock.reset();
  }
});

test("S-353: a student is not asked, by the import or by the older log", async (t) => {
  const { data } = await open(t);
  await data.preferencesStore.update((p) => ({ ...p, role: "student" }));
  const s = importer(data);
  await s.read(FIVE);
  assert.deepEqual([s.question(), s.add()!.title, s.add()!.disabled], [undefined, "Add 5", false]);
  await s.add()!.action();
  assert.deepEqual([counts(data).log, counts(data).states], [5, 0]);
  await data.caseStore.update(() => older(1));
  const offer = olderLog(data);
  await offer.tap("Bring 1 older case in");
  assert.deepEqual([offer.question(), counts(data).log, counts(data).states], [undefined, 6, 0]);
});

const older = (n: number): CaseRecord[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `old-${i}`, month: `2026-0${i + 3}`, ageMonths: 480, asa: 2, emergency: false, procedure: `Older case ${i}`,
    techniques: ["general"], credits: [], note: "",
  }));

test("S-353: the older log asks in its own place, only after its button; Cancel and a refused write change nothing", async (t) => {
  for (const place of ["banner", "menu"]) {
    const { data } = await open(t);
    await data.caseStore.update(() => older(3));
    if (place === "menu") await data.preferencesStore.update((p) => ({ ...p, olderLogHidden: true }));
    const s = olderLog(data, place);
    assert.equal(s.question(), undefined);
    await s.tap("Bring 3 older cases in");
    assert.deepEqual([s.question()?.answer, s.titles()], ["", ["Bring 3 in", "Cancel"]], place);
    assert.equal(button(s.draw(), "Bring 3 in").disabled, true);
    assert.equal(counts(data).log, 0);
    s.question()!.onAnswer("Some");
    const rows = () => s.draw().filter((n) => n.type === "Check").map((n) => n.props);
    assert.deepEqual(rows().map((c) => [c.label, c.checked]), [["Older case 2", false], ["Older case 1", false], ["Older case 0", false]], "newest first");
    rows()[2].onPress();
    assert.deepEqual(s.titles(), ["Bring 3 in: 1 on ACGME, 2 not", "Cancel"]);
    await s.tap("Cancel");
    assert.deepEqual([s.question(), s.offer()], [undefined, "Bring 3 older cases in"]);
    await s.tap("Bring 3 older cases in");
    assert.equal(s.question()!.answer, "", "asked afresh");
    s.question()!.onAnswer("Yes, all");
    const change = t.mock.method(data.caseRecords, "change", async () => { throw new Error("2 of 3 cases saved."); });
    await press(s.draw(), "Bring 3 in: all on ACGME");
    await new Promise((r) => setImmediate(r));
    change.mock.restore();
    assert.ok(s.draw().some((n) => n.type === "Notice" && n.props.error), "said on screen");
    assert.deepEqual([counts(data).log, counts(data).states, s.question()!.answer], [0, 0, "Yes, all"]);
    await s.tap("Bring 3 in");
    assert.deepEqual([counts(data).log, counts(data).byWord], [3, 3]);
    t.mock.reset();
  }
});

test("S-353 (D-119): three older records: on ACGME by the resident's word or not, each still owes its site and attending", async (t) => {
  for (const [answer, pick, said, note] of [
    ["Yes, all", false, 3, "3 brought in, on ACGME by your word. All are under To finish."],
    ["No", false, 0, "3 brought in under To finish"],
    ["Some", true, 2, "3 brought in: 2 on ACGME by your word, 1 not. All are under To finish."],
  ] as const) {
    const { data } = await open(t);
    await data.caseStore.update(() => older(3));
    const s = olderLog(data);
    await s.tap("Bring 3 older cases in");
    s.question()!.onAnswer(answer);
    if (pick) for (const i of [0, 1]) s.draw().filter((n) => n.type === "Check")[i].props.onPress();
    await s.tap("Bring 3 in");
    const got = counts(data);
    assert.deepEqual([got.log, got.byWord, got.states, got.finish, got.ready], [3, said, said, 3, 0], answer);
    assert.deepEqual(s.draw().map(textIn), [note]);
    const { data: filing } = data.filingStore.snapshot();
    const names = data.acgmeCaseStore.snapshot().data.filter((c) => filing[c.caseId]).map((c) => c.procedure);
    if (pick) assert.deepEqual(names.sort(), ["Older case 1", "Older case 2"], "the ones switched on");
    t.mock.reset();
  }
});

test("S-353 (D-13, S-488): No never lifts the hold on an older case that may be on ACGME; Yes takes the resident's word", async (t) => {
  for (const [answer, status] of [["No", "held"], ["Some", "held"], ["Yes, all", "byWord"]] as const) {
    const { data } = await open(t);
    await data.caseStore.update(() => older(2));
    // The receipt of a case purged from Trash: any older case could be the one it was.
    await data.filingStore.update(() => ({ "G-SENT2": submitted }));
    await olderLog(data).bring(answer);
    const { data: filing } = data.filingStore.snapshot();
    for (const c of data.acgmeCaseStore.snapshot().data) {
      assert.equal(filing[c.caseId].status, status, answer);
      if (status === "held") assert.ok(isBroughtAgain(filing[c.caseId]));
    }
    assert.deepEqual(filing["G-SENT2"], submitted);
    t.mock.reset();
  }
});

test("S-353: Gas's own export: a label with a receipt keeps what the receipt says, unless the resident's word adds to it", async (t) => {
  const labels = ["G-AAAA2", "G-BBBB2", "G-CCCC2", "G-DDDD2"];
  const file = acgmeCasesCsv(labels.map((l, i) => row(l, `2026-12-0${i + 1}`)));
  const receipts = { [labels[0]]: heldBy, [labels[1]]: submitted, [labels[2]]: filed() };
  for (const [answer, want] of [["No", ["held", "submitted", "filed", undefined]], ["Yes, all", ["byWord", "submitted", "filed", "byWord"]]] as const) {
    const { data } = await open(t);
    await data.filingStore.update(() => receipts);
    const s = importer(data);
    await s.read(file);
    s.question()!.onAnswer(answer);
    await s.add()!.action();
    const { data: filing } = data.filingStore.snapshot();
    assert.deepEqual(labels.map((l) => filing[l]?.status), want);
    assert.equal(counts(data).ready, 0);
    t.mock.reset();
  }
});

test("S-353: over 400 generated imports, only an added row takes the word, No changes no receipt, and none is ever ready or filed", async () => {
  let seed = 353;
  const at = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const pick = <T,>(xs: readonly T[]) => xs[at(xs.length)];
  const states: (FilingState | undefined)[] = [undefined, undefined, { status: "ready" }, { status: "draft" }, heldBy, byWord, submitted, filed()];
  const LABELS = ["G-AAAA2", "G-BBBB2", "G-CCCC2", "G-DDDD2", "G-EEEE2", "G-FFFF2"];
  // Which older record a label came from, if any: the same in the log, in Trash and in the file.
  let from: Record<string, object> = {};
  const make = (l: string): AcgmeCase =>
    row(l, `2026-12-0${1 + at(9)}`, {
      ...pick([{}, {}, { attending: "" }, { site: "" }, { anesthesia: [] }]),
      ...from[l],
      ...pick([{}, { reconcile: [pick(["Imported from your case list: check the rest of the form", "Imported from your case list: confirm ASA and the rest", "Finish: Attending"])] }]),
    } as Partial<AcgmeCase>);
  const some = (n: number) => LABELS.filter(() => at(n) === 0);
  let took = 0, skipped = 0, held = 0;
  for (let n = 0; n < 400; n++) {
    const a = await launch(new Disk());
    from = Object.fromEntries(LABELS.map((l) => [l, pick([{}, { legacyId: `old-${at(3)}` }])]));
    const mine = some(3).map(make);
    const trash = some(4).filter((l) => !mine.some((c) => c.caseId === l)).map((l) => ({ case: make(l), deletedAt: NOW.toISOString() }));
    const filing = Object.fromEntries(LABELS.map((l) => [l, pick(states)]).filter(([, s]) => s)) as Record<string, FilingState>;
    await a.cases.change((l) => ({ next: { ...l, log: mine, trash, filing }, result: undefined }));
    const before = a.lists();
    const rows = some(2).map(make);
    const said = at(3) ? rows.filter(() => at(2)).map((r) => r.caseId) : [];
    const sent = (l: string) => ["submitted", "filed"].includes(before.filing[l]?.status);
    await addRows(a.cases, rows, sent, said);
    const now = a.lists();
    const added = now.log.filter((c) => !before.log.some((x) => x.caseId === c.caseId)).map((c) => c.caseId);
    for (const l of LABELS) {
      const [was, is] = [before.filing[l], now.filing[l]];
      const what = `${n} ${l}`;
      if (said.includes(l) && added.includes(l)) {
        took++;
        assert.equal(is?.status, sent(l) ? was.status : "byWord", what);
      } else {
        assert.ok(is?.status !== "byWord" || was?.status === "byWord", `${what} was not said to be on ACGME, or was skipped`);
        if (said.includes(l)) skipped++;
        // A hold stays for as long as the case is in the log.
        if (was?.status === "held" && now.log.some((c) => c.caseId === l)) {
          held++;
          assert.equal(is?.status, "held", what);
        }
      }
      if (isRead(is)) assert.deepEqual(is, was, what);
    }
    const ready = readyToFile(now.log, now.filing, undefined, DAY).map((c) => c.caseId);
    for (const l of said) if (added.includes(l)) assert.ok(!ready.includes(l), `${n} ${l}`);
    // On ACGME by word: to finish or counted, never both and never neither (an older record counts as it did, D-88).
    const counting = progressLog(now.log, { data: [], loaded: true, error: null }, { data: now.filing, loaded: true, error: null });
    for (const c of now.log.filter((x) => now.filing[x.caseId]?.status === "byWord" && !x.legacyId)) {
      const finish = logListsModel.toFinishCases([c], [], now.filing).length;
      assert.equal(finish + countedCases([], counting.filter((x) => x.caseId === c.caseId)).counted.length, 1, `${n} ${c.caseId}`);
    }
  }
  assert.ok(took > 150 && skipped > 30 && held > 30, `${took} ${skipped} ${held}`);
});

test("S-353: the filing screen of a whole case with only the import's note does not send it to To finish", async (t) => {
  for (const [more, owes] of [[{}, false], [{ attending: "" }, true]] as const) {
    const { data } = await open(t);
    const c = row("G-22222", "2026-12-01", { reconcile: ["Imported from your case list: check the rest of the form"], ...more });
    await data.acgmeCaseStore.update(() => [c]);
    await data.filingStore.update(() => ({ [c.caseId]: byWord }));
    const tree = screen("app/file/[id].tsx", data, {
      "expo-router": { useIsFocused: () => true, useRouter: () => ({ replace: () => {} }), useLocalSearchParams: () => ({ id: c.caseId }) },
      "features/filing/AcgmeTab": { __esModule: true, default: "AcgmeTab", webViewAvailable: () => true, ACGME_START: "https://apps.acgme.org/ads/" },
      "content/acgme/devSite": { acgmeHostMode: () => ({ kind: "live" }), mockListUrl: () => null },
      "features/AppLock": { lockedNow: () => false, useScreenCover: () => false },
      "features/filing/confirmForget": { NOT_ON_LIST: {}, browserConfirm: () => undefined, confirmForget: async () => false },
    }).draw();
    assert.equal(tree.some((n) => /stays under To finish/.test(textIn(n))), owes);
    assert.equal(!button(tree, "Edit this case").subtle, owes);
    t.mock.reset();
  }
});

test("S-353: the question's words, and what the button and the note say for one case", async (t) => {
  const { data } = await open(t);
  const ask = (n: number, answer = "") => screen("features/log/OnAcgmeQuestion.tsx", data).draw("OnAcgmeQuestion", { n, answer, onAnswer: () => {} });
  const choice = (n: number, answer?: string) => ask(n, answer).find((x) => x.type === "Choice")!.props;
  assert.deepEqual([choice(5).label, choice(5).options.map(choice(5).display), choice(5).value], ["Are these completely logged on ACGME?", ["Yes, all", "No", "Some"], ""]);
  assert.deepEqual([choice(1).label, choice(1).options.map(choice(1).display)], ["Is this completely logged on ACGME?", ["Yes", "No"]]);
  assert.equal(choice(1, "Some").options.length, 3, "an answer given is never hidden");
  assert.match(ask(5).map(textIn).join(" "), /Gas has not checked ACGME/);
  const { addedNote, answeredTitle } = await import("../content/acgme/onAcgme");
  assert.deepEqual(
    [answeredTitle("Add 40", "Some", 40, 25), answeredTitle("Add 1", "Yes, all", 1, 1), answeredTitle("Add 1", "No", 1, 0)],
    ["Add 40: 25 on ACGME, 15 not", "Add 1: on ACGME", "Add 1: not on ACGME"],
  );
  const one = row("G-22222", "2026-12-01", { attending: "" });
  assert.equal(addedNote([one], { [one.caseId]: byWord }, [one.caseId], "added"), "1 added, on ACGME by your word. It is under To finish.");
  assert.equal(addedNote([one], { [one.caseId]: filed() }, [], "added"), "1 added. Gas already had 1 marked as sent to ACGME or on it.");
  assert.equal(addedNote([one], { [one.caseId]: byWord }, [], "added"), "1 added. Gas already had 1 marked as sent to ACGME or on it. It is under To finish.");
});

test("S-353 (D-13): the note puts in the resident's mouth only what this answer said", async (t) => {
  const labels = ["G-AAAA2", "G-BBBB2", "G-CCCC2", "G-DDDD2"];
  const had = " Gas already had 3 marked as sent to ACGME or on it.";
  for (const [answer, on, title, note] of [
    ["No", [], "Add 4: none on ACGME", `4 added.${had} 1 is under To finish.`],
    ["Yes, all", [], "Add 4: all on ACGME", "4 added: 2 on ACGME by your word. Gas already had 2 marked as sent to ACGME or on it."],
    ["Some", [3], "Add 4: 1 on ACGME, 3 not", `4 added: 1 on ACGME by your word.${had}`],
  ] as const) {
    const { data } = await open(t);
    // Receipts with no case, as when Trash was emptied after 30 days.
    await data.filingStore.update(() => ({ [labels[0]]: submitted, [labels[1]]: filed(), [labels[2]]: byWord }));
    const s = importer(data);
    await s.read(acgmeCasesCsv(labels.map((l, i) => row(l, `2026-12-0${i + 1}`))));
    s.question()!.onAnswer(answer);
    for (const i of on) s.onAcgme()[i].onPress();
    assert.equal(s.add()!.title, title);
    await s.add()!.action();
    assert.equal(s.note(), note, answer);
    t.mock.reset();
  }
});

test("S-353, S-516: the question says which cases already in Gas it is about too, and No leaves them for filing", async (t) => {
  const { data } = await open(t);
  const words = (s: ReturnType<typeof importer>) => screen("features/log/OnAcgmeQuestion.tsx", data).draw("OnAcgmeQuestion", s.question()!).map(textIn).join(" ");
  const about = /already in Gas/;
  await data.acgmeCaseStore.update(() => [row("G-MNEE2", "2026-12-01", { procedure: "Hernia repair", site: "Main OR", attending: "Attending B" })]);
  const s = importer(data);
  await s.read([HEAD, line(1, "Hernia repair"), line(2, "Lap chole"), line(2, "Lap chole")].join("\n"));
  assert.match(words(s), /This is about the 1 to add and 1 already in Gas, under Ready to file\. No leaves it there\./);
  // Added as another patient it is one of those to add; the repeated line is never one already in Gas.
  s.another()[0].onPress();
  assert.doesNotMatch(words(s), about);
  s.another()[0].onPress();
  s.question()!.onAnswer("No");
  await s.add()!.action();
  assert.deepEqual([counts(data).ready, counts(data).byWord], [1, 0], "the case that was here is as it was");
  // Gas's own list: one in the log, one in Trash, one new.
  await data.trashStore.update(() => [{ case: row("G-TRSH2", "2026-12-03"), deletedAt: NOW.toISOString() }]);
  await s.read(acgmeCasesCsv([row("G-MNEE2", "2026-12-01"), row("G-TRSH2", "2026-12-03"), row("G-NEWW2", "2026-12-04")]));
  assert.match(words(s), /about the 1 to add and 1 already in Gas, under Ready to file\./);
  s.question()!.onAnswer("Yes, all");
  await s.add()!.action();
  assert.deepEqual([counts(data).ready, counts(data).byWord], [0, 2], "Yes is about both; the one in Trash is no part of it");
  assert.equal(data.filingStore.snapshot().data["G-TRSH2"], undefined);
  await s.read(FIVE.split("\n").filter((x) => !/Hernia|chole/.test(x)).join("\n"));
  assert.doesNotMatch(words(s), about);
});

test("S-353: a missing site is named before the tap", async (t) => {
  const { data } = await open(t);
  await data.acgmeCaseStore.update(() => [row("G-22222", "2026-11-02", { site: "Old site" })]);
  const s = importer(data);
  await s.read([HEAD, line(1, "Hernia repair"), line(2, "Lap chole", "Attending B", "")].join("\n"));
  const missing = () => s.draw().filter((n) => n.type === "Card" && /site to set/.test(textIn(n))).length;
  s.question()!.onAnswer("No");
  assert.equal(missing(), 0, "No keeps the last case's site");
  s.question()!.onAnswer("Yes, all");
  assert.equal(missing(), 1);
});

test("S-353: the note after bringing cases in or adding a list is what is true now, and goes when the screen is left", async (t) => {
  for (const from of ["older", "list"]) {
    const { data } = await open(t);
    let leave = () => {};
    const router = { "expo-router": { useFocusEffect: (f: () => () => void) => void (leave = f()) } };
    let note: () => string;
    if (from === "older") {
      await data.caseStore.update(() => older(3));
      const s = olderLog(data, "banner", router);
      await s.bring("Yes, all");
      note = () => s.draw().map(textIn).join(" ");
      assert.equal(note(), "3 brought in, on ACGME by your word. All are under To finish.");
    } else {
      const s = importer(data, router);
      await s.read([HEAD, line(1, "Hernia repair", ""), line(2, "Lap chole", ""), line(3, "Knee scope", "")].join("\n"));
      s.question()!.onAnswer("Yes, all");
      await s.add()!.action();
      note = s.note;
      assert.equal(note(), "3 added, on ACGME by your word. All are under To finish.");
    }
    const done = from === "older" ? "3 brought in" : "3 added";
    const finish = (n: number) => data.acgmeCaseStore.update((v) => v.map((c, i) => (i < n ? { ...c, site: "Main OR", attending: "Attending B" } : c)));
    await finish(1);
    assert.equal(note(), `${done}, on ACGME by your word. 2 are under To finish.`);
    await finish(3);
    assert.equal(note(), `${done}, on ACGME by your word.`);
    leave();
    assert.equal(note(), "");
    t.mock.reset();
  }
});

test("S-654: Yes, all, a partial save, then No identifies the lines that kept their ACGME mark", async (t) => {
  const { data, disk } = await open(t);
  const s = importer(data);
  const rows = Array.from({ length: 103 }, (_, i) => line(1 + (i % 9), `Synthetic case ${i}`));
  await s.read([HEAD, ...rows].join("\n"));
  s.question()!.onAnswer("Yes, all");
  const save = AsyncStorage.multiSet;
  let writes = 0;
  const refused = t.mock.method(AsyncStorage, "multiSet", async (pairs: [string, string][]) => {
    if (writes++ === 1) throw new Error("full");
    return save(pairs);
  });
  await assert.rejects(() => s.add()!.action(), /100 of 103 cases saved/);
  refused.mock.restore();
  assert.equal(counts(data).byWord, 100);
  s.question()!.onAnswer("No");
  await s.add()!.action();
  const after = counts(data);
  assert.deepEqual([after.log, after.byWord, after.states], [103, 100, 100]);
  assert.match(s.note(), /Lines 2–101 remain marked on ACGME by your word\./);
  assert.doesNotMatch(s.note(), /Synthetic case|Placeholder|00987/);
  t.mock.reset();
  assert.deepEqual(counts((await open(t, disk)).data), after);
});

test("S-654: retry line numbers are unique and skip gaps in the original list", async () => {
  const { earlierMarks } = await import("../content/acgme/onAcgme");
  assert.equal(earlierMarks([]), "");
  assert.equal(earlierMarks([10, 2, 4, 5, 4]), "Lines 2, 4–5, 10 remain marked on ACGME by your word.");
});
