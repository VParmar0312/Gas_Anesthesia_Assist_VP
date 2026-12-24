/** S-655 (D-13): a case Gas pressed once is never in Submit all again, whatever happens in between. Synthetic cases only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { applyFilingEvents, mayBeOffered, moreAdvanced, nextFiling, wasPressed, type FilingState } from "../content/acgme/filingStatus";
import { heldAgain, holdTwins } from "../content/acgme/migrate";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { restoredCase, unreadCase, type CaseLists } from "../content/storedCase";
import { fullBackupJson, readBackup, readBackupFile, withReceipts, workspaceJson } from "../content/workspaceBackup";
import { settleTap, type Attempt } from "../services/filingAttempt";
import { previousFilings, receiveFilings, receiveGone, resetFilings } from "../services/filingRestore";
import { addRows, finishLogged } from "../services/workspaceLog";
import { byWord, filed, heldBy, launch, NOW, oldPhone, page, row, submitted } from "./helpers/cases";

const ID = "G-7K3Q9";
const TWIN = "G-AAAA2";
const pressed: FilingState = { status: "ready", pressed: true };
const heldPressed = { ...heldBy, pressed: true } as FilingState;
const wordPressed = { ...byWord, pressed: true } as FilingState;
const older = row(ID, "2026-12-01", { legacyId: "old-1" });
const not = { type: "saidNotOnAcgme", complete: true } as const;
type States = Record<string, FilingState>;
type Phone = Awaited<ReturnType<typeof launch>>;
const phone = async (filing: States, log: AcgmeCase[] = [older], more: Partial<CaseLists> = {}) => launch(await oldPhone({ log, filing, ...more }));
const stores = (p: Phone) => ({ filing: p.filing, log: p.log, workspace: p.pages, trash: p.trash });
const of = (p: Phone) => p.filing.snapshot().data[ID];
/** What Submit all would press without its own tap: ready, and not marked. */
const loose = (s: FilingState | undefined) => mayBeOffered(nextFiling(s ?? { status: "ready" }, not)) && !wasPressed(nextFiling(s ?? { status: "ready" }, not));
const plans = (filing: States) => withReceipts(workspaceJson([page("p1", ID)], [], [], NOW), filing);
const log = (filing: States) => withReceipts(acgmeCasesJson([older], NOW), filing);
const rest = { olderCases: [], templates: [], rotations: [], targets: {}, board: [], siri: [], settings: {}, gone: {} } as never;
const restore = async (p: Phone, text: string) => {
  for (const b of readBackupFile(text).parts) {
    await receiveFilings(stores(p), b, NOW);
    if (b.kind === "acgme") await addRows(p.cases, b.cases);
  }
};

for (const [name, before] of [["ready", pressed], ["held", heldPressed], ["on ACGME by word", wordPressed], ["submitted", submitted]] as [string, FilingState][]) {
  test(`S-655: ${name} once pressed: each backup keeps it on another phone`, async () => {
    const files = { log: log({ [ID]: before }), full: fullBackupJson(log({ [ID]: before }), plans({ [ID]: before }), rest, NOW) };
    for (const [file, text] of Object.entries(files)) {
      const p = await phone({}, []);
      await restore(p, text);
      const s = of(p);
      assert.ok(s && !mayBeOffered(s), file);
      assert.ok(!loose(s), `${file}: ${JSON.stringify(s)}`);
    }
  });
  test(`S-655: ${name} once pressed: a reset keeps it`, async () => {
    const p = await phone({ [ID]: before });
    await resetFilings(stores(p), NOW);
    assert.equal(of(p).status, "held");
    assert.ok(!loose(of(p)), JSON.stringify(of(p)));
  });
}

test("S-655: an older backup, a twin of the older log, a receipt of a deleted case and a page with no entry keep it", async () => {
  // A backup from when the resident had said it was on ACGME.
  const a = await phone({ [ID]: pressed });
  await restore(a, log({ [ID]: byWord }));
  assert.deepEqual(of(a), { ...byWord, pressed: true });
  // This phone held it from an earlier backup; the newer one knows of the press.
  const b = await phone({ [ID]: heldBy });
  await restore(b, log({ [ID]: pressed }));
  assert.ok(!loose(of(b)), JSON.stringify(of(b)));
  // Another copy of the same older case may be on ACGME.
  const lists = { log: [older], trash: [], pages: [], filing: { [ID]: pressed, [TWIN]: submitted } } as CaseLists;
  assert.ok(!loose(holdTwins(lists, [{ ...older, caseId: TWIN }], NOW)[ID]));
  const d = await phone({ [ID]: pressed });
  await receiveGone(stores(d), { [TWIN]: submitted }, NOW);
  assert.equal(of(d).status, "held");
  assert.ok(!loose(of(d)));
  const e = await phone({ [ID]: pressed }, [], { pages: [page("p1", ID)] });
  await finishLogged(e.cases, NOW);
  assert.equal(of(e).status, "held");
  assert.ok(!loose(of(e)));
});

test("S-655: every order of up to five things that can happen to a case pressed once leaves it out of Submit all, and never stuck", async () => {
  const at = NOW.toISOString();
  const olds: FilingState[] = [{ status: "draft" }, { status: "ready" }, pressed, heldBy, heldPressed, byWord, submitted];
  const unread = (s: FilingState): FilingState => {
    const rec = { version: 1, log: { at: 0, value: older }, filing: { [ID]: s } };
    return restoredCase(unreadCase(1, "damaged", JSON.stringify(rec)), NOW).filing![ID];
  };
  const steps: [string, (s: FilingState) => FilingState][] = [
    ...(["saidNotOnAcgme", "saidNeverArrived", "saved"] as const).flatMap((type) =>
      [true, false].map((complete): [string, (s: FilingState) => FilingState] => [`${type} ${complete}`, (s) => applyFilingEvents(s, [{ type, complete, fingerprint: "z" } as never])]),
    ),
    ["saidOnAcgme", (s) => nextFiling(s, { type: "saidOnAcgme", at })],
    ["leftForm", (s) => nextFiling(s, { type: "leftForm", at })],
    ["not found", (s) => nextFiling(s, { type: "listRead", at, found: null, mapVersion: 1 })],
    ["unread", unread],
    ["twin", (s) => holdTwins({ log: [older], trash: [], pages: [], filing: { [ID]: s, [TWIN]: submitted } } as CaseLists, [{ ...older, caseId: TWIN }], NOW)[ID]],
    ...olds.map((o, i): [string, (s: FilingState) => FilingState] => [`backup ${i}`, (s) => moreAdvanced(s, o)]),
  ];
  const seen = new Map<string, string>();
  const key = (s: FilingState) => JSON.stringify(Object.entries(s).sort());
  let edge: { s: FilingState; path: string }[] = [submitted, pressed].map((s) => ({ s, path: s.status }));
  edge.forEach(({ s, path }) => seen.set(key(s), path));
  for (let depth = 0; depth < 5; depth++) {
    const next: typeof edge = [];
    for (const { s, path } of edge)
      for (const [name, f] of steps) {
        const to = f(s);
        const way = `${path} > ${name}`;
        if (to.status === "submitted" || to.status === "filed" ? false : !wasPressed(to)) assert.fail(`${way}: ${JSON.stringify(to)}`);
        if (seen.has(key(to))) continue;
        seen.set(key(to), way);
        next.push({ s: to, path: way });
      }
    edge = next;
  }
  assert.equal(edge.length, 0, "every state was reached");
  // Nothing is stuck: from each state the resident gets back to one their own Submit sends.
  for (const text of seen.keys()) {
    let s = Object.fromEntries(JSON.parse(text)) as FilingState;
    s = nextFiling(nextFiling(nextFiling(s, { type: "saidNeverArrived", complete: true }), not), { type: "saved", complete: true, fingerprint: "z" });
    assert.equal(nextFiling(s, { type: "submitted", at, mapVersion: 1, fingerprint: "a" }).status, "submitted", text);
  }
  // A press that was stopped leaves the state before it.
  for (const reply of [{ type: "cancelledBeforeDispatch" }, { type: "submitStopped", differs: [], reason: "changed" }, { type: "submitStopped", differs: [], reason: "button" }] as Parameters<typeof settleTap>[2][]) {
    const receipt = { ...submitted } as Attempt["receipt"];
    const p = await phone({ [ID]: receipt });
    await settleTap(p.filing, { id: ID, receipt: of(p) as Attempt["receipt"], previous: pressed }, reply);
    assert.ok(!loose(of(p)), JSON.stringify(reply));
  }
});

test("S-655: receipts as earlier builds stored them still read, and a case never pressed takes no mark", async () => {
  const old: States = { [ID]: heldBy, "G-AAAA3": byWord, "G-AAAA4": submitted, "G-AAAA5": filed(), "G-AAAA6": { status: "ready" }, "G-AAAA7": { status: "draft" } };
  const p = await phone(old, Object.keys(old).map((id) => row(id)));
  assert.deepEqual(p.filing.snapshot().data, old);
  const q = await phone({}, []);
  await restore(q, log({ [ID]: { status: "ready" } }));
  assert.deepEqual(nextFiling(of(q), not), { status: "ready" });
  assert.deepEqual(readBackup(log({ [ID]: { status: "ready" } })).filings, {});
  assert.equal(wasPressed(heldAgain([row("G-AAAA8")], { log: [row(ID)], trash: [], pages: [], filing: { [ID]: submitted } } as CaseLists, NOW)["G-AAAA8"]), false);
});

test("S-655: with the record unreadable, Restore previous and a reset keep what the copy before it knows of a press", async () => {
  const { Store } = await import("../services/store");
  const { isFilingStates } = await import("../content/acgme/filingStatus");
  for (const [before, does] of [[pressed, previousFilings], [heldPressed, previousFilings], [pressed, resetFilings], [submitted, resetFilings]] as const) {
    const p = await phone({}, [older]);
    const disk = new Map([["filing", "damaged"], ["filing:previous", JSON.stringify({ version: 1, data: { [ID]: before } })]]);
    const filing = new Store<States>({ getItem: async (k) => disk.get(k) ?? null, setItem: async (k, v) => void disk.set(k, v) }, "filing", {}, isFilingStates);
    await does({ ...stores(p), filing }, NOW);
    const s = filing.snapshot().data[ID];
    assert.equal(s.status, "held");
    assert.ok(!loose(s), JSON.stringify([before, s]));
  }
});

test("S-655: a full backup of a phone where the case was held after a press, then deleted, tells this phone, where it is, of the press", async () => {
  for (const mine of [undefined, { status: "ready" }, heldBy] as (FilingState | undefined)[]) {
    const p = await phone(mine ? { [ID]: mine } : {});
    await receiveGone(stores(p), { [ID]: heldPressed }, NOW);
    assert.ok(wasPressed(of(p)) && !loose(of(p)), JSON.stringify([mine, of(p)]));
    assert.equal(of(p).status, mine?.status ?? "ready", "and of nothing else");
    // One held there but never pressed says nothing here.
    const q = await phone(mine ? { [ID]: mine } : {});
    await receiveGone(stores(q), { [ID]: heldBy }, NOW);
    assert.deepEqual(of(q), mine);
  }
});
