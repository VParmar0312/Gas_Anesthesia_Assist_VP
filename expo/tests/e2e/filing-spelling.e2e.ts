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
import { byWord, filed, heldBy, oldPhone, page as casePage, row as caseRow, submitted } from "../helpers/cases";
import { DAY, phone, until } from "../helpers/filingPhone";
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

test("S-360: site, attending and a line word differ: Submit is shut until each is chosen there and taken here; then one Submit, filed from the list", async (t) => {
  const p = await other(t, [ID]);
  const f = await open(p);
  assert.deepEqual([f.card().card.ready, offers(f)], [false, []], "nothing chosen, nothing offered");
  await answer(f);
  assert.deepEqual([f.card().card.ready, offers(f).sort()], [false, ["attending", "site", "vascularAccess"]], "chosen on the page alone is no match");
  for (const [i, id] of ["site", "attending", "vascularAccess"].entries()) {
    assert.equal(f.card().card.ready, false);
    assert.equal(row(f, id).status, "check");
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
