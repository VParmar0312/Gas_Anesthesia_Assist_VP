/**
 * S-252, S-253, S-254 (unit s5-c): what a kill during logging or filing leaves behind. Synthetic cases only.
 * - S-254: a submitted case reopens ACGME on the case list, by the rules the entry form's path already passes.
 * - S-253: a submitted case stands unfolded on the Log tab, one tap from its confirmation, never in Ready to file.
 * - S-252: a log write that landed without the case page's marker is finished once, at the next launch.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../services/store";
import { casesOver } from "../services/caseChange";
import { finishLogged, finishLoggedOnce, saveToLog } from "../services/workspaceLog";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { isTrash, type Trashed } from "../content/acgme/trash";
import { startUrl } from "../content/acgme/learnedSite";
import { firstAddress, hostModeFor, mockListUrl, requestAction } from "../content/acgme/devSite";
import { liveSite } from "../content/acgme/fillScript";
import { readyToFile } from "../content/acgme/batch";
import { submitAllQueue } from "../content/acgme/filingRun";
import type { FilingState } from "../content/acgme/filingStatus";
import { isAcgmeCases } from "../content/acgme/quickLog";
import type { AcgmeCase, ProcedureCase } from "../content/acgme/caseModel";
import { isGasCases, newCase, type GasCase } from "../content/caseWorkspace";
import { relabel } from "../content/logFlow";
import { loggedCard, openTarget, WAITING, waitingCard, waitingCases } from "../features/log/logListsModel";
import { PATHS } from "./mock-acgme/pages";
import { fileText } from "./helpers/source";

const flat = (p: string) => fileText(p).replace(/\s+/g, " ");
const START = "https://apps.acgme.org/ads/";
const MOCK = "http://127.0.0.1:8137";
const isLive = (u: string) => /^https:\/\/([a-z.]+\.)?acgme\.org\//.test(u);
const now = new Date("2026-12-13T12:00:00Z");
const later = new Date("2026-12-13T13:00:00Z");

const complete: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2026-12-12",
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const sentAt = (): FilingState => ({
  status: "submitted",
  submittedAt: now.toISOString(),
  awaitingReply: true,
  caseDate: "2026-12-12",
  mapVersion: 1,
  fingerprint: "00000000",
});

/* S-254 */

test("S-254: the learned case list opens by the same rules as the entry form; every path refused there is refused here", () => {
  const list = (listPath?: string) => startUrl({ listPath }, START, liveSite, "list");
  assert.equal(list("/ads/CaseLogs/List"), "https://apps.acgme.org/ads/CaseLogs/List");
  for (const bad of [
    undefined,
    "",
    "/",
    "/ads/SignIn",
    "/ads/Account/Login",
    "/ads/Profile",
    "ads/x",
    "@evil.example/x",
    "/ads/List?x=1",
    "/ads/List#x",
    "/ads/../x",
    "https://evil.example/x",
  ]) {
    assert.equal(list(bad), START, `list ${bad}`);
    assert.equal(startUrl({ entryPath: bad }, START, liveSite), START, `entry ${bad}`);
  }
  // The two pages never stand in for each other, and an open case starts on the form as before.
  const both = { entryPath: "/ads/CaseLogs/Entry", listPath: "/ads/CaseLogs/List" };
  assert.equal(startUrl(both, START), "https://apps.acgme.org/ads/CaseLogs/Entry");
  assert.equal(startUrl({ entryPath: both.entryPath }, "", liveSite, "list"), "", "no list known");
});

test("S-254: the development mock has a list address too; only that exact address is taken instead of its entry form", () => {
  const mock = hostModeFor(true, MOCK);
  assert.equal(mockListUrl(mock), `${MOCK}${PATHS.list}`);
  assert.equal(mockListUrl({ kind: "live" }), null);
  assert.equal(mockListUrl({ kind: "off" }), null);
  const first = firstAddress(mock, mockListUrl(mock)!, isLive, START);
  assert.equal(first, `${MOCK}${PATHS.list}`);
  assert.equal(requestAction(first, mock, isLive), "load");
  for (const other of [
    `https://apps.acgme.org${PATHS.list}`,
    `http://localhost:8137${PATHS.list}`,
    `${MOCK}${PATHS.signIn}`,
    undefined,
  ])
    assert.equal(firstAddress(mock, other, isLive, START), `${MOCK}${PATHS.entry}`, String(other));
  // A release build never opens a mock address.
  assert.equal(firstAddress({ kind: "live" }, `${MOCK}${PATHS.list}`, isLive, START), START);
});

test("S-254: a submitted case starts on the list; Check again opens it from another page, only after a page has loaded", () => {
  const src = flat("app/file/[id].tsx");
  assert.match(src, /const listUrl = mockListUrl\(hostMode\) \?\? startUrl\(known, "", base, "list"\);/);
  assert.match(
    src,
    /start=\{ \(flow\.step === "submitted" && listUrl\) \|\| startUrl\(known, ACGME_START, base\) \}/,
  );
  // One button, not two. While Submit's own page load runs, leaving the page could cut the submission off, so it waits.
  assert.equal(src.match(/title=\{checkTitle\}/g)?.length, 1);
  // S-238: a submitted case always reads "Check again"; only a held case nothing was checked for reads otherwise.
  assert.match(src, /const checkTitle = flow\.held && !flow\.missed && !flow\.seen \? "Check my ACGME list" : "Check again";/);
  assert.equal(src.match(/"Check again"/g)?.length, 1);
  assert.match(src, /title=\{checkTitle\} [^>]*?disabled=\{!onList && !\(listUrl && pageLoaded\)\}/);
  assert.match(src, /onPress=\{\(\) => \(onList \? checkList\(\) : openList\(\)\)\}/);
  // S-324: on the list itself the tap reads the page, and opens it afresh only when it shows what it showed before.
  assert.match(src, /const checkList = \(\) => \{ checking\.current = true; run\(onPageLoaded\(ctx, flow, url\)\); \};/);
  assert.match(src, /if \(same && pageLoaded && listUrl\) \{ setUrl\(""\); return openList\(\); \}/);
  assert.match(src, /setPageLoaded\(false\); setTapped\(true\);/, "a new Submit waits for its own page");
  assert.match(src, /if \(flow\.step === "submitted"\) setPageLoaded\(true\);/);
  // Opening the list is a page load only: it injects nothing and records nothing.
  const open = src.slice(src.indexOf("const openList ="), src.indexOf("const path = candidatePath"));
  assert.match(open, /^const openList = \(\) => \{ setPageLoaded\(false\); setTabKey\(\(k\) => k \+ 1\); \};/);
});

/* S-253 */

test("S-253: Confirm on ACGME holds submitted cases only, oldest first, and never one from Ready to file", () => {
  const rows = ["G-AAAAA", "G-BBBBB", "G-CCCCC", "G-DDDDD", "G-EEEEE", "G-FFFFF"].map(
    (caseId, i): AcgmeCase => ({ ...complete, caseId, date: `2026-12-${String(12 - i).padStart(2, "0")}` }),
  );
  const filed = { acgmeCaseNumber: "1", filedAt: now.toISOString(), mapVersion: 1, fingerprint: "x" };
  const states: Record<string, FilingState> = {
    "G-AAAAA": sentAt(),
    "G-BBBBB": { status: "filed", ...filed },
    "G-CCCCC": { status: "changed", ...filed },
    "G-DDDDD": sentAt(),
    "G-EEEEE": { status: "ready" },
  };
  const waiting = waitingCases(rows, states);
  assert.deepEqual(waiting.map((c) => c.caseId), ["G-DDDDD", "G-AAAAA"]);
  const ready = readyToFile(rows, states, undefined, "2026-12-13").map((c) => c.caseId);
  assert.deepEqual(ready, ["G-FFFFF", "G-EEEEE"]);
  assert.ok(!submitAllQueue("G-EEEEE", ready).some((id) => waiting.some((c) => c.caseId === id)));
  assert.deepEqual(waitingCases([{ ...rows[0], sample: true }], states), [], "never the welcome sample");
  assert.deepEqual(waitingCases(rows, {}), []);
  // The card is the Logged list's own, and its tap goes to the filing screen.
  assert.equal(loggedCard(waiting[0], "submitted", false, true).next, "confirm on ACGME");
  assert.deepEqual(openTarget(waiting[0], { status: "submitted" }, true, true), { to: "file" });
});

test("S-253: the Log tab draws them unfolded beside Ready to file, for a resident, once the receipts are known", () => {
  assert.equal(WAITING, "Confirm on ACGME");
  // C2.R (S-863 item 16), table procedure: was the string alone; at large text its count keeps the word before it.
  assert.match(flat("features/log/LogLists.tsx"), /<Txt bold>\{keepCount\(`\$\{WAITING\} \(\$\{waiting\.length\}\)`\)\}<\/Txt>/);
  // The whole facts line shows and the case ID that ends it stays on one line (word joiners around its hyphen).
  const plain = loggedCard(complete, "submitted", false, true);
  // The heading says what to do; the card says the case was sent, so it is not entered twice.
  assert.deepEqual(waitingCard(complete), { ...plain, next: "check that ACGME received it", facts: [...plain.facts.slice(0, -1), "G\u2060-\u20607K3Q9"] });
  const lists = flat("features/log/LogLists.tsx");
  assert.match(lists, /cases=\{waiting\} card=\{waitingCard\} wrap onOpen/);
  assert.match(lists, /<Card key=\{c\.caseId\} c=\{card\(c\)\} wrap=\{wrap\}/);
  assert.match(lists, /next=\{c\.next\} wrap=\{wrap\} onPress/);
  const list = flat("features/CaseList.tsx");
  assert.match(
    list,
    /const waiting = acgme && filing\.loaded && !filing\.error \? waitingCases\(cases\.data, filing\.data\) : \[\];/,
  );
  assert.match(list, /<WaitingList waiting=\{waiting\} onOpen=\{\(c\) => router\.push\(`\/file\/\$\{c\.caseId\}`\)\} \/>/);
  assert.ok(list.indexOf("<WaitingList") < list.indexOf("<ReadyList"));
  assert.ok(list.indexOf("<ReadyList") < list.indexOf("title={cases.loaded && !cases.error ? `Logged ("), "above the fold row");
});

/* S-252 */

/** A phone's storage that outlives the app: `fail` closes the app at the first write to a key. */
function phone(cases: GasCase[]) {
  const disk = new Map<string, string>([["work", JSON.stringify({ version: 1, data: cases })]]);
  const writes: string[] = [];
  let refused = "";
  let closed = false;
  const kv = {
    getItem: async (k: string) => disk.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      closed ||= !!refused && k === refused;
      if (closed) throw Error("killed");
      writes.push(k);
      disk.set(k, v);
    },
  };
  return {
    writes,
    fail: (key: string) => {
      refused = key;
      closed = false;
    },
    open: () => {
      const work = new Store<GasCase[]>(kv, "work", [], isGasCases);
      const log = new Store<AcgmeCase[]>(kv, "log", [], isAcgmeCases);
      const trash = new Store<Trashed[]>(kv, "trash", [], isTrash);
      return { work, log, trash, cases: casesOver({ pages: work, log, trash }) };
    },
  };
}
const gas = (id: string, patch: Partial<ProcedureCase> = {}) =>
  newCase(id, { ...complete, ...patch } as AcgmeCase, "manual", "x", now);

/** Killed after the log write, before the case page's marker. */
async function killedBetween(cases: GasCase[], ids: string[]) {
  const p = phone(cases);
  const app = p.open();
  p.fail("work");
  await assert.rejects(saveToLog(app.cases, ids, now, "ready"));
  p.fail("");
  p.writes.length = 0;
  return p;
}

test("S-252: killed between the log and the marker, the next launch marks the case logged with one write and no new row", async () => {
  const p = await killedBetween([gas("case-1"), gas("case-2", { caseId: "G-8M4R2" })], ["case-1"]);
  const app = p.open();
  finishLoggedOnce(app.cases, () => later);
  await app.work.load();
  assert.equal(app.work.snapshot().data[0].loggedAt, undefined, "nothing before the log is loaded");
  await app.log.load();
  await new Promise((r) => setImmediate(r));
  await app.cases.change((v) => ({ next: v, result: undefined })); // waits for the queued write
  const [one, two] = app.work.snapshot().data;
  assert.equal(one.loggedAt, later.toISOString());
  assert.match(one.history.at(-1)!.added, /^logged/);
  assert.equal(two.loggedAt, undefined, "a case not in the log stays open");
  assert.deepEqual(app.log.snapshot().data.map((r) => r.caseId), ["G-7K3Q9"]);
  assert.ok(!p.writes.some((k) => k.startsWith("log")), "the log is never written");
});

test("S-252: a case deleted from the log or given a new label is left alone, and nothing to finish writes nothing", async () => {
  // Deleted, then restored to the log with the marker lost: the page says it was removed, so it is not finished.
  const p = phone([gas("case-1")]);
  let app = p.open();
  await Promise.all([app.work.load(), app.log.load(), app.trash.load()]);
  await saveToLog(app.cases, ["case-1"], now, "ready");
  await deleteLogged(app.cases, app.log.snapshot().data[0], later);
  p.fail("work");
  await assert.rejects(restoreLogged(app.cases, app.trash.snapshot().data[0], later));
  p.fail("");
  app = p.open();
  await Promise.all([app.work.load(), app.log.load()]);
  assert.equal(app.log.snapshot().data.length, 1);
  p.writes.length = 0;
  await finishLogged(app.cases, later);
  assert.equal(app.work.snapshot().data[0].loggedAt, undefined);
  assert.deepEqual(p.writes, []);

  // Relabelled after the kill: its label is no longer the one in the log.
  const q = await killedBetween([gas("case-1")], ["case-1"]);
  const next = q.open();
  await Promise.all([next.work.load(), next.log.load()]);
  await next.work.update((v) => v.map((c) => relabel(c, ["G-7K3Q9"], later, () => 0.4)));
  q.writes.length = 0;
  await finishLogged(next.cases, later);
  assert.equal(next.work.snapshot().data[0].loggedAt, undefined);
  assert.deepEqual(q.writes, []);
});

test("S-252: a case already logged or filed keeps its times, and an unreadable log finishes nothing", async () => {
  const p = phone([
    { ...gas("a"), loggedAt: now.toISOString() },
    { ...gas("b", { caseId: "G-8M4R2" }), filedAt: now.toISOString() },
  ]);
  const app = p.open();
  await app.log.update(() => [complete, { ...complete, caseId: "G-8M4R2" }]);
  await app.work.load();
  const before = app.work.snapshot().data;
  p.writes.length = 0;
  await finishLogged(app.cases, later);
  assert.deepEqual(app.work.snapshot().data, before);
  assert.deepEqual(p.writes, []);

  // A page not logged, so there is something to mark.
  const open = phone([gas("c")]);
  const work = open.open().work;
  const broken = new Store<AcgmeCase[]>(
    { getItem: async () => "{not json", setItem: async () => assert.fail("written") },
    "log",
    [],
    isAcgmeCases,
  );
  const cases = casesOver({ pages: work, log: broken });
  finishLoggedOnce(cases, () => later);
  await Promise.all([work.load(), broken.load()]);
  await new Promise((r) => setImmediate(r));
  await cases.change((v) => ({ next: v, result: undefined })); // waits for the queued write
  assert.ok(broken.snapshot().error);
  assert.deepEqual(open.writes, []);
});

test("S-252: the app finishes markers once, at launch, and the filing receipts are not part of it", () => {
  const layout = flat("app/_layout.tsx");
  assert.equal(layout.match(/finishLoggedOnce\(caseRecords\)/g)?.length, 1);
  assert.doesNotMatch(fileText("services/workspaceLog.ts"), /filingStore|FilingState/);
});
