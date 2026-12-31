/**
 * S-351 (D-13, D-119, ADR-001 §6): a case on ACGME by the resident's word is never offered for filing, never shown as
 * filed, and counts once it is complete. S-470: the Progress line sends a case to To finish only when To finish holds
 * it. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { canFileNow, readyToFile, requiredReviews } from "../content/acgme/batch";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { fieldMap } from "../content/acgme/fieldmap";
import { startFlow } from "../content/acgme/filingFlow";
import { filingReminder } from "../content/acgme/filingReminder";
import { submitAllQueue } from "../content/acgme/filingRun";
import * as filingStatus from "../content/acgme/filingStatus";
import type { FilingEvent, FilingState } from "../content/acgme/filingStatus";
import { displayStatus } from "../content/caseNow";
import { countedCases, notCountedLine, notCountedYet, progressLog } from "../content/cases";
import { confirmAsks, type GasCase } from "../content/caseWorkspace";
import { finishedNote, relabel } from "../content/logFlow";
import { notFiled } from "../content/weeklyReview";
import { readBackup, withReceipts, workspaceJson } from "../content/workspaceBackup";
import { caseSubtitle, statusWord } from "../features/case/caseStatus";
import { loggedCaseCard } from "../features/case/orCaseCards";
import { heldCases, loggedCard, offersEdit, toFinishCases } from "../features/log/logListsModel";
import { casesOver, VALID, type Cases } from "../services/caseChange";
import * as attempts from "../services/filingAttempt";
import { receiveFilings, resetFilings, type FilingStores } from "../services/filingRestore";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, addRows, editCaseFields } from "../services/workspaceLog";
import { Store, type KeyValue } from "../services/store";
import { byWord, filed, heldBy, launch, NOW, OLD_KEYS, oldPhone, page, row, submitted } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores, button, press, screen, textIn } from "./helpers/screen";
import { fileText } from "./helpers/source";

const DAY = "2026-12-22";
const LINE = "On ACGME, by your word";
type States = Record<string, FilingState>;
const { nextFiling } = filingStatus;
const changed = { ...filed(), status: "changed" } as FilingState;
const imported = { ...filed(), fingerprint: "imported" } as FilingState;
const states: Record<string, FilingState | undefined> = {
  none: undefined, draft: { status: "draft" }, ready: { status: "ready" }, held: heldBy, byWord, submitted, filed: filed(), changed, imported,
};
const read = <T,>(data: T) => ({ data, loaded: true, error: null });

test("S-351: every state and event: the resident's word is taken only before a submission, and only their own answer undoes it", () => {
  const word = { type: "saidOnAcgme", at: "t" } as FilingEvent;
  const said = { status: "byWord", saidAt: "t" };
  for (const [name, s] of Object.entries(states)) {
    if (!s) continue;
    const next = nextFiling(s, word);
    if (["draft", "ready", "held"].includes(name)) assert.deepEqual(next, said, name);
    else assert.equal(next, s, `${name} stays as it is`);
  }
  for (const e of [
    { type: "saved", complete: true, fingerprint: "a" },
    { type: "saved", complete: false, fingerprint: "b" },
    { type: "submitted", at: "t", mapVersion: 1, fingerprint: "a" },
    { type: "listRead", at: "t", found: "M-7", mapVersion: 1 },
    { type: "listRead", at: "t", found: null, mapVersion: 1 },
    word,
  ] as FilingEvent[])
    assert.equal(nextFiling(byWord, e), byWord, e.type);
  for (const complete of [true, false])
    assert.deepEqual(nextFiling(byWord, { type: "saidNotOnAcgme", complete }), { status: complete ? "ready" : "draft" });
});

/** Every state on every kind of row, with and without a case page. */
const KINDS: Record<string, Partial<AcgmeCase>> = {
  complete: {},
  "no site": { site: "" },
  "no attending": { attending: "" },
  "no site or attending": { site: "", attending: "" },
  "no technique": { anesthesia: [] },
  "a label that is not Gas's": { caseId: "case7" },
  "open questions": {},
  "to finish later": { reconcile: ["Finish: ASA class"] },
  "read from the ACGME list": { site: "", attending: "", anesthesia: [], reconcile: ["Imported from your ACGME list (case M-1): confirm the rest"] },
  "dated later": { date: "2027-01-05" },
  "dated later, no attending": { date: "2027-01-05", attending: "" },
};
const phones = Object.entries(states).flatMap(([state, s]) =>
  Object.entries(KINDS).flatMap(([kind, more]) =>
    [false, true]
      .filter((paged) => paged || kind !== "open questions")
      .map((paged) => {
        const c = row("G-22222", "2026-12-01", more);
        // What a row's note asks for is an open question on its page.
        const asks = kind === "open questions" || c.reconcile ? { asks: confirmAsks(["asa", "ageBand"]) } : {};
        const pages: GasCase[] = paged ? [{ ...page("p1", c.caseId, true, c.date), draft: { ...c, reconcile: undefined }, ...asks }] : [];
        const filing: States = s ? { [c.caseId]: s } : {};
        const counting = progressLog([c], read(pages), read(filing));
        return {
          what: `${state}, ${kind}${paged ? ", with a page" : ""}`,
          state, c, pages, filing, counting,
          whole: kind === "complete" || kind === "dated later",
          reviews: requiredReviews(pages),
          finish: toFinishCases([c], pages, filing).length,
          counted: countedCases([], counting).counted.length,
        };
      }),
  ),
);

test("S-351: a case on ACGME by the resident's word is in no filing list; it is in To finish or it counts, never both (D-119)", () => {
  const mine = phones.filter((p) => p.state === "byWord");
  assert.equal(mine.length, 21);
  for (const { what, c, pages, filing, reviews, finish, counted, whole } of mine) {
    const ready = readyToFile([c], filing, reviews, DAY);
    assert.equal(ready.length, 0, `Ready to file and the badge: ${what}`);
    assert.ok(!submitAllQueue("G-33333", ready.map((x) => x.caseId)).includes(c.caseId), `Submit all: ${what}`);
    assert.equal(canFileNow(c, filing, reviews, DAY), false, `File now: ${what}`);
    assert.equal(filingReminder([c], filing, reviews, DAY), null, `the reminder: ${what}`);
    assert.equal(notFiled([c], filing, reviews, DAY).total, 0, `Not filed: ${what}`);
    assert.equal(heldCases([c], filing, reviews, DAY).length, 0, `Check your ACGME list first: ${what}`);
    assert.deepEqual([finish, counted], whole ? [0, 1] : [1, 0], `To finish, Progress: ${what}`);
    // Never green, and never the word Filed.
    const card = loggedCard(c, "byWord", reviews.has(c.caseId), true, DAY);
    assert.equal(card.stage, whole ? "planned" : reviews.has(c.caseId) ? "preparing" : "toFinish", what);
    if (whole) assert.deepEqual([card.next, card.standing], [LINE, true], what);
    if (whole) assert.equal(offersEdit(c, { status: "byWord" }, true, true), true, `Edit is offered: ${what}`);
    for (const p of pages) {
      const word = statusWord(p, "byWord", DAY);
      assert.equal(word, whole ? LINE : "Done · fields owed", what);
      assert.equal(displayStatus(p, "byWord"), whole ? "byWord" : "done", what);
      if (whole) assert.ok(caseSubtitle(p, "byWord").includes(` · ${LINE}`), what);
      assert.equal(loggedCaseCard(p, displayStatus(p, "byWord"), word, []).stage, "planned", what);
    }
  }
  // Only the three sent states can look filed or waiting to be read back.
  for (const p of phones) if (loggedCard(p.c, p.filing[p.c.caseId]?.status, false, true, DAY).stage === "filed") assert.match(p.what, /^(filed|imported),/);
  assert.equal(finishedNote("G-22222", "Attending A", LINE), `Finished G-22222: Attending A. ${LINE}.`);
});

test("S-470: every case the waiting line sends to To finish is there; one sent to ACGME is named apart", async () => {
  let sent = 0;
  for (const p of phones) {
    const n = notCountedYet(p.counting);
    if (n.count) assert.equal(p.finish, 1, p.what);
    const line = notCountedLine(n);
    assert.equal(line.includes("under To finish"), n.count === 1, p.what);
    assert.equal(line === "", p.counted === 1, `every case left out is named: ${p.what}`);
    if (!line.includes("sent to ACGME")) continue;
    sent++;
    // Nothing in Gas edits a sent case without its page, so the line ends there; its page can still add the detail.
    assert.doesNotMatch(line, /yet/, p.what);
    assert.equal(/and cannot add (one|them)\.$/.test(line), !p.pages.length, p.what);
    assert.match(p.what, /^(submitted|filed|changed|imported),/);
    assert.equal(p.finish, 0, p.what);
  }
  assert.equal(sent, 4 * 7 * 2, "four sent states, seven kinds that owe a field, with and without a page");
  const log = [row("G-22222", DAY, { attending: "" }), row("G-33333", DAY, { site: "" }), row("G-44444", DAY, { attending: "" })];
  const line = (filing: States, pages: GasCase[] = []) => notCountedLine(notCountedYet(progressLog(log, read(pages), read(filing))));
  assert.equal(
    line({ "G-22222": imported }),
    "2 saved cases don't count yet: they need a site or an attending. Finish them under To finish. 1 case sent to ACGME is not counted here: Gas lacks an attending for it and cannot add one.",
  );
  assert.equal(
    line({ "G-22222": imported, "G-33333": submitted, "G-44444": changed }),
    "3 cases sent to ACGME are not counted here: Gas lacks a site or an attending for them and cannot add one.",
  );
  // One of them has a page that can still add it, so the line does not say Gas cannot.
  assert.equal(
    line({ "G-22222": imported, "G-33333": submitted, "G-44444": changed }, [page("p1", "G-22222")]),
    "3 cases sent to ACGME are not counted here: Gas lacks a site or an attending for them.",
  );
  // And its page does add it.
  const a = await launch(new Disk());
  const c = log[0];
  await a.cases.change((l) => ({ next: { ...l, log: [c], pages: [{ ...page("p1", c.caseId), draft: c }], filing: { [c.caseId]: filed() } }, result: undefined }));
  await editCaseFields(a.cases, "p1", (x) => ({ ...x, draft: { ...x.draft, attending: "Attending B" } }), ["attending"], () => true);
  assert.equal(notCountedLine(notCountedYet(progressLog(a.lists().log, read(a.lists().pages), read(a.lists().filing)))), "");
});

const LABELS = ["G-22222", "G-33333", "G-44444"];
const three: States = Object.fromEntries(LABELS.map((l) => [l, byWord]));
const storesOf = (a: Awaited<ReturnType<typeof launch>>): FilingStores => ({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash });
const readyOn = (a: Awaited<ReturnType<typeof launch>>) => {
  const l = a.lists();
  return readyToFile(l.log, l.filing, requiredReviews(l.pages), DAY).length;
};

test("S-351: the word survives backup and restore, delete and Restore; a reset leaves it to be checked; none is ever ready", async () => {
  const pages = LABELS.map((l, i) => page(`p${i}`, l));
  const log = pages.map((p) => p.draft as AcgmeCase);
  for (const json of [workspaceJson(pages, [], [], NOW), acgmeCasesJson(log, NOW)]) {
    const a = await launch(new Disk());
    const b = readBackup(withReceipts(json, three));
    assert.deepEqual(b.filings, three);
    assert.equal(await receiveFilings(storesOf(a), b, NOW), 0, "none to check on the list");
    if (b.kind === "acgme") await addRows(a.cases, b.cases);
    else await addPages(a.cases, b.cases);
    assert.deepEqual(a.lists().filing, three);
    if (b.kind === "acgme") assert.equal(a.lists().log.length, 3);
    assert.equal(readyOn(a), 0);
    // A second restore of an older file that knows nothing changes nothing.
    await receiveFilings(storesOf(a), readBackup(json), NOW);
    assert.deepEqual(a.lists().filing, three);
  }
  const a = await launch(new Disk());
  await a.cases.change((l) => ({ next: { ...l, pages, log, filing: three }, result: undefined }));
  await deleteLogged(a.cases, a.lists().log[0], NOW, () => false);
  assert.equal(a.lists().log.length, 2);
  await restoreLogged(a.cases, a.lists().trash[0], NOW);
  assert.equal(a.lists().log.length, 3);
  assert.deepEqual((await launch(a.disk)).lists().filing, three);
  assert.equal(readyOn(a), 0);
  await resetFilings(storesOf(a), NOW);
  assert.ok(LABELS.every((l) => a.lists().filing[l].status === "held"));
  assert.equal(readyOn(a), 0);
});

/** The four old stores, for a phone whose cases could not be moved. */
async function oldStores(have: Parameters<typeof oldPhone>[0]): Promise<{ cases: Cases; filing: () => States; log: () => AcgmeCase[] }> {
  const kv: KeyValue = new IosStorage(await oldPhone(have));
  const s = {
    pages: new Store(kv, OLD_KEYS.pages, [], VALID.pages),
    log: new Store(kv, OLD_KEYS.log, [], VALID.log),
    trash: new Store(kv, OLD_KEYS.trash, [], VALID.trash),
    filing: new Store(kv, OLD_KEYS.filing, {}, VALID.filing),
  };
  const cases = casesOver(s);
  await cases.load();
  return { cases, filing: () => s.filing.snapshot().data, log: () => s.log.snapshot().data };
}

test("S-520: a receipt with the time its form was left and one from before are kept as they are, through backup, restore, delete and restart, on both back ends", async () => {
  const said = nextFiling({ status: "held", heldAt: "2026-12-20T09:00:00.000Z", from: "form" }, { type: "saidOnAcgme", at: NOW.toISOString() });
  const found = nextFiling({ status: "held", heldAt: "2026-12-20T09:00:00.000Z", from: "form" }, { type: "listRead", at: NOW.toISOString(), found: "M-2", mapVersion: 1, asFound: "aaaaaaaa" });
  assert.deepEqual([said, found].map(filingStatus.leftAt), ["2026-12-20T09:00:00.000Z", "2026-12-20T09:00:00.000Z"]);
  for (const kinds of [[said, found, byWord], [byWord, imported, filed()]] as FilingState[][]) {
    const states: States = Object.fromEntries(LABELS.map((l, i) => [l, kinds[i]]));
    const pages = LABELS.map((l, i) => page(`p${i}`, l));
    const log = pages.map((p) => p.draft as AcgmeCase);
    const b = readBackup(withReceipts(acgmeCasesJson(log, NOW), states));
    assert.deepEqual(b.filings, states);
    const a = await launch(new Disk());
    await receiveFilings(storesOf(a), b, NOW);
    if (b.kind === "acgme") await addRows(a.cases, b.cases);
    assert.deepEqual(a.lists().filing, states);
    await deleteLogged(a.cases, a.lists().log.find((c) => c.caseId === LABELS[0])!, NOW, () => false);
    await restoreLogged(a.cases, a.lists().trash[0], NOW);
    assert.deepEqual((await launch(a.disk)).lists().filing, states);
    assert.deepEqual((await oldStores({ pages, log, trash: [], filing: states })).filing(), states);
  }
  assert.equal(filingStatus.isFilingStates({ a: { ...said, leftAt: 5 } }), false);
  assert.equal(filingStatus.isFilingStates({ a: { ...found, leftAt: 5 } }), false);
});

test("S-351: a new Gas label takes the word with it, on the case records and on the old stores", async () => {
  const p = page("p1", "case7");
  const have = { pages: [p], log: [p.draft as AcgmeCase], filing: { case7: byWord } };
  const a = await launch(new Disk());
  await a.cases.change((l) => ({ next: { ...l, ...have }, result: undefined }));
  const old = await oldStores(have);
  for (const [name, cases, filing, log] of [
    ["records", a.cases, () => a.lists().filing, () => a.lists().log],
    ["old stores", old.cases, old.filing, old.log],
  ] as const) {
    await editCaseFields(cases, "p1", (c) => relabel(c, ["case7"], NOW, () => 0.4), ["caseId"]);
    const [r] = log();
    assert.match(r.caseId, /^G-/, name);
    assert.deepEqual(filing()[r.caseId], byWord, name);
    assert.deepEqual(filing().case7, byWord, `${name}: a copy in Trash can carry the old label`);
    assert.equal(readyToFile(log(), filing(), undefined, DAY).length, 0, name);
  }
  const again = await launch(a.disk);
  assert.deepEqual(again.lists().filing[again.lists().log[0].caseId], byWord, "after the next launch");
});

test("S-351: a tap on Submit sends nothing, and the word never overwrites a submission", async () => {
  const a = await launch(new Disk());
  const set = (s: FilingState | undefined) => a.filing.update((): States => (s ? { "G-22222": s } : {}));
  await set(byWord);
  const card = { ready: true, mapVersion: 1, reviewed: [], rows: [{ id: "caseDate", onPage: "2026-12-01" }, { id: "caseId", onPage: "G-22222" }] };
  const tap = await attempts.recordTap(a.filing, "G-22222", card as never, NOW, () => true, () => assert.fail("sent"));
  assert.equal(tap, "pending");
  assert.deepEqual(a.lists().filing["G-22222"], byWord);
  for (const [name, s] of Object.entries(states)) {
    await set(s);
    await attempts.sayOnAcgme(a.cases, "G-22222", NOW);
    assert.deepEqual(a.lists().filing["G-22222"], filingStatus.isSent(s) ? s : byWord, name);
  }
  assert.deepEqual(startFlow(byWord), { step: "submitted", held: true }, "no form is ever opened for it");
});

/** The app on this phone, and its filing screen for one case. `yes`: the answer to "Did you check your ACGME list?". */
async function filingScreen(t: Parameters<typeof appStores>[0], c: AcgmeCase, state?: FilingState, native = true) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.acgmeCaseStore.update(() => [c]);
  if (state) await data.filingStore.update(() => ({ [c.caseId]: state }));
  await data.acgmeSiteStore.update(() => ({ listPath: "/ads/List" }));
  const asked = { times: 0, yes: false };
  const went: string[] = [];
  const s = screen("app/file/[id].tsx", data, {
    "expo-router": { useIsFocused: () => true, useRouter: () => ({ replace: (to: string) => went.push(to) }), useLocalSearchParams: () => ({ id: c.caseId }) },
    "features/filing/AcgmeTab": { __esModule: true, default: "AcgmeTab", webViewAvailable: () => native, ACGME_START: "https://apps.acgme.org/ads/" },
    "content/acgme/devSite": { acgmeHostMode: () => ({ kind: "live" }), mockListUrl: () => null },
    "features/AppLock": { lockedNow: () => false, useScreenCover: () => false },
    "features/filing/confirmForget": { NOT_ON_LIST: {}, browserConfirm: () => undefined, confirmForget: async () => (asked.times++, asked.yes) },
  });
  return { draw: () => s.draw(), asked, went, state: () => data.filingStore.snapshot().data[c.caseId]?.status };
}
const titles = (tree: ReturnType<Awaited<ReturnType<typeof filingScreen>>["draw"]>) => tree.map((n) => n.props.title).filter(Boolean);
const drawn = (tree: Parameters<typeof titles>[0], type: string) => tree.filter((n) => n.type === type);

test("S-351: Already on ACGME on a ready and on a held case; the case's own screen then opens no ACGME page and has the way back", async (t) => {
  for (const [name, c, state, native] of [
    ["ready", row("G-22222"), undefined, true],
    ["ready, no iPhone app", row("G-22222"), undefined, false],
    ["missing an attending", row("G-22222", "2026-12-01", { attending: "" }), { status: "draft" }, true],
    ["held", row("G-22222"), heldBy, true],
    ["held, no iPhone app", row("G-22222"), heldBy, false],
  ] as [string, AcgmeCase, FilingState | undefined, boolean][]) {
    const f = await filingScreen(t, c, state, native);
    assert.equal(drawn(f.draw(), "AcgmeTab").length, native ? 1 : 0, name);
    assert.equal(button(f.draw(), "Already on ACGME").subtle, true, name);
    if (state === heldBy) assert.ok(titles(f.draw()).includes("Not on ACGME"), name);
    await press(f.draw(), "Already on ACGME");
    assert.equal(f.state(), "byWord", name);
    const tree = f.draw();
    assert.deepEqual([drawn(tree, "AcgmeTab").length, drawn(tree, "CopyFields").length, drawn(tree, "MatchCardView").length], [0, 0, 0], name);
    assert.deepEqual(titles(tree), ["File to ACGME", "Edit this case", "Not on ACGME after all"], name);
    assert.ok(drawn(tree, "Card").every((n) => n.props.tone === undefined), `never green: ${name}`);
    assert.ok(tree.some((n) => textIn(n) === LINE), name);
    // The step the case needs is the one filled button; a complete case has two quiet ones.
    assert.deepEqual(["Edit this case", "Not on ACGME after all"].map((x) => !!button(tree, x).subtle), [!!c.attending, true], name);
    assert.equal(tree.some((n) => /^Gas still needs: Attending\. It stays under To finish until then\.$/.test(textIn(n))), !c.attending, name);
    // Gas read no list, so it asks; Cancel keeps the word.
    await press(tree, "Not on ACGME after all");
    assert.deepEqual([f.asked.times, f.state(), f.went], [1, "byWord", []], name);
    f.asked.yes = true;
    await press(f.draw(), "Not on ACGME after all");
    assert.deepEqual([f.state(), f.went], [c.attending ? "ready" : "draft", ["/log"]], name);
    t.mock.reset();
  }
  const later = await filingScreen(t, row("G-22222", "2027-01-05"), byWord);
  assert.ok(titles(later.draw()).includes("Not on ACGME after all"), "a later date does not hide the way back");
  t.mock.reset();
  // A sent case has neither way.
  for (const s of [submitted, filed(), changed]) {
    const f = await filingScreen(t, row("G-22222"), s);
    assert.ok(!titles(f.draw()).some((x) => /Already on ACGME|Not on ACGME/.test(x)), s.status);
    t.mock.reset();
  }
});

test("S-351: details to confirm are the filled step too", async (t) => {
  const f = await filingScreen(t, row("G-22222", "2026-12-01", { reconcile: ["Finish: ASA class"] }), byWord);
  const tree = f.draw();
  assert.ok(tree.some((n) => textIn(n) === "It still has details to confirm. It stays under To finish until then."));
  assert.equal(!!button(tree, "Edit this case").subtle, false);
});

test("S-351: a list page read before the resident's word never lets the way back skip its question", async (t) => {
  const { caseIdColumn, caseNumberColumn, dateColumn } = fieldMap.list;
  const without: Record<string, string>[] = [{ [caseIdColumn]: "G-33333", [caseNumberColumn]: "M-7", [dateColumn!]: "11/02/2026" }];
  const otherDate = [{ [caseIdColumn]: "G-22222", [caseNumberColumn]: "M-7", [dateColumn!]: "11/02/2026" }];
  for (const [name, reads] of [["missed", [without]], ["seen", [otherDate]], ["missed, then seen", [without, otherDate]]] as const) {
    const f = await filingScreen(t, row("G-22222"), heldBy);
    const tab = () => drawn(f.draw(), "AcgmeTab")[0].props;
    let script = "";
    tab().ref.current = { inject: (x: string) => void (script = x) };
    for (const cells of reads) {
      tab().onLoaded("https://apps.acgme.org/ads/List");
      const gasNonce = /gasNonce: "(\w+)"/.exec(script)![1];
      tab().onMessage(JSON.stringify({ type: "list", mapVersion: fieldMap.version, tableFound: true, incomplete: false, rows: cells.map((x) => ({ caseNumber: "M-7", cells: x })), gasNonce }));
    }
    // The page was read: the note says so, and "Not on ACGME" is offered only while no page showed the label.
    assert.ok(f.draw().some((n) => /^(G-22222 is not on this page|Your list shows G-22222)/.test(textIn(n))), name);
    assert.equal(titles(f.draw()).includes("Not on ACGME"), name === "missed", name);
    await press(f.draw(), "Already on ACGME");
    await press(f.draw(), "Not on ACGME after all");
    assert.deepEqual([f.asked.times, f.state(), f.went], [1, "byWord", []], name);
    f.asked.yes = true;
    await press(f.draw(), "Not on ACGME after all");
    assert.deepEqual([f.asked.times, f.state(), f.went], [2, "ready", ["/log"]], name);
    t.mock.reset();
  }
});

test("S-351: a write the phone refuses leaves the case as it was", async (t) => {
  const f = await filingScreen(t, row("G-22222"));
  t.mock.method(AsyncStorage, "setItem", async () => { throw new Error("full"); });
  await assert.rejects(async () => press(f.draw(), "Already on ACGME"));
  assert.equal(f.state(), undefined);
  assert.ok(titles(f.draw()).includes("Already on ACGME"));
});

test("S-351: the case page says it is on ACGME by the resident's word, with what is owed, and never ready to file", async (t) => {
  for (const [more, says] of [
    [{}, `In your case log. ${LINE}.`],
    [{ date: "2099-01-05" }, `In your case log. ${LINE}.`],
    [{ attending: "" }, `In your case log; attending still owed. ${LINE}.`],
    [{ caseId: "case7" }, `In your case log. ${LINE}. To finish it, make a new Gas label (G- and five characters).`],
  ] as [Partial<AcgmeCase>, string][]) {
    const { data } = appStores(t, new Disk());
    await Promise.all(data.allStores.map(({ store }) => store.load()));
    const draft = row("G-22222", "2026-12-01", more);
    const c = { ...page("p1", draft.caseId), draft };
    await data.workspaceStore.update(() => [c]);
    await data.acgmeCaseStore.update(() => [draft]);
    await data.filingStore.update(() => ({ [draft.caseId]: byWord }));
    const tree = screen("features/case/FinishCase.tsx", data).draw("FinishCase", { c, open: false, setOpen: () => {}, setMessage: () => {} });
    assert.deepEqual(drawn(tree, "Txt").map(textIn), [says]);
    t.mock.reset();
  }
});

test("S-351: no file but filingStatus.ts writes its own list of filing statuses", () => {
  // The case's own status words, and the one line file-screen.test.ts pins for D-13 (read-back is never cut off).
  const KNOWN = [
    `app/file/[id].tsx: ["submitted", "filed", "changed"]`,
    `content/caseWorkspace.ts: ["planned", "prepared", "done", "ready", "filed"]`,
    `features/case/caseStatus.ts: shown === "ready" || shown === "held"`,
  ];
  const S = `"(?:draft|ready|held|byWord|submitted|filed|changed)"`;
  const compared = `[\\w.?\\[\\]()]+\\s*[!=]==\\s*${S}`;
  const lists = [
    new RegExp(`\\[[^\\[\\]]*${S}\\s*,\\s*${S}[^\\[\\]]*\\]`, "g"),
    new RegExp(`${compared}(?:\\s*(?:&&|\\|\\|)\\s*\\(?\\s*${compared})+`, "g"),
  ];
  const listsIn = (src: string) => {
    const code = src.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, " ");
    // A filing screen's `step` is where the screen is, not a status.
    return lists.flatMap((re) => code.match(re) ?? []).filter((m) => !/\.step\b/.test(m)).map((m) => m.replace(/\s+/g, " ").replace(/^\(+/, ""));
  };
  assert.equal(listsIn(`const sent = ["filed", "submitted"].includes(s);`).length, 1);
  assert.equal(listsIn(`if (s?.status === "filed" ||\n s?.status === "changed") return;`).length, 1);
  const files = ["app", "components", "content", "features", "services", "utils"].flatMap((d) =>
    (readdirSync(d, { recursive: true }) as string[]).map((f) => `${d}/${f}`).filter((f) => /\.tsx?$/.test(f) && f !== "content/acgme/filingStatus.ts"),
  );
  assert.ok(files.length > 300);
  assert.deepEqual(files.flatMap((f) => listsIn(fileText(f)).map((m) => `${f}: ${m}`)).sort(), KNOWN);
});
