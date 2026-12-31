/**
 * S-360: "Use ACGME's spelling" on the filing screen's own code and the mock host. The words come from what the resident
 * chose on ACGME's form; one tap writes the case, and Submit still waits for its own. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { currentFilings } from "../../content/acgme/currentFilings";
import { intendedValues } from "../../content/acgme/fieldmap";
import { fingerprint, type FilingState } from "../../content/acgme/filingStatus";
import type { MatchRow } from "../../content/acgme/matchCard";
import type { Offer } from "../../content/acgme/spelling";
import * as caseLine from "../../features/log/caseLine";
import * as logListsModel from "../../features/log/logListsModel";
import * as receiptModel from "../../features/log/receiptModel";
import * as tally from "../../features/log/tally";
import * as toFinish from "../../features/log/toFinish";
import { byWord, filed, heldBy, oldPhone, page as casePage, row as caseRow, submitted } from "../helpers/cases";
import { DAY, phone, until } from "../helpers/filingPhone";
import { screen } from "../helpers/screen";
import { otherLists } from "../mock-acgme/server";
import { PATHS } from "../mock-acgme/pages";

const [ID, SECOND, THIRD] = ["G-7K3Q9", "G-AAAA2", "G-BBBB3"];
type Phone = Awaited<ReturnType<typeof phone>>;
type Tab = ReturnType<Phone["file"]>;
const LINE = { vascularAccess: ["Arterial line"] };
const settle = () => new Promise((r) => setTimeout(r, 250));

/** The browser reads quick keys as one word. */
const quiet = () => new Promise((r) => setTimeout(r, 1200));

/** A phone whose cases have Gas's words, and a form with ACGME's. */
async function other(t: Parameters<typeof phone>[0], ids: string[], options: Parameters<typeof phone>[2] = {}, more: object = LINE) {
  const p = await phone(t, ids, { lists: otherLists, ...options });
  await p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, ...more })));
  await p.data.acgmeSpellingStore.load();
  return p;
}
const open = async (p: Phone, id = ID, params: object = {}) => {
  const f = p.file(id, params);
  await f.mount();
  if (f.page().url().endsWith(PATHS.signIn)) await f.signIn();
  else f.loaded();
  await until("a card", () => f.card());
  return f;
};
const row = (f: Tab, id: string) => f.card().card.rows.find((r: MatchRow) => r.id === id) as MatchRow;
const offers = (f: Tab) => (f.card().card.rows as MatchRow[]).flatMap((r) => (r.offer ? [r.id] : []));
const next = async (f: Tab, act: () => unknown) => {
  const { card } = f.card();
  await act();
  await until("a new card", () => f.card() && f.card().card !== card);
};
const readAgain = (f: Tab) => next(f, () => f.card().onReadAgain());
const take = (f: Tab, id: string) => next(f, () => f.card().onSpelling(row(f, id).offer as Offer));
const logged = (p: Phone, id = ID) => p.data.acgmeCaseStore.snapshot().data.find((c) => c.caseId === id)! as unknown as Record<string, unknown>;
const pairs = (p: Phone) => p.data.acgmeSpellingStore.snapshot().data;
/** The resident answers all three on the page, and Gas reads it. */
const answer = async (f: Tab) => {
  await f.pick("Site", 1);
  await f.pick("Attending", 1);
  await f.page().getByLabel("Access A").check();
  await readAgain(f);
};
const learn = async (f: Tab) => {
  await answer(f);
  for (const id of ["site", "attending", "vascularAccess"]) await take(f, id);
};
const said = (f: Tab) => f.card().replaced.map((r: { gas: string[]; acgme: string[] }) => [r.gas.join(), r.acgme.join()]);
const TAUGHT = [["Main OR", "Main Operating Room"], ["Attending A", "A, Attending"], ["Arterial line", "Access A"]];
/** The list read after Gas's Submit files the case. */
const readList = async (p: Phone, f: Tab, id: string) => {
  await f.page().waitForURL(`**${PATHS.list}`);
  assert.equal(p.status(id)?.status, "submitted", "not filed before the list is read");
  f.loaded();
  await until("filed", () => p.status(id)?.status === "filed");
};

test("S-360: site, attending and a line word differ: Submit is shut until each name is chosen there and taken here; then one Submit, filed from the list", async (t) => {
  const p = await other(t, [ID]);
  const f = await open(p);
  assert.deepEqual([f.card().card.ready, offers(f)], [false, []], "nothing chosen, nothing offered");
  await answer(f);
  assert.deepEqual([f.card().card.ready, offers(f).sort()], [false, ["attending", "site", "vascularAccess"]], "chosen on the page alone is no match");
  for (const [i, id] of ["site", "attending", "vascularAccess"].entries()) {
    // S-329: the resident's own tick settles the line word; its spelling can still be taken.
    const line = id === "vascularAccess";
    assert.equal(f.card().card.ready, line);
    assert.equal(row(f, id).status, line ? "match" : "check");
    await take(f, id);
    assert.equal(row(f, id).status, "match");
    assert.equal(pairs(p).length, i + 1);
  }
  await settle();
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined], "the taps submit nothing and change no status");
  const { card } = f.card();
  assert.equal(card.ready, true);
  for (const v of intendedValues(logged(p) as never)) assert.deepEqual(card.rows.find((r: MatchRow) => r.id === v.id)?.onPage ?? null, v.value, v.id);
  assert.deepEqual(said(f), TAUGHT);
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  await readList(p, f, ID);
  assert.deepEqual([p.mock.entries[0].values.Site, p.mock.entries[0].values["Specialized vascular access"], p.mock.entries[0].values["Case ID"]], ["Main Operating Room", ["Access A"], ID]);
  const receipt = p.status()!;
  assert.equal("fingerprint" in receipt && receipt.fingerprint, fingerprint(intendedValues(logged(p) as never)));
  const log = p.data.acgmeCaseStore.snapshot().data;
  assert.equal(currentFilings(log, p.data.filingStore.snapshot().data)[ID].status, "filed", "not changed since filing");
  assert.equal(p.mock.submits, 1);
});

test("S-360: the next case takes the remembered words before its first fill, says so, and waits for Submit", async (t) => {
  const p = await other(t, [ID, SECOND]);
  await learn(await open(p));
  const g = await open(p, SECOND);
  assert.equal(g.card().card.ready, true);
  assert.deepEqual(said(g), TAUGHT);
  const fills = g.ran.filter((x) => x.includes('"action"'));
  assert.equal(fills.length, 1, "the form is filled once, with the words the case then has");
  assert.ok(fills[0].includes("Main Operating Room") && !fills[0].includes('"Main OR"'));
  assert.deepEqual([logged(p, SECOND).site, logged(p, SECOND).attending, logged(p, SECOND).vascularAccess], ["Main Operating Room", "A, Attending", ["Access A"]]);
  await settle();
  assert.deepEqual([p.mock.submits, p.status(SECOND)], [0, undefined]);
  // Opened again in this session, the line is still there.
  assert.deepEqual(said(await open(p, SECOND)), TAUGHT);
});

test("S-360, D-72: Submit all stops once at each case whose word was replaced, and the resident's Submit sends it", async (t) => {
  const p = await other(t, [ID, SECOND, THIRD]);
  const f = await open(p);
  await learn(f);
  f.card().onSubmitAll();
  f.said();
  await until("the first is sent", () => p.mock.submits === 1);
  await readList(p, f, ID);
  await until("the second opens", () => (f.said(), p.replaced.length));
  const carried = Object.fromEntries(new URL(p.replaced[0], p.mock.url).searchParams);
  assert.ok(carried.run, "as part of Submit all");
  const g = await open(p, SECOND, carried);
  await g.ready();
  await settle();
  g.said();
  assert.match(g.said(), new RegExp(`Submit all stopped at ${SECOND}: ACGME's spelling took the place of a word on it\\. Check it below, then tap Submit in Gas\\. 1 of 3 filed\\.`));
  assert.equal(p.mock.submits, 1);
  await readAgain(g);
  await settle();
  g.said();
  assert.equal(p.mock.submits, 1, "reading again restarts nothing");
  // Submit all from here: this case was seen, so it goes; the next one stops it again.
  g.card().onSubmitAll();
  g.said();
  await until("the second is sent", () => p.mock.submits === 2);
  await readList(p, g, SECOND);
  await until("the third opens", () => (g.said(), p.replaced.length === 2));
  const h = await open(p, THIRD, Object.fromEntries(new URL(p.replaced[1], p.mock.url).searchParams));
  await h.ready();
  await settle();
  h.said();
  assert.match(h.said(), new RegExp(`Submit all stopped at ${THIRD}:`));
  assert.equal(p.mock.submits, 2);
});

test("S-360: a tap on a case where Submit all stopped does not start it again", async (t) => {
  const p = await other(t, [ID, SECOND, THIRD]);
  await p.data.acgmeCaseStore.update((l) => l.map((c) => (c.caseId === ID ? { ...c, site: "Main Operating Room", attending: "A, Attending", vascularAccess: ["Access A"] } as typeof c : c)));
  const f = await open(p);
  f.card().onSubmitAll();
  f.said();
  await until("the first is sent", () => p.mock.submits === 1);
  await readList(p, f, ID);
  await until("the second opens", () => (f.said(), p.replaced.length));
  const g = await open(p, SECOND, Object.fromEntries(new URL(p.replaced[0], p.mock.url).searchParams));
  g.said();
  assert.match(g.said(), new RegExp(`Submit all stopped at ${SECOND}: set or check the fields`));
  assert.ok(g.titles().includes("Edit this case"), "the way on that the card names is there");
  await learn(g);
  g.said();
  await settle();
  g.said();
  assert.deepEqual([g.card().card.ready, p.mock.submits], [true, 1]);
  void g.card().onSubmit();
  await until("sent", () => p.mock.submits === 2);
  await readList(p, g, SECOND);
  await until("the third opens", () => (g.said(), p.replaced.length === 2));
  await new Promise((r) => setTimeout(r, 1500));
  g.said();
  assert.deepEqual([p.replaced.length, p.mock.submits], [2, 2], "opened once");
});

test("S-360: a remembered word the form no longer has stops the card, and the case keeps its own", async (t) => {
  let gone = false;
  const p = await other(t, [ID, SECOND], { form: (h) => (gone ? h.replace(">Main Operating Room<", ">Operating Pavilion<") : h) });
  await learn(await open(p));
  gone = true;
  const g = await open(p, SECOND);
  assert.deepEqual([g.card().card.ready, row(g, "site").status, row(g, "attending").status], [false, "set", "match"]);
  assert.equal(row(g, "site").why, "Not offered on the form: Main OR");
  assert.equal(logged(p, SECOND).site, "Main OR");
  await g.card().onSubmit();
  await settle();
  assert.equal(p.mock.submits, 0);
});

test("S-360: a word the page chose or ticked by itself is never offered; the resident's own choice of it is", async (t) => {
  const p = await other(t, [ID], { lists: { sites: ["Main OR"], attendings: ["Lopez, Ann", "Jones, Bo"], chosen: 0 } });
  const f = await open(p);
  assert.deepEqual([row(f, "attending").onPage, offers(f)], ["Lopez, Ann", []], "the page opened with it");
  const js = (code: string) => f.page().evaluate(code);
  const BOX = `Array.from(document.querySelectorAll("label")).find((l) => l.textContent === "Access A")`;
  for (const [name, code] of [
    ["set", `${BOX}.querySelector("input").checked = true`],
    ["clicked", `${BOX}.querySelector("input").click()`],
    ["clicked on its label", `${BOX}.click()`],
  ]) {
    await js(`${BOX}.querySelector("input").checked = false`);
    await js(code);
    await readAgain(f);
    assert.deepEqual([row(f, "vascularAccess").onPage, offers(f)], [["Access A"], []], name);
  }
  // The resident ticks B; the page's own A beside it is still no answer.
  await f.page().getByLabel("Access B").check();
  await readAgain(f);
  assert.deepEqual(offers(f), []);
  await f.page().getByLabel("Access A").uncheck();
  await readAgain(f);
  assert.deepEqual(row(f, "vascularAccess").offer?.pair, { field: "vascularAccess", gas: "Arterial line", acgme: "Access B" });
  await f.pick("Attending", 2);
  await readAgain(f);
  assert.deepEqual(offers(f), ["attending", "vascularAccess"]);
  // The page swaps the person, and says nothing.
  await js(`document.evaluate("//label[text()='Attending']", document).iterateNext().control.selectedIndex = 1`);
  await readAgain(f);
  assert.deepEqual(offers(f), ["vascularAccess"]);
  assert.equal(f.card().card.ready, false);
});

test("S-360: \"Dr Smith\" with two Smiths on the form: nothing is offered, whichever the resident picks, and none is put on a later case", async (t) => {
  const p = await other(t, [ID], { lists: { sites: ["Main OR"], attendings: ["Smith, John", "Smith, Jane", "Jones, Ann"] } }, { attending: "Dr Smith" });
  const f = await open(p);
  for (const n of [1, 2, 3]) {
    await quiet();
    await f.pick("Attending", n);
    await readAgain(f);
    assert.deepEqual([offers(f), f.card().card.ready], [[], false], String(n));
  }
  assert.match(row(f, "attending").next ?? "", /tap Edit this case and write it as ACGME does\.$/);
  await p.data.acgmeSpellingStore.update(() => [{ field: "attending", gas: "Dr Smith", acgme: "Smith, John" }]);
  await readAgain(f);
  assert.equal(logged(p).attending, "Dr Smith", "two now, so the old pair does not choose");
});

test("S-360: a pick made for another name is not an answer to this one", async (t) => {
  const p = await other(t, [ID], { lists: { sites: ["Main OR"], attendings: ["Smith, John", "Lopez, Ann"] } }, { attending: "Dr Smith" });
  const f = await open(p);
  await f.pick("Attending", 1);
  await readAgain(f);
  assert.deepEqual(offers(f), ["attending"]);
  await p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, attending: "Dr Jones" })));
  await f.press("Update form");
  await until("a card", () => f.card());
  assert.deepEqual([row(f, "attending").onPage, offers(f)], [null, []], "asked again for Dr Jones");
  await quiet();
  await f.pick("Attending", 2);
  await readAgain(f);
  assert.deepEqual(row(f, "attending").offer?.pair, { field: "attending", gas: "Dr Jones", acgme: "Lopez, Ann" });
});

test("S-360: nor when the page puts that pick back after Gas cleared it", async (t) => {
  const back = `<script>document.addEventListener("change", (e) => {
    if (!e.isTrusted && e.target.labels[0]?.textContent === "Attending" && !e.target.selectedIndex) e.target.selectedIndex = 1;
  });</script></body>`;
  const p = await other(t, [ID], { lists: { sites: ["Main OR"], attendings: ["Smith, John", "Lopez, Ann"] }, form: (h) => h.replace("</body>", back) }, { attending: "Dr Smith" });
  const f = await open(p);
  await f.pick("Attending", 1);
  await readAgain(f);
  assert.deepEqual(offers(f), ["attending"]);
  await p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, attending: "Dr Jones" })));
  await f.press("Update form");
  await until("a card", () => f.card());
  assert.equal(await f.page().getByLabel("Attending").evaluate((x) => (x as HTMLSelectElement).selectedIndex), 1, "put back");
  assert.deepEqual([offers(f), f.card().card.ready], [[], false]);
});

test("S-360: the page moved on while the word was saved: the tap sends nothing to the new page", async (t) => {
  const p = await other(t, [ID]);
  const f = await open(p);
  await answer(f);
  const { onSpelling } = f.card();
  const { offer } = row(f, "site");
  const records = p.data.caseRecords as unknown as { change: (...a: unknown[]) => Promise<unknown> };
  const change = records.change.bind(records);
  let go = () => {};
  const hold = new Promise<void>((r) => (go = r));
  records.change = async (...a) => {
    records.change = change;
    const done = await change(...a);
    await hold;
    return done;
  };
  const taking = onSpelling(offer);
  await f.go(PATHS.entry);
  await settle();
  const before = f.ran.length;
  go();
  await taking;
  await settle();
  assert.deepEqual([logged(p).site, f.ran.length - before, p.mock.submits], ["Main Operating Room", 0, 0]);
});

test("S-360: a case sent, held, filed or on ACGME by the resident's word while the card is open is not rewritten", async (t) => {
  for (const state of [submitted, heldBy, byWord, filed(), { ...filed(), status: "changed" }] as FilingState[]) {
    const p = await other(t, [ID]);
    const f = await open(p);
    await answer(f);
    const { onSpelling } = f.card();
    const { offer } = row(f, "site");
    const before = JSON.stringify(logged(p));
    await p.data.filingStore.update(() => ({ [ID]: state }));
    await assert.rejects(onSpelling(offer), /Gas did not change this case/, state.status);
    assert.deepEqual([JSON.stringify(logged(p)), pairs(p), p.mock.submits], [before, [], 0], state.status);
    // Nor by a remembered word, when it is opened.
    await p.data.acgmeSpellingStore.update(() => [offer!.pair!]);
    const g = p.file(ID);
    if (g.tab()) {
      await g.mount();
      g.loaded();
    }
    await settle();
    assert.equal(JSON.stringify(logged(p)), before, state.status);
  }
});

test("S-360: a pair the phone cannot save: the case keeps ACGME's word and the card says it was not remembered; a refused case write changes nothing", async (t) => {
  const p = await other(t, [ID]);
  const f = await open(p);
  await answer(f);
  const store = p.data.acgmeSpellingStore as unknown as { update: unknown };
  const { update } = store;
  store.update = async () => Promise.reject(new Error("full"));
  await take(f, "site");
  assert.deepEqual([logged(p).site, pairs(p), row(f, "site").status], ["Main Operating Room", [], "match"]);
  assert.deepEqual(f.card().replaced, [{ field: "site", gas: ["Main OR"], acgme: ["Main Operating Room"], kept: false }]);
  store.update = update;
  const records = p.data.caseRecords as unknown as { change: unknown };
  const { change } = records;
  records.change = async () => Promise.reject(new Error("full"));
  const { card, onSpelling } = f.card();
  await assert.rejects(onSpelling(row(f, "attending").offer as Offer), /full/);
  assert.deepEqual([f.card().card === card, logged(p).attending, pairs(p)], [true, "Attending A", []]);
  // The same for remembered words: the form is filled with Gas's own, and stops there. It does not ask again and again.
  await p.data.acgmeSpellingStore.update(() => [{ field: "attending", gas: "Attending A", acgme: "A, Attending" }]);
  const g = await open(p);
  await settle();
  assert.deepEqual([row(g, "attending").status, g.ran.length], ["set", 3]);
  records.change = change;
});

test("S-360: one word for two, and two for one, are for this case only", async (t) => {
  const p = await other(t, [ID], { lists: undefined }, { vascularAccess: ["Arterial line"], monitoring: ["TEE", "CVP"] });
  const f = await open(p);
  await f.page().getByLabel("Access A").check();
  await f.page().getByLabel("Access B").check();
  await f.page().getByLabel("Monitor A").check();
  await readAgain(f);
  await take(f, "vascularAccess");
  await take(f, "monitoring");
  assert.deepEqual([f.card().card.ready, pairs(p)], [true, []]);
  assert.deepEqual(said(f), [["Arterial line", "Access A,Access B"], ["TEE,CVP", "Monitor A"]]);
});

test("S-360: Forget remembered spellings asks first, leaves no copy, and the next case keeps its words", async (t) => {
  const p = await other(t, [ID, SECOND]);
  const f = await open(p);
  assert.ok(!f.titles().includes("Forget remembered spellings"), "nothing to forget");
  await learn(f);
  await f.press("Forget remembered spellings");
  assert.deepEqual([p.asked.times, pairs(p).length], [1, 3]);
  p.asked.yes = true;
  await f.press("Forget remembered spellings");
  assert.deepEqual([p.asked.times, pairs(p)], [2, []]);
  assert.doesNotMatch((await p.data.acgmeSpellingStore.previousRaw()) ?? "", /Attending|Main/);
  assert.equal(logged(p).site, "Main Operating Room", "the case keeps the word");
  const g = await open(p, SECOND);
  assert.deepEqual([logged(p, SECOND).site, g.card().card.ready, g.card().replaced], ["Main OR", false, []]);
});

test("S-360: middle initials on ACGME's list: \"Dr Smith\" is offered its one Smith, and the next case takes it", async (t) => {
  const attendings = ["Smith, John A", "Jones, Ann S", "Lopez, Maria T"];
  const p = await other(t, [ID, SECOND], { lists: { sites: ["Main OR"], attendings } }, { attending: "Dr Smith" });
  const f = await open(p);
  await f.pick("Attending", 1);
  await readAgain(f);
  await take(f, "attending");
  assert.deepEqual([f.card().card.ready, pairs(p)], [true, [{ field: "attending", gas: "Dr Smith", acgme: "Smith, John A" }]]);
  const g = await open(p, SECOND);
  assert.deepEqual([logged(p, SECOND).attending, g.card().card.ready, p.mock.submits], ["Smith, John A", true, 0]);
});

test("S-360: a degree after the name does not choose between two Smiths, on this case or by an old pair", async (t) => {
  const p = await other(t, [ID], { lists: { sites: ["Main OR"], attendings: ["Smith, John", "Smith, Jane", "Jones, Ann"] } }, { attending: "Dr. Smith, M.D." });
  const f = await open(p);
  await f.pick("Attending", 1);
  await readAgain(f);
  assert.deepEqual([offers(f), f.card().card.ready], [[], false]);
  await p.data.acgmeSpellingStore.update(() => [{ field: "attending", gas: "Dr. Smith, M.D.", acgme: "Smith, John" }]);
  await readAgain(f);
  assert.equal(logged(p).attending, "Dr. Smith, M.D.");
});

test("S-360, D-72: the old stores keep a replaced word on the log though its write was refused: Submit all stops there and the line is shown", async (t) => {
  const old = await oldPhone({ pages: [casePage("p2", SECOND, true, DAY)], log: [ID, SECOND].map((id) => caseRow(id, DAY, LINE)) });
  const p = await other(t, [ID, SECOND], { old });
  assert.equal((p.data.caseRecords as unknown as { onOld: boolean }).onOld, true);
  const f = await open(p);
  await learn(f);
  f.card().onSubmitAll();
  f.said();
  await until("the first is sent", () => p.mock.submits === 1);
  await readList(p, f, ID);
  await until("the second opens", () => (f.said(), p.replaced.length));
  // The copy of the page list, its rewrite, and the put-back of the log.
  let refused = 0;
  p.raw.refuse = () => (refused > 0 || p.raw.sets.at(-1)![0].startsWith("gas:cases-workspace:v1")) && refused < 3 && !!++refused;
  const g = await open(p, SECOND, Object.fromEntries(new URL(p.replaced[0], p.mock.url).searchParams));
  await g.ready();
  await settle();
  g.said();
  assert.deepEqual([refused, logged(p, SECOND).site, p.data.workspaceStore.snapshot().data[0].draft.site], [3, "Main Operating Room", "Main OR"], "the two lists differ");
  await settle();
  assert.match(g.said(), new RegExp(`Submit all stopped at ${SECOND}: ACGME's spelling took the place of a word on it`));
  assert.deepEqual([said(g), p.mock.submits, p.status(SECOND)], [TAUGHT, 1, undefined]);
});

test("S-360, D-72: a tap whose write is refused on the old stores after the log took the word is said too", async (t) => {
  const old = await oldPhone({ pages: [casePage("p1", ID, true, DAY)], log: [caseRow(ID, DAY)] });
  const p = await other(t, [ID], { old }, {});
  const f = await open(p);
  await f.pick("Site", 1);
  await readAgain(f);
  let refused = 0;
  p.raw.refuse = () => (refused > 0 || p.raw.sets.at(-1)![0].startsWith("gas:cases-workspace:v1")) && refused < 3 && !!++refused;
  await assert.rejects(f.card().onSpelling(row(f, "site").offer as Offer));
  assert.deepEqual([refused, logged(p).site, pairs(p)], [3, "Main Operating Room", []]);
  await f.press("Update form");
  await until("a card", () => f.card());
  assert.deepEqual(f.card().replaced, [{ field: "site", gas: ["Main OR"], acgme: ["Main Operating Room"], kept: false }]);
});

test("S-360: Submit all tapped again after the phone could not save the filing step sends the case once and goes on", async (t) => {
  const p = await other(t, [ID, SECOND]);
  const f = await open(p);
  await learn(f);
  const store = p.data.filingStore as unknown as { update: unknown };
  const { update } = store;
  store.update = async () => Promise.reject(new Error("full"));
  f.card().onSubmitAll();
  await until("the refusal", () => f.said().includes(`Submit all stopped at ${ID}: This phone could not save the filing step`));
  store.update = update;
  assert.equal(p.mock.submits, 0);
  f.card().onSubmitAll();
  f.said();
  await until("sent", () => (f.said(), p.mock.submits === 1));
  await readList(p, f, ID);
  await until("the second opens", () => (f.said(), p.replaced.length));
  assert.equal(p.mock.submits, 1);
});

test("S-360: the page opened with the right name or box: the row says how to confirm it, and doing so brings the button", async (t) => {
  const box = (h: string) => h.replace("</body>", `<script>Array.from(document.querySelectorAll("label")).find((l) => l.textContent === "Access A").querySelector("input").checked = true</script></body>`);
  const p = await other(t, [ID], { lists: { sites: ["Main OR"], attendings: ["Lopez, Ann", "Jones, Bo"], chosen: 0 }, form: box }, { ...LINE, attending: "Dr Lopez" });
  const f = await open(p);
  assert.deepEqual([row(f, "attending").onPage, row(f, "vascularAccess").onPage, offers(f)], ["Lopez, Ann", ["Access A"], []]);
  assert.match(row(f, "attending").next ?? "", /pick another one and then this one again/);
  assert.match(row(f, "vascularAccess").next ?? "", /untick it and tick it again/);
  await f.pick("Attending", 2);
  await quiet();
  await f.pick("Attending", 1);
  await f.page().getByLabel("Access A").uncheck();
  await f.page().getByLabel("Access A").check();
  await readAgain(f);
  assert.deepEqual([offers(f).sort(), f.card().card.ready], [["attending", "vascularAccess"], false]);
});

const isLook = (code: string) => code.includes('"look":true');
const looks = (f: Tab) => f.ran.filter(isLook).length;
/** The page waits 400 ms after a pick; Gas's reading of it is then done. */
const heard = (f: Tab, n: number) => until(`${n} readings`, () => looks(f) >= n).then(settle);
const pageHas = (f: Tab, label: string) => f.page().getByLabel(label, { exact: true }).evaluate((s: HTMLSelectElement) => s.options[s.selectedIndex].text);
/** The mouse, on a box or on its words. */
const mouse = async (f: Tab, words: string, on: "box" | "words" = "box") => {
  const label = f.page().locator(`label:text-is("${words}")`);
  await label.scrollIntoViewIfNeeded();
  const b = (await (on === "box" ? label.locator("input") : label).boundingBox())!;
  await f.page().mouse.click(on === "box" ? b.x + b.width / 2 : b.x + b.width - 4, b.y + b.height / 2);
};
const GROUPS = { airwayTechniques: ["Mask"], vascularAccess: ["Arterial line"], monitoring: ["TEE"] };

test("S-529: a pick by hand brings \"Use ACGME's spelling\" with no other tap: the page is read once, nothing is filled, and the card never goes", async (t) => {
  const p = await other(t, [ID]);
  const f = await open(p);
  const before = f.ran.length;
  assert.equal(row(f, "site").next, "Pick ACGME's word for it on ACGME's page. If that does not settle it, tap Edit this case and write it as ACGME does.");
  await f.pick("Site", 1);
  await until("the offer", () => (assert.ok(f.card(), "the card stays while Gas reads"), offers(f).length));
  assert.deepEqual([offers(f), looks(f), f.ran.length - before], [["site"], 1, 1], "one reading, no form check and no fill");
  assert.equal(f.spoken.length, 1);
  assert.match(f.spoken[0], /^Gas read ACGME's page\. \d+ match · 2 to set · 1 to check\. You can use ACGME's spelling for Site\.$/);
  // Two picks in one go are one reading.
  await f.pick("Attending", 1);
  await mouse(f, "Access A");
  await heard(f, 2);
  assert.deepEqual([offers(f).sort(), looks(f), f.spoken.length], [["attending", "site", "vascularAccess"], 2, 2]);
  assert.deepEqual([p.mock.submits, p.status(), pairs(p), logged(p).site, f.card().card.ready], [0, undefined, [], "Main OR", false]);
  for (const id of ["site", "attending", "vascularAccess"]) await take(f, id);
  assert.equal(f.card().card.ready, true);
  await settle();
  assert.equal(p.mock.submits, 0, "Submit waits for its own tap");
});

test("S-524, S-529: in the airway, line and monitor groups a mouse click on a box or its words is the resident's; a click made by script, or a value the page sets, is not", async (t) => {
  const p = await other(t, [ID], { lists: undefined }, GROUPS);
  const f = await open(p);
  const js = (code: string) => f.page().evaluate(code);
  const BOX = (words: string) => `Array.from(document.querySelectorAll("label")).find((l) => l.textContent === "${words}")`;
  const quietly = () => new Promise((r) => setTimeout(r, 700));
  for (const words of ["Technique A", "Access A", "Monitor A"])
    // Ticked, unticked, ticked.
    for (const code of [`${BOX(words)}.querySelector("input").click()`, `${BOX(words)}.click()`, `${BOX(words)}.querySelector("input").checked = true`]) await js(code);
  await quietly();
  assert.deepEqual([looks(f), offers(f)], [0, []], "the page's own doing is not heard");
  await readAgain(f);
  assert.deepEqual([row(f, "monitoring").onPage, offers(f)], [["Monitor A"], []], "nor offered when Gas reads for another reason");
  await js(`document.querySelectorAll("fieldset input[type=checkbox]").forEach((x) => (x.checked = false))`);
  let n = 0;
  for (const [id, words, on] of [["airwayTechnique", "Technique A", "box"], ["vascularAccess", "Access A", "words"], ["monitoring", "Monitor A", "box"]] as const) {
    await mouse(f, words, on);
    await heard(f, ++n);
    assert.deepEqual([row(f, id).onPage, row(f, id).offer?.value, looks(f)], [[words], [words], n], id);
  }
  // Unticked by the mouse: read too, and the offer goes.
  await mouse(f, "Access A");
  await heard(f, ++n);
  assert.deepEqual([row(f, "vascularAccess").offer, row(f, "vascularAccess").status], [undefined, "set"]);
  // Ticked again by the page.
  await js(`${BOX("Access A")}.click()`);
  await quietly();
  await readAgain(f);
  assert.deepEqual([row(f, "vascularAccess").onPage, row(f, "vascularAccess").offer, p.mock.submits], [["Access A"], undefined, 0]);
});

test("S-529: a value set by the page in a list brings no reading and no offer", async (t) => {
  const p = await other(t, [ID]);
  const f = await open(p);
  await f.page().getByLabel("Site", { exact: true }).selectOption({ index: 1 });
  await new Promise((r) => setTimeout(r, 700));
  assert.deepEqual([await pageHas(f, "Site"), looks(f), offers(f)], ["Main Operating Room", 0, []]);
  await readAgain(f);
  assert.deepEqual([row(f, "site").onPage, offers(f)], ["Main Operating Room", []]);
});

test("S-529: what the resident changed on purpose is read, not put back; the button still puts it back", async (t) => {
  const p = await other(t, [ID], {}, {});
  const f = await open(p);
  const now = () => pageHas(f, "ASA");
  assert.equal(await now(), "2");
  await f.pick("ASA", 4);
  await heard(f, 1);
  assert.deepEqual([await now(), row(f, "asa").status, row(f, "asa").why], ["4", "check", "Gas: 2 · page: 4"]);
  await quiet();
  await f.pick("Site", 1);
  await heard(f, 2);
  assert.deepEqual([await now(), offers(f), row(f, "asa").status], ["4", ["site"], "check"], "a pick elsewhere leaves it too");
  await readAgain(f);
  assert.deepEqual([await now(), row(f, "asa").status], ["2", "match"]);
});

test("S-529: the last field only the resident can answer: picking it makes the card ready, and only their tap submits", async (t) => {
  const p = await phone(t, [ID], { lists: { sites: ["Main OR", "Main OR"], attendings: ["Attending A"] } });
  const f = await open(p);
  assert.deepEqual([f.card().card.ready, row(f, "site").status], [false, "set"]);
  await f.pick("Site", 2);
  await until("ready", () => f.card().card.ready);
  await settle();
  assert.deepEqual([looks(f), p.mock.submits, p.status()], [1, 0, undefined]);
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  await readList(p, f, ID);
  assert.equal(p.mock.submits, 1);
});

test("S-529: a page that says by itself that the resident picked gets a reading and no more; a forged reading is not heard", async (t) => {
  const p = await other(t, [ID]);
  const f = await open(p);
  const { card } = f.card();
  const before = JSON.stringify([logged(p), pairs(p)]);
  await f.page().evaluate(`for (let i = 0; i < 3; i++) window.__gasTell({ type: "form", what: "chose" })`);
  await until("a reading", () => looks(f));
  await settle();
  assert.ok(looks(f) <= 3);
  assert.ok(f.ran.slice(-looks(f)).every(isLook), "never a fill or a Submit");
  const forged = { type: "filled", mapVersion: 1, readBack: Object.fromEntries(intendedValues(logged(p) as never).map((v) => [v.id, v.value])), notFound: [], notOffered: {} };
  for (const gasNonce of [undefined, "", "0".repeat(32)]) await f.page().evaluate((m) => (window as never as { __gasBridge(s: string): void }).__gasBridge(m), JSON.stringify({ ...forged, gasNonce }));
  await settle();
  assert.deepEqual([f.card().card === card, f.spoken, JSON.stringify([logged(p), pairs(p)]), p.mock.submits, p.status()], [true, [], before, 0, undefined]);
});

test("S-529: nothing is read behind the lock cover, while a tap on Submit is saved, during Submit all, or once sent", async (t) => {
  const p = await other(t, [ID, SECOND], {}, { site: "Main Operating Room", attending: "A, Attending" });
  const f = await open(p);
  await f.ready();
  const tell = (g: Tab) => g.page().evaluate(`window.__gasTell({ type: "form", what: "chose" })`).then(settle);
  await tell(f);
  assert.equal(looks(f), 1, "it is heard before");
  p.cover.on = true;
  await tell(f);
  p.cover.on = false;
  assert.equal(looks(f), 1, "covered");
  /** The next write of the filing record waits. */
  const held = () => {
    const store = p.data.filingStore as unknown as { update: (...a: unknown[]) => Promise<unknown> };
    const own = store.update;
    let go = () => {};
    const hold = new Promise<void>((r) => (go = r));
    store.update = async (...a) => ((store.update = own), await hold, own.apply(store, a));
    return go;
  };
  const go = held();
  f.card().onSubmitAll();
  f.said();
  await tell(f);
  assert.deepEqual([looks(f), p.mock.submits], [1, 0], "Submit all, its first tap being saved");
  go();
  await until("sent", () => p.mock.submits === 1);
  assert.equal(looks(f), 1);
  await readList(p, f, ID);
  // One case, by its own Submit.
  const g = await open(p, SECOND);
  await g.ready();
  const go2 = held();
  void g.card().onSubmit();
  await tell(g);
  assert.deepEqual([looks(g), p.mock.submits], [0, 1], "Submit, the tap being saved");
  go2();
  await until("sent", () => p.mock.submits === 2);
  await readList(p, g, SECOND);
  assert.deepEqual([looks(g), p.mock.submits], [0, 2]);
});

test("S-529: nothing is read while a word is being saved, for a case edited meanwhile, or once the page has moved on", async (t) => {
  const p = await other(t, [ID]);
  const f = await open(p);
  await f.pick("Site", 1);
  await until("the offer", () => offers(f).length);
  const n = looks(f);
  const tell = () => f.page().evaluate(`window.__gasTell({ type: "form", what: "chose" })`).then(settle);
  // Saving.
  const records = p.data.caseRecords as unknown as { change: (...a: unknown[]) => Promise<unknown> };
  const change = records.change.bind(records);
  let go = () => {};
  const hold = new Promise<void>((r) => (go = r));
  records.change = async (...a) => ((records.change = change), await hold, change(...a));
  const saving = next(f, () => f.card().onSpelling(row(f, "site").offer as Offer));
  await tell();
  assert.equal(looks(f), n);
  go();
  await saving;
  // S-560: the tap's own reading of the page, and no other.
  const read = n + 1;
  assert.equal(looks(f), read);
  // Edited: "Case updated in Gas" waits for the resident.
  await p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, attending: "Attending B" })));
  await tell();
  assert.deepEqual([looks(f), f.titles().includes("Update form")], [read, true]);
  await f.press("Update form");
  await until("a card", () => f.card());
  // Asked, and the page's address changed before the answer came.
  const { current } = f.tab().props.ref;
  const { inject } = current;
  current.inject = (code: string) => {
    if (isLook(code)) f.tab().props.onUrl(`${p.mock.url}${PATHS.entry}?next`);
    inject(code);
  };
  const { card } = f.card();
  await quiet();
  await f.pick("Attending", 1);
  await heard(f, read + 1);
  assert.equal(f.card()?.card, card, "the answer is of another page");
});

test("S-529: where Submit all stopped, a pick does not start it again, and its reason stays", async (t) => {
  const p = await other(t, [ID, SECOND, THIRD]);
  await p.data.acgmeCaseStore.update((l) => l.map((c) => (c.caseId === ID ? { ...c, site: "Main Operating Room", attending: "A, Attending", vascularAccess: ["Access A"] } as typeof c : c)));
  const f = await open(p);
  f.card().onSubmitAll();
  f.said();
  await until("the first is sent", () => p.mock.submits === 1);
  await readList(p, f, ID);
  await until("the second opens", () => (f.said(), p.replaced.length));
  const g = await open(p, SECOND, Object.fromEntries(new URL(p.replaced[0], p.mock.url).searchParams));
  g.said();
  const reason = `Submit all stopped at ${SECOND}: set or check the fields on its match card. 1 of 3 filed.`;
  await until("the reason", () => g.said().includes(reason));
  await g.pick("Site", 1);
  await until("the offer", () => offers(g).length);
  g.said();
  await settle();
  assert.deepEqual([g.said().includes(reason), p.mock.submits, p.replaced.length], [true, 1, 1]);
  // Made ready by a pick, not by a fill: still nothing goes.
  await p.data.acgmeCaseStore.update((l) => l.map((c) => (c.caseId === SECOND ? { ...c, site: "Main Operating Room", attending: "A, Attending", vascularAccess: ["Access A"] } as typeof c : c)));
  await g.press("Update form");
  await g.ready();
  await quiet();
  await g.pick("Site", 2);
  await until("not ready", () => !g.card().card.ready);
  await quiet();
  await g.pick("Site", 1);
  await until("ready", () => g.card().card.ready);
  g.said();
  await settle();
  g.said();
  assert.deepEqual([g.said().includes(reason), p.mock.submits, p.replaced.length], [true, 1, 1]);
});

for (const forged of [false, true])
  test(`S-529: a box the page ticks where only the resident can answer does not stay on a ready card after a reading (${forged ? "the page asked for it" : "a pick elsewhere"})`, async (t) => {
    const p = await other(t, [ID], {}, { ...OWN, anesthesia: [] });
    const f = await open(p);
    const onPage = () => [row(f, "anesthesiaType").onPage, f.card().card.ready];
    await mouse(f, "General");
    await until("ready", () => f.card().card.ready);
    assert.deepEqual(onPage(), [["General"], true]);
    const tick = `Array.from(document.querySelectorAll("label")).find((l) => l.textContent === "Spinal").querySelector("input").checked = true`;
    await f.page().evaluate(tick);
    if (forged) await f.page().evaluate(`window.__gasTell({ type: "form", what: "chose" })`);
    else {
      await f.pick("ASA", 3);
      await heard(f, 2);
      await quiet();
      await f.pick("ASA", 2);
    }
    await heard(f, forged ? 2 : 3);
    assert.deepEqual([...onPage(), p.mock.submits], [null, false, 0]);
    // The resident takes it off, and the card is ready with their own answer.
    await mouse(f, "Spinal");
    await until("ready again", () => f.card().card.ready);
    assert.deepEqual(onPage(), [["General"], true]);
    void f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
    assert.deepEqual(p.mock.entries[0].values["Anesthesia type"], ["General"]);
  });

/** Submit all from the first case, up to the screen it opens next. */
const runOn = async (p: Phone, f: Tab, id: string, nextId: string) => {
  const [sent, opened] = [p.mock.submits, p.replaced.length];
  f.card().onSubmitAll();
  f.said();
  await until("sent", () => p.mock.submits === sent + 1);
  await readList(p, f, id);
  await until("the next opens", () => (f.said(), p.replaced.length === opened + 1));
  f.leave();
  assert.ok(p.replaced[opened].startsWith(`/file/${nextId}?`));
  const g = await open(p, nextId, Object.fromEntries(new URL(p.replaced[opened], p.mock.url).searchParams));
  await g.ready();
  g.said();
  await settle();
  g.said();
  return g;
};
const again = async (t: Parameters<typeof phone>[0], p: Phone) => {
  const q = await phone(t, [], { lists: otherLists, disk: p.raw.disk });
  await q.data.acgmeSpellingStore.load();
  return q;
};
const STOPPED = (id: string) => `Submit all stopped at ${id}: ACGME's spelling took the place of a word on it. Check it below, then tap Submit in Gas. 1 of `;

test("S-522, D-72: a remembered word goes on case 2, Gas is closed on it and opened again: Submit all from case 1 stops at case 2 with the line", async (t) => {
  const p = await other(t, [THIRD, ID, SECOND]);
  await learn(await open(p, THIRD));
  const own = { site: "Main Operating Room", attending: "A, Attending", vascularAccess: ["Access A"] };
  await p.data.acgmeCaseStore.update((l) => l.flatMap((c) => (c.caseId === THIRD ? [] : [c.caseId === ID ? ({ ...c, ...own } as typeof c) : c])));
  const g = await open(p, SECOND);
  assert.deepEqual([g.card().card.ready, said(g)], [true, TAUGHT]);
  // Closed by iOS: nothing is told, so the resident has not been seen to leave it.
  const q = await again(t, p);
  const h = await runOn(q, await open(q, ID), ID, SECOND);
  assert.ok(h.said().includes(STOPPED(SECOND)), h.said());
  assert.deepEqual([said(h), q.mock.submits, q.status(SECOND)], [TAUGHT, 1, undefined]);
  // Submit there sends it, and the case then keeps no old word.
  void h.card().onSubmit();
  await until("sent", () => q.mock.submits === 2);
  await readList(q, h, SECOND);
  h.leave();
  await until("no old word", () => !logged(q, SECOND).respelled);
  assert.deepEqual([logged(q, SECOND).site, q.mock.submits], ["Main Operating Room", 2]);
});

test("S-522, D-72: once the resident has seen the case and left it, Submit all sends it, also after a restart", async (t) => {
  const p = await other(t, [ID, SECOND, THIRD]);
  const f = await open(p);
  await learn(f);
  const g = await runOn(p, f, ID, SECOND);
  assert.ok(g.said().includes(STOPPED(SECOND)));
  g.leave();
  await until("seen", () => (logged(p, SECOND).respelled as { seen?: true }[]).every((r) => r.seen));
  const q = await again(t, p);
  const h = await open(q, THIRD);
  await h.ready();
  const k = await runOn(q, h, THIRD, SECOND);
  assert.doesNotMatch(k.said(), /Submit all stopped/);
  await until("sent", () => (k.said(), q.mock.submits === 2));
  await readList(q, k, SECOND);
  assert.deepEqual(q.mock.entries.map((e) => e.values["Case ID"]), [THIRD, SECOND]);
});

test("S-522, D-72: spellings forgotten before the case was seen: Submit all still stops there, and Gas's own words are gone", async (t) => {
  const p = await other(t, [ID, SECOND]);
  const f = await open(p);
  await learn(f);
  await open(p, SECOND);
  p.asked.yes = true;
  await f.press("Forget remembered spellings");
  assert.doesNotMatch(JSON.stringify([logged(p), logged(p, SECOND), pairs(p)]), /Main OR|Attending A|Arterial line/);
  const q = await again(t, p);
  const h = await runOn(q, await open(q, ID), ID, SECOND);
  assert.ok(h.said().includes(STOPPED(SECOND)));
  assert.deepEqual([said(h), q.mock.submits], [TAUGHT.map(([, now]) => ["", now]), 1]);
});

test("S-522: a remembered word the phone cannot save: the case keeps Gas's word, and Submit all stops at its card", async (t) => {
  const p = await other(t, [ID, SECOND]);
  const f = await open(p);
  await learn(f);
  f.card().onSubmitAll();
  f.said();
  await until("sent", () => p.mock.submits === 1);
  await readList(p, f, ID);
  await until("the second opens", () => (f.said(), p.replaced.length));
  (p.data.caseRecords as unknown as { change: unknown }).change = async () => Promise.reject(new Error("full"));
  const g = await open(p, SECOND, Object.fromEntries(new URL(p.replaced[0], p.mock.url).searchParams));
  g.said();
  await settle();
  g.said();
  assert.match(g.said(), new RegExp(`Submit all stopped at ${SECOND}: set or check the fields`));
  assert.deepEqual([logged(p, SECOND).site, g.card().card.ready, p.mock.submits], ["Main OR", false, 1]);
});

/** The Log tab's own state (features/log/quickLogState.ts), opened at the address the filing screen gives. */
async function logTab(p: Phone, to: string) {
  await Promise.all([p.data.templateStore, p.data.rotationStore, p.data.scheduleStore].map((s) => (s as { load(): Promise<unknown> }).load()));
  const params: Record<string, unknown> = Object.fromEntries(new URL(to, p.mock.url).searchParams);
  const s = screen("features/log/quickLogState.ts", p.data, {
    "expo-router": {
      useFocusEffect: (f: () => unknown) => void f(),
      useRouter: () => ({ setParams: (x: object) => Object.assign(params, x), push: () => {}, replace: () => {} }),
      useNavigation: () => ({ setParams: (x: object) => Object.assign(params, x) }),
      useLocalSearchParams: () => ({ ...params }),
    },
    "features/log/caseLine": caseLine,
    "features/log/logListsModel": logListsModel,
    "features/log/receiptModel": receiptModel,
    "features/log/tally": tally,
    "features/log/toFinish": toFinish,
    "features/case/usePageState": { useFeedback: () => ({ text: "", say: () => {} }) },
  });
  type State = { draft: Record<string, unknown> | null; set(patch: object): void; save(): Promise<void> };
  const { useQuickLogState } = s.module as { useQuickLogState(acgme: boolean): State };
  let state!: State;
  s.module.LogTab = function LogTab() {
    state = useQuickLogState(true);
    return null;
  };
  return () => (s.draw("LogTab"), state);
}

for (const [name, stopped] of [["taught on this case", false], ["put on it by Submit all, which stopped there", true]] as const)
  test(`S-522: Edit this case from a ready card with ACGME's words, ${name}: the sheet's Save is taken, and the case can be filed`, async (t) => {
    const p = await other(t, [ID, SECOND]);
    let f = await open(p);
    await learn(f);
    if (stopped) f = await runOn(p, f, ID, SECOND);
    const id = stopped ? SECOND : ID;
    const sent = p.mock.submits;
    assert.deepEqual([f.card().card.ready, f.said().includes(STOPPED(SECOND))], [true, stopped]);
    await f.press("Edit this case");
    assert.equal(p.replaced.at(-1), `/log?edit=${id}`);
    // React runs the clean-up of the screen that goes, then the effects of the one that comes, in one go.
    f.leave();
    const log = await logTab(p, p.replaced.at(-1)!);
    log();
    assert.equal(log().draft?.caseId, id, "the sheet is open");
    await until("the note of what was seen is saved", () => (logged(p, id).respelled as { seen?: true }[]).every((r) => r.seen));
    log().set({ asa: 3 });
    await log().save();
    assert.deepEqual([logged(p, id).asa, logged(p, id).attending, log().draft], [3, "A, Attending", null]);
    assert.ok((logged(p, id).respelled as { seen?: true }[]).every((r) => r.seen), "the note is not taken back");
    const g = await open(p, id);
    await g.ready();
    assert.deepEqual([said(g), p.mock.submits, p.status(id)], [TAUGHT, sent, undefined]);
    void g.card().onSubmit();
    await until("sent", () => p.mock.submits === sent + 1);
    await readList(p, g, id);
    assert.equal(p.mock.entries.at(-1)!.values.ASA, "3");
  });

/** The resident picks ASA 3, and the page's words wait from then on: `reading` has been asked for and is not yet heard. */
const readLate = async (f: Tab) => {
  await f.page().evaluate("window.__own = window.__gasBridge; window.__kept = []; window.__gasBridge = (m) => void window.__kept.push(m)");
  const word = async (kind: string) => {
    await f.page().waitForFunction(`window.__kept.some((m) => m.includes('"${kind}"'))`);
    return f.page().evaluate(`window.__kept.find((m) => m.includes('"${kind}"'))`) as Promise<string>;
  };
  await f.pick("ASA", 3);
  f.tab().props.onMessage(await word("chose"));
  return { reading: await word("filled"), word, off: () => f.page().evaluate("window.__gasBridge = window.__own") };
};
const OWN = { site: "Main Operating Room", attending: "A, Attending", vascularAccess: ["Access A"] };

test("S-529: the form was sent on ACGME's page and Gas's reading of it comes in the same moment: the card does not come back", async (t) => {
  const p = await other(t, [ID], {}, OWN);
  const f = await open(p);
  await f.ready();
  await f.page().evaluate(`document.addEventListener("submit", (e) => e.preventDefault())`);
  const { reading, word } = await readLate(f);
  await f.page().click("button[type=submit]");
  const sent = await word("sent");
  // One drawn screen hears both.
  const { onMessage } = f.tab().props;
  onMessage(sent);
  onMessage(reading);
  assert.equal(f.card(), undefined);
  await until("held", () => p.status()?.status === "held");
  assert.deepEqual([f.card(), f.spoken, p.mock.submits], [undefined, [], 0]);
});

test("S-529: a reading that comes after the form was filled again does not take the newer card's place", async (t) => {
  const p = await other(t, [ID], {}, OWN);
  const f = await open(p);
  await f.ready();
  const { reading, off } = await readLate(f);
  await off();
  await readAgain(f);
  const { card } = f.card();
  assert.deepEqual([card.ready, row(f, "asa").onPage], [true, "2"]);
  f.tab().props.onMessage(reading);
  await settle();
  assert.deepEqual([f.card().card === card, f.spoken, p.mock.submits], [true, [], 0]);
});

test("S-522: two words for two make no pair, and Gas's words can still be forgotten, on every case", async (t) => {
  const p = await other(t, [ID, SECOND], { lists: undefined }, { vascularAccess: ["Arterial line", "Central line"] });
  const f = await open(p);
  assert.ok(!f.titles().includes("Forget remembered spellings"), "nothing to forget");
  for (const words of ["Access A", "Access B"]) await mouse(f, words);
  await until("the offer", () => offers(f).length);
  await take(f, "vascularAccess");
  assert.deepEqual([pairs(p), said(f)], [[], [["Arterial line,Central line", "Access A,Access B"]]]);
  f.leave();
  // From another case: the button is about all of them.
  const g = await open(p, SECOND);
  p.asked.yes = true;
  await g.press("Forget remembered spellings");
  assert.doesNotMatch(JSON.stringify(logged(p)), /Arterial line|Central line/);
  assert.deepEqual([logged(p).vascularAccess, g.titles().includes("Forget remembered spellings")], [["Access A", "Access B"], false]);
});

/** Boxes by their words. */
const ticked = (f: Tab) => f.page().evaluate(`Array.from(document.querySelectorAll("input[type=checkbox]:checked"), (x) => x.closest("label").textContent.trim()).filter((x) => x !== "General")`) as Promise<string[]>;
const words = (f: Tab, id: string, chosen: string[], field = "vascularAccess") => next(f, () => f.card().onWords(id, field, chosen));

/** The resident changes the page, and Gas has read it. */
const byHand = async (f: Tab, act: () => Promise<unknown>) => {
  await quiet();
  const n = looks(f);
  await act();
  await heard(f, n + 1);
};
/** The next write of a case waits for `go`. */
function held(p: Phone) {
  const records = p.data.caseRecords as unknown as { change: (...a: unknown[]) => Promise<unknown> };
  const change = records.change.bind(records);
  let go = () => {}, asked = false;
  const hold = new Promise<void>((r) => (go = r));
  records.change = async (...a) => ((records.change = change), (asked = true), await hold, change(...a));
  return Object.assign(() => go(), { asked: () => asked });
}

test("S-560: with ASA 4 set on the page, taking a spelling for the site leaves ASA 4 and the card not ready; Read the page again puts it back", async (t) => {
  const p = await other(t, [ID], {}, {});
  const f = await open(p);
  await byHand(f, () => f.pick("Attending", 1));
  await take(f, "attending");
  await byHand(f, () => f.pick("Site", 1));
  await byHand(f, () => f.pick("ASA", 4));
  await take(f, "site");
  assert.deepEqual([await pageHas(f, "ASA"), row(f, "asa").status, f.card().card.ready], ["4", "check", false]);
  assert.deepEqual([await pageHas(f, "Site"), row(f, "site").status, logged(p).site], ["Main Operating Room", "match", "Main Operating Room"]);
  await readAgain(f);
  assert.deepEqual([row(f, "asa").status, f.card().card.ready, p.mock.submits, p.status()], ["match", true, 0, undefined]);
});

test("S-560: changed on the page while the tap is being saved, a field stays as the resident left it", async (t) => {
  const p = await other(t, [ID], {}, {});
  const f = await open(p);
  await byHand(f, () => f.pick("Site", 1));
  const go = held(p);
  const taking = next(f, () => f.card().onSpelling(row(f, "site").offer as Offer));
  await f.pick("ASA", 4);
  go();
  await taking;
  assert.deepEqual([await pageHas(f, "ASA"), row(f, "asa").status, f.card().card.ready], ["4", "check", false]);
});

test("S-560: what the resident changes while remembered words are being saved is left by the first fill, and the card says To check", async (t) => {
  const p = await other(t, [ID, SECOND]);
  await learn(await open(p));
  const go = held(p);
  const g = p.file(SECOND);
  await g.mount();
  g.loaded();
  await until("the words are being saved", () => go.asked());
  assert.equal(g.card(), undefined);
  await mouse(g, "Procedures");
  await g.pick("ASA", 4);
  await mouse(g, "Technique A");
  go();
  await until("a card", () => g.card());
  assert.deepEqual([await pageHas(g, "ASA"), row(g, "asa").status, g.card().card.ready], ["4", "check", false]);
  assert.deepEqual([await ticked(g), row(g, "airwayTechnique").status], [["Technique A", "Access A"], "check"]);
  assert.deepEqual([row(g, "site").status, row(g, "attending").status, said(g)], ["match", "match", TAUGHT], "the rest is filled");
  await readAgain(g);
  assert.deepEqual([row(g, "asa").status, p.mock.submits], ["match", 0], "the button fills the whole form, as before");
});

/** A new site draws the Attending list and the airway boxes anew, as they stand, as a partial update does. */
const SITE_REDRAWS = `<script>(function () {
  var by = function (what, t) { return [].filter.call(document.querySelectorAll(what), function (l) { return l.textContent.trim() === t; })[0]; };
  by("label", "Site").control.addEventListener("change", function () {
    [by("label", "Attending").control, by("legend", "Airway technique").closest("fieldset")].forEach(function (a) {
      var b = a.cloneNode(true);
      if (a.options) b.selectedIndex = a.selectedIndex;
      a.parentNode.replaceChild(b, a);
      window.drawn = (window.drawn || 0) + 1;
    });
  });
})();</script></body>`;
const VIDEO = { ...LINE, airwayTechniques: ["Video laryngoscope"] };

for (const [name, form] of [["", undefined], [", in lists the page then draws anew", (h: string) => h.replace("</body>", SITE_REDRAWS)]] as const)
  test(`S-560: an attending picked and a box ticked before the first fill stay${name}, and a word changed on the card does not untick that box`, async (t) => {
    const p = await other(t, [ID, SECOND], { form }, VIDEO);
    await learn(await open(p));
    const go = held(p);
    const g = p.file(SECOND);
    await g.mount();
    g.loaded();
    await until("the words are being saved", () => go.asked());
    await g.pick("Attending", 2);
    await mouse(g, "Procedures");
    await mouse(g, "Technique A");
    go();
    await until("a card", () => g.card());
    assert.equal(await g.page().evaluate("window.drawn"), form && 2);
    assert.deepEqual([await pageHas(g, "Attending"), row(g, "attending")?.why, g.card().card.ready], ["B, Attending", "Gas: A, Attending · page: B, Attending", false]);
    assert.deepEqual([await ticked(g), row(g, "airwayTechnique").status], [["Technique A", "Access A"], "check"]);
    await words(g, "airwayTechnique", [], "airwayTechniques");
    assert.deepEqual([await ticked(g), row(g, "airwayTechnique")?.why], [["Technique A", "Access A"], "Gas left it blank · page: Technique A"]);
    // The attending put right on the page: the box alone keeps the card from ready.
    await byHand(g, () => g.pick("Attending", 1));
    assert.deepEqual([g.card().card.toCheck, g.card().card.ready], [1, false]);
    await byHand(g, () => mouse(g, "Technique A"));
    assert.deepEqual([await ticked(g), g.card().card.ready, p.mock.submits], [["Access A"], true, 0], "the resident unticks it");
  });

for (const [name, attending, attendings, n] of [
  ["Gas has no value for", "", otherLists.attendings, 2],
  ["with a name listed twice", "A, Attending", ["A, Attending", "A, Attending", "B, Attending"], 2],
] as const)
  test(`S-560: a pick made before the first fill stays in a list ${name}, unless the page changed it since`, async (t) => {
    const p = await other(t, [ID, SECOND, THIRD], { lists: { ...otherLists, attendings: [...attendings] } }, { attending: "B, Attending" });
    const f = await open(p);
    await byHand(f, () => f.pick("Site", 1));
    await take(f, "site");
    await p.data.acgmeCaseStore.update((l) => l.map((c) => (c.caseId === ID ? c : { ...c, attending })));
    for (const id of [SECOND, THIRD]) {
      const go = held(p);
      const g = p.file(id);
      await g.mount();
      g.loaded();
      await until("the words are being saved", () => go.asked());
      const chosen = () => g.page().getByLabel("Attending", { exact: true }).evaluate((s: HTMLSelectElement) => s.selectedIndex);
      await g.pick("Attending", n);
      if (id === THIRD) await g.page().getByLabel("Attending", { exact: true }).evaluate((s: HTMLSelectElement) => void (s.selectedIndex = 1));
      go();
      await until("a card", () => g.card());
      assert.deepEqual([await chosen(), row(g, "attending").status, g.card().card.ready], id === SECOND ? [n, "match", true] : [0, "set", false]);
      if (id === SECOND) await readAgain(g);
      assert.deepEqual([await chosen(), p.mock.submits], [id === SECOND ? n : 0, 0]);
    }
  });

/** Ticks a box as ACGME's page would by itself. */
const pageTicks = (f: Tab, word: string) => f.page().evaluate(`Array.from(document.querySelectorAll("label")).find((l) => l.textContent === "${word}").querySelector("input").checked = true`);
for (const [name, tap] of [
  ["a spelling is taken", (f: Tab) => take(f, "site")],
  ["a word is changed", (f: Tab) => words(f, "monitoring", [], "monitoring")],
] as const)
  test(`S-529, S-560: when ${name}, a box the page ticked where only the resident can answer is not read as theirs; their own is, also once drawn anew`, async (t) => {
    const p = await other(t, [ID], {}, { ...OWN, site: "Main OR", anesthesia: [] });
    const f = await open(p);
    await byHand(f, () => mouse(f, "General"));
    await byHand(f, () => f.pick("Site", 1));
    await f.page().evaluate(`(() => { const a = document.querySelector("input[type=checkbox]").closest("fieldset"), b = a.cloneNode(true); b.querySelector("input").checked = true; a.replaceWith(b); })()`);
    await tap(f);
    assert.deepEqual(row(f, "anesthesiaType").onPage, ["General"]);
    await pageTicks(f, "Spinal");
    await words(f, "monitoring", [], "monitoring");
    assert.deepEqual([row(f, "anesthesiaType").onPage, f.card().card.ready, p.mock.submits], [null, false, 0]);
  });

test("S-560: a box ticked after the first fill stays too when the page has drawn it anew", async (t) => {
  const p = await other(t, [ID], { form: (h) => h.replace("</body>", SITE_REDRAWS) }, { ...VIDEO, vascularAccess: [], attending: "A, Attending" });
  const f = await open(p);
  await mouse(f, "Procedures");
  await byHand(f, () => mouse(f, "Technique A"));
  await byHand(f, () => f.pick("Site", 1));
  assert.equal(await f.page().evaluate("window.drawn"), 2);
  await words(f, "airwayTechnique", [], "airwayTechniques");
  assert.deepEqual([await ticked(f), row(f, "airwayTechnique")?.status, f.card().card.ready], [["Technique A"], "check", false]);
});

test("S-523 (D-13): the form is sent on ACGME's page while a changed word is being saved: Gas writes nothing in the blank form that follows", async (t) => {
  const p = await other(t, [ID], { form: (h) => h.replace(/Access B/g, "PA catheter") });
  const f = await open(p);
  const records = p.data.caseRecords as unknown as { change: (...a: unknown[]) => Promise<unknown> };
  const change = records.change.bind(records);
  let go = () => {};
  const hold = new Promise<void>((r) => (go = r));
  records.change = async (...a) => {
    records.change = change;
    const done = await change(...a);
    await hold;
    return done;
  };
  const changing = f.card().onWords("vascularAccess", "vascularAccess", ["PA catheter"]);
  await Promise.all([f.page().waitForURL(`**${PATHS.list}`), f.page().click("button[type=submit] >> nth=0")]);
  await until("held", () => p.status()?.status === "held");
  await f.page().goto(p.mock.url + PATHS.entry); // Gas has not been told of this page yet
  const before = f.ran.length;
  go();
  await changing;
  await settle();
  assert.deepEqual([f.ran.length - before, await ticked(f), p.status()?.status, p.mock.submits], [0, [], "held", 1]);
});

test("S-523: a line word the form lacks is taken off on the card: log and page in one write, and this card and the next are ready", async (t) => {
  const p = await other(t, [ID, SECOND], {}, { site: "Main Operating Room", attending: "A, Attending", ...LINE });
  await p.data.workspaceStore.update(() => [{ ...casePage("p1", ID), draft: logged(p) as never }]);
  const f = await open(p);
  assert.deepEqual([row(f, "vascularAccess").status, f.card().card.ready], ["set", false]);
  assert.match(row(f, "vascularAccess").next!, /tap Change in Gas/);
  await byHand(f, () => f.pick("ASA", 4));
  await words(f, "vascularAccess", []);
  assert.deepEqual([logged(p).vascularAccess, (p.data.workspaceStore.snapshot().data[0].draft as unknown as Record<string, unknown>).vascularAccess], [[], []]);
  assert.deepEqual([row(f, "vascularAccess"), row(f, "asa").status, f.card().card.ready], [undefined, "check", false], "the ASA set by hand stays");
  await readAgain(f);
  assert.equal(f.card().card.ready, true);
  // As on the case page and the Log sheet: changed there, the next card is ready.
  const { writeWords } = await import("../../services/workspaceLog");
  assert.equal(await writeWords(p.data.caseRecords, SECOND, "vascularAccess", [], p.data.maybeSent, new Date()), true);
  const g = await open(p, SECOND);
  await settle();
  assert.deepEqual([g.card().card.ready, p.mock.submits, p.status(), p.status(SECOND)], [true, 0, undefined, undefined]);
});

test("S-523: one of two words changed fills that field only; a box the resident ticked there stays, and is To check", async (t) => {
  const p = await other(t, [ID], { form: (h) => h.replace(/Access B/g, "PA catheter") }, { site: "Main Operating Room", attending: "A, Attending", ...LINE });
  const f = await open(p);
  await words(f, "vascularAccess", ["PA catheter"]);
  assert.deepEqual([await ticked(f), row(f, "vascularAccess").status, f.card().card.ready], [["PA catheter"], "match", true], "a word the form has is ticked");
  await byHand(f, () => mouse(f, "Access A"));
  await words(f, "vascularAccess", []);
  assert.deepEqual([await ticked(f), row(f, "vascularAccess").status, f.card().card.ready], [["Access A"], "check", false], "Gas's own tick goes, the resident's stays");
  await byHand(f, () => mouse(f, "Access A"));
  assert.deepEqual([f.card().card.ready, p.mock.submits], [true, 0]);
});

test("S-523 (D-13): a case that is, or may be, on ACGME keeps its words, and the card says why", async (t) => {
  for (const state of [submitted, heldBy, byWord, filed()]) {
    const p = await other(t, [ID]);
    const f = await open(p);
    const { card, onWords } = f.card();
    await p.data.filingStore.update(() => ({ [ID]: state }));
    await assert.rejects(onWords("vascularAccess", "vascularAccess", []), /^Error: Gas did not change this case: it was edited meanwhile, or it may be on ACGME already\.$/);
    assert.deepEqual([logged(p).vascularAccess, p.status(), p.mock.submits, card.ready], [["Arterial line"], state, 0, false], state.status);
  }
});
