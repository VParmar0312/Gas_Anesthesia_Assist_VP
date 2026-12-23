/**
 * S-491, S-493, S-492: a case is never sent twice, on the filing screen's own code and the mock host. The resident taps
 * ACGME's own Submit; the list is empty at first; two attendings have one name. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PATHS } from "../mock-acgme/pages";
import { heldBy } from "../helpers/cases";
import { phone, until } from "../helpers/filingPhone";

const ID = "G-7K3Q9";
const SECOND = "G-AAAA2";
type Phone = Awaited<ReturnType<typeof phone>>;
type Tab = ReturnType<Phone["file"]>;

const open = async (p: Phone, id = ID) => {
  const f = p.file(id);
  await f.mount();
  await f.signIn();
  return f;
};
const filled = async (p: Phone, id = ID) => {
  const f = await open(p, id);
  await f.ready();
  return f;
};
/** The resident taps ACGME's own Submit, and the page that answers has loaded. */
const submitThere = async (f: Tab, to: string = PATHS.list, first = "") => {
  await Promise.all([f.page().waitForURL(`**${to}`), f.page().click("button[type=submit] >> nth=0")]);
  await f.page().waitForLoadState();
  await f.page().evaluate(first);
  f.loaded();
};
const held = (p: Phone) => until("held", () => p.status()?.status === "held");
/** The screen has nothing left to do. */
const settle = () => new Promise((r) => setTimeout(r, 250));
const EMPTY = `var b = document.querySelector("tbody"), rows = b.innerHTML; b.innerHTML = ""; window.draw = function () { b.innerHTML = rows; };`;
const emptyFirst = (html: string) => html.replace("</body>", `<script>${EMPTY}</script></body>`);

test("S-491: ACGME's own Submit, then the list: read as filed, and Submit all does not hold it", async (t) => {
  const p = await phone(t, [ID, SECOND]);
  const f = await filled(p);
  await submitThere(f);
  await until("filed", () => p.status()?.status === "filed");
  assert.deepEqual(p.ready(), [SECOND]);
  assert.deepEqual(p.replaced, [], "no next case opens: Gas did not file this one");
  const g = p.file(SECOND);
  await g.mount();
  g.loaded();
  await g.ready();
  assert.equal(g.card().allCount, 1);
  assert.equal(p.mock.submits, 1);
});

test("S-491, S-493: the list has no rows yet: held, nothing is said to be missing, and Not on ACGME asks first", async (t) => {
  const p = await phone(t, [ID]);
  const f = await filled(p);
  await submitThere(f, PATHS.list, EMPTY);
  await until("read", () => f.said().includes("No cases are shown on this page yet."));
  assert.equal(p.status()?.status, "held");
  assert.doesNotMatch(f.said(), /is not on this page/);
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status, p.ready()], [1, "held", []]);
  await f.page().evaluate("draw()");
  await f.press("Check my ACGME list");
  await until("filed", () => p.status()?.status === "filed");
  assert.equal(p.mock.submits, 1);
});

test("S-493: a held case and an empty table: not released without the question; one row read without it, and it is", async (t) => {
  const p = await phone(t, [ID], { filing: { [ID]: heldBy }, list: emptyFirst });
  p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": SECOND, "Case Date": "2026-12-20" } });
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  await f.go(PATHS.list);
  await until("read", () => f.said().includes("No cases are shown on this page yet."));
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status], [1, "held"]);
  await f.page().evaluate("draw()");
  await f.press("Check my ACGME list");
  await until("missed", () => f.said().includes(`${ID} is not on this page of your list.`));
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status], [1, "ready"]);
});

test("S-491: two Submit buttons: Gas tells the resident to submit there and holds the case at once; the list files it", async (t) => {
  const two = (h: string) => h.replace('<button type="submit">Submit</button>', '<button type="submit">Submit</button><button type="submit">Submit and add another</button>');
  const p = await phone(t, [ID, SECOND], { form: two });
  const f = await filled(p);
  f.card().onSubmitAll();
  f.said();
  await held(p);
  await until("said", () => f.said().includes("Submit on ACGME's page yourself, then open your case list."));
  f.said();
  assert.match(f.said(), new RegExp(`Submit all stopped at ${ID}: look for it on your ACGME list first\\. 0 of 2 filed\\.`));
  assert.deepEqual([p.mock.submits, p.ready()], [0, [SECOND]]);
  await submitThere(f);
  await until("filed", () => p.status()?.status === "filed");
  assert.equal(p.mock.submits, 1);
});

for (const [name, form] of [
  ["a Submit button", undefined],
  ["a script that sends the form and says nothing", (h: string) => h.replace('<button type="submit">', '<button type="submit" onclick="event.preventDefault(); this.form.submit()">')],
] as const)
  test(`S-491: ACGME answers on the form's own address, by ${name}: held, and never filled again`, async (t) => {
    const p = await phone(t, [ID], { direct: true, form });
    const f = await filled(p);
    const answered = f.page().waitForResponse((r) => r.request().method() === "POST");
    await f.page().click("button[type=submit]");
    await answered;
    await f.page().waitForSelector("text=Saved.");
    f.loaded();
    await held(p);
    const ran = f.ran.length;
    await f.go(PATHS.entry);
    await settle();
    assert.equal(f.ran.length, ran);
    assert.deepEqual([p.mock.submits, p.ready(), f.card()], [1, [], undefined]);
  });

/** ACGME sends the form in the background, and the page stays. */
const SENDS_QUIETLY = (h: string) =>
  h.replace("</body>", `<script>document.forms[0].addEventListener("submit", function (e) { e.preventDefault(); fetch(location.href, { method: "POST", body: new URLSearchParams(new FormData(e.target)) }); });</script></body>`);

test("S-491: a page that sends the form without loading another holds the case, also when it later asks for a sign-in", async (t) => {
  const p = await phone(t, [ID], { form: SENDS_QUIETLY });
  const f = await filled(p);
  await f.page().click("button[type=submit]");
  await held(p);
  await until("sent", () => p.mock.submits === 1);
  await settle();
  await p.context.clearCookies();
  await f.go(PATHS.entry);
  await settle();
  assert.equal(p.status()?.status, "held");
});

test("S-491: sent on ACGME's page and Gas closed before the answer: held at the next look", async (t) => {
  const p = await phone(t, [ID]);
  const f = await filled(p);
  await f.page().click("button[type=submit]"); // no page load reaches Gas
  await held(p);
  assert.deepEqual(p.ready(), []);
});

for (const [name, form] of [
  ["a Submit button", undefined],
  ["a script that fires no submit event", (h: string) => h.replace('<button type="submit">', '<button type="submit" onclick="event.preventDefault(); this.form.submit()">')],
] as const)
  test(`S-491: sent by ${name}, and the resident logs off before the list has loaded: the hold stays`, async (t) => {
    const p = await phone(t, [ID, SECOND], { form });
    const f = await filled(p);
    // The list is on screen, but Gas never hears that its load ended.
    await Promise.all([f.page().waitForURL(`**${PATHS.list}`, { waitUntil: "commit" }), f.page().click("button[type=submit]")]);
    f.tab().props.onUrl(f.page().url());
    await held(p);
    await p.context.clearCookies();
    await f.go(PATHS.signIn);
    await settle();
    assert.deepEqual([p.mock.submits, p.status()?.status, p.ready()], [1, "held", [SECOND]]);
    const ran = f.ran.length;
    await f.signIn();
    await settle();
    assert.deepEqual([f.ran.length, f.card()], [ran, undefined], "not filled again");
    await f.go(PATHS.list);
    await until("filed", () => p.status()?.status === "filed");
    assert.equal(p.mock.submits, 1);
  });

test("S-491: signing in, a reload, a timeout and an unfilled form hold nothing", async (t) => {
  const p = await phone(t, [ID]);
  const f = await filled(p);
  await f.page().reload();
  f.loaded();
  await settle();
  await f.ready();
  assert.equal(p.status(), undefined, "a reload");
  await p.context.clearCookies();
  await f.go(PATHS.entry);
  assert.ok(f.page().url().endsWith(PATHS.signIn));
  assert.equal(p.status(), undefined, "a timeout");
  await f.signIn();
  await f.ready();
  assert.deepEqual([p.status(), p.ready(), p.mock.submits], [undefined, [ID], 0]);
});

test("S-491: a session that ended before ACGME's own Submit: held, and one read of the list lets it go", async (t) => {
  const p = await phone(t, [ID]);
  p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": SECOND, "Case Date": "2026-12-20" } });
  const f = await filled(p);
  await p.context.clearCookies();
  await submitThere(f, PATHS.signIn);
  await held(p);
  assert.equal(p.mock.submits, 0);
  await f.signIn();
  await f.go(PATHS.list);
  await until("missed", () => f.said().includes(`${ID} is not on this page of your list.`));
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status], [0, "ready"]);
});

test("S-491: a form Gas does not know: left unfilled holds nothing; typed in by hand and left, it does", async (t) => {
  const p = await phone(t, [ID], { form: (h) => h.replace(">Case ID<", ">Case label<") });
  const f = await open(p);
  await until("not the form Gas knows", () => f.titles().length && f.ran.length === 1);
  await settle();
  await f.go("/mock/Home");
  await settle();
  assert.equal(p.status(), undefined);
  await f.go(PATHS.list);
  await settle();
  assert.equal(p.status(), undefined);
  const again = p.file(ID);
  await again.mount();
  again.loaded();
  await settle();
  await again.type('input[type="date"]', "12202026");
  await settle();
  await again.go("/mock/Home");
  await held(p);
});

for (const [name, again] of [
  ["a reload", async (f: Tab) => (await f.page().reload(), f.loaded())],
  ["a second visit", async (f: Tab) => (await f.go("/mock/Home"), await settle(), await f.go(PATHS.entry))],
] as const)
  test(`S-491: a form Gas does not know, typed in after ${name}: ACGME's own Submit holds the case`, async (t) => {
    const p = await phone(t, [ID], { direct: true, form: (h) => h.replace(">Case ID<", ">Case label<") });
    const f = await open(p);
    await until("checked", () => f.ran.length === 1);
    await settle();
    await again(f);
    await settle();
    assert.equal(f.ran.length, 2, "the new page is checked too");
    assert.equal(p.status(), undefined);
    await f.type('input[type="date"]', "12202026");
    await f.page().click("button[type=submit]");
    await f.page().waitForSelector("text=Saved.");
    f.loaded();
    await held(p);
    assert.deepEqual([p.mock.submits, p.ready()], [1, []]);
  });

test("S-491: a change the page's own script makes is not typing: the form left unfilled holds nothing", async (t) => {
  const late = `<script>window.late = function () { var s = document.querySelector("select"); s.selectedIndex = 1; ["input", "change"].forEach(function (e) { s.dispatchEvent(new Event(e, { bubbles: true })); }); };</script></body>`;
  const p = await phone(t, [ID], { form: (h) => h.replace(">Case ID<", ">Case label<").replace("</body>", late) });
  const f = await open(p);
  await until("checked", () => f.ran.length === 1);
  await settle();
  await f.page().evaluate("late()");
  await settle();
  await f.go("/mock/Home");
  await settle();
  assert.deepEqual([p.status(), p.ready()], [undefined, [ID]]);
});

test("S-491: the form is left while Gas saves the tap on Submit: Gas presses nothing and the case is held", async (t) => {
  const p = await phone(t, [ID]);
  const f = await filled(p);
  const ran = f.ran.length;
  const tapped = f.card().onSubmit();
  f.tab().props.onLoaded(`${p.mock.url}/mock/Home`);
  await tapped;
  await held(p);
  assert.equal(f.ran.length, ran);
  assert.equal(p.mock.submits, 0);
});

test("S-491: the save of the tap in Gas is refused: nothing is held while the form is open; sent on ACGME's page meanwhile, it is", async (t) => {
  const p = await phone(t, [ID, SECOND]);
  const f = await filled(p);
  const store = p.data.filingStore as { update: unknown };
  const { update } = store;
  let refuse = () => {};
  const refuseNext = () => {
    store.update = () => {
      store.update = update;
      return new Promise((_, no) => (refuse = () => no(new Error("full"))));
    };
  };
  const NOT_SAVED = /could not save the filing step\. Gas did not press Submit\./;
  refuseNext();
  const first = f.card().onSubmit();
  refuse();
  await first;
  assert.match(f.said(), NOT_SAVED);
  assert.deepEqual([p.status(), p.mock.submits], [undefined, 0]);
  refuseNext();
  const second = f.card().onSubmit();
  await submitThere(f);
  refuse();
  await second;
  await held(p);
  assert.doesNotMatch(f.said(), NOT_SAVED, "nor told to try again");
  assert.deepEqual([p.mock.submits, p.ready()], [1, [SECOND]]);
  const again = p.file(ID);
  await again.mount();
  assert.ok(again.page().url().endsWith(PATHS.list), "opened on the list, not on the form");
  again.loaded();
  await until("filed", () => p.status()?.status === "filed");
  assert.equal(p.mock.submits, 1);
});

test("S-491: Submit all stops at a case Gas filled before and left; the resident's own tap on Submit still files it", async (t) => {
  const p = await phone(t, [ID, SECOND]);
  await filled(p); // and Gas's screen is closed
  assert.deepEqual(p.ready(), [ID, SECOND]);
  const g = p.file(SECOND);
  await g.mount();
  g.loaded();
  await g.ready();
  g.card().onSubmitAll();
  g.said();
  await until("the second case is sent", () => p.mock.submits === 1);
  await g.page().waitForURL(`**${PATHS.list}`);
  g.loaded();
  await until("the first case opens", () => (g.said(), p.replaced.length));
  const f = p.file(ID, Object.fromEntries(new URL(p.replaced[0], p.mock.url).searchParams));
  await f.mount();
  f.loaded();
  await f.ready();
  await settle();
  f.said();
  assert.match(f.said(), new RegExp(`Submit all stopped at ${ID}: Gas filled its form earlier and the form was left\\.`));
  assert.equal(p.mock.submits, 1);
  void f.card().onSubmit();
  await until("the first case is sent", () => p.mock.submits === 2);
});

for (const [name, leave] of [
  ["a timeout", async (p: Phone, f: Tab) => (await p.context.clearCookies(), await f.go(PATHS.entry), await f.signIn())],
  ["a reload", async (_: Phone, f: Tab) => (await f.page().reload(), f.loaded())],
] as const)
  test(`S-491: saved by a page script that says nothing, then ${name}: Submit all stops on this same screen`, async (t) => {
    const save = `<script>var b = document.createElement("button"); b.type = "button"; b.id = "save"; b.onclick = function () { fetch(location.href, { method: "POST", body: new URLSearchParams(new FormData(document.forms[0])) }); }; b.textContent = "Save"; document.forms[0].appendChild(b);</script></body>`;
    const p = await phone(t, [ID], { form: (h) => h.replace("</body>", save) });
    const f = await filled(p);
    await f.page().click("#save");
    await until("saved", () => p.mock.submits === 1);
    await leave(p, f);
    await settle();
    await f.ready();
    assert.deepEqual(p.ready(), [ID], "not held");
    f.card().onSubmitAll();
    f.said();
    await settle();
    assert.match(f.said(), new RegExp(`Submit all stopped at ${ID}: Gas filled its form earlier and the form was left\\.`));
    assert.equal(p.mock.submits, 1);
  });

const SITE_RESETS = `<script>(function () {
  var by = function (t) { return [].filter.call(document.querySelectorAll("label"), function (l) { return l.textContent.trim() === t; })[0].control; };
  window.attending = by("Attending");
  by("Site").addEventListener("change", function () { attending.selectedIndex = 1; });
})();</script></body>`;
const SITE_RESETS_ALOUD = SITE_RESETS.replace("attending.selectedIndex = 1;", '$& attending.dispatchEvent(new Event("change", { bubbles: true }));');

for (const [name, script] of [["says nothing", SITE_RESETS], ["fires a change event", SITE_RESETS_ALOUD]] as const)
  for (const where of ["in Gas", "on the page"])
    test(`S-492: a new site, set ${where}, swaps two same names and ${name}: asked again, never a match`, async (t) => {
      const p = await phone(t, [ID], {
        lists: { sites: ["Main OR", "Ambulatory"], attendings: ["Attending A", "Attending A"] },
        form: (h) => h.replace("</body>", script),
      });
      const f = await open(p);
      await until("a card", () => f.card());
      const select = f.page().locator('label:text-is("Attending") + select');
      const chosen = () => select.evaluate((s) => (s as HTMLSelectElement).selectedIndex);
      const first = f.card().card;
      await f.pick("Attending", 2);
      f.card().onReadAgain();
      await until("picked", () => f.card() && f.card().card !== first);
      assert.deepEqual([f.card().card.ready, await chosen()], [true, 2]);
      const before = f.card().card;
      if (where === "in Gas") {
        await p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, site: "Ambulatory" })));
        await f.press("Update form");
      } else {
        await f.pick("Site", 2);
        assert.equal(await chosen(), 1, "the page swapped it");
        f.card().onReadAgain();
      }
      await until("read again", () => f.card() && f.card().card !== before);
      const { ready, rows } = f.card().card;
      assert.equal(ready, false);
      assert.equal(rows.find((r: { id: string }) => r.id === "attending").status, "set");
      assert.equal(await chosen(), 0, "cleared, for the resident to pick");
      await f.pick("Attending", 2);
      const asked = f.card().card;
      f.card().onReadAgain();
      await until("picked again", () => f.card() && f.card().card !== asked);
      assert.deepEqual([f.card().card.ready, await chosen()], [true, 2]);
    });

test("S-492: two attendings with one name: reading again keeps the resident's pick, and a page that swaps it is asked again", async (t) => {
  const p = await phone(t, [ID], {
    lists: { sites: ["Main OR", "Ambulatory"], attendings: ["Attending A", "Attending A"] },
    form: (h) => h.replace("</body>", SITE_RESETS),
  });
  const f = await open(p);
  await until("a card", () => f.card());
  const select = f.page().locator('label:text-is("Attending") + select');
  const chosen = () => select.evaluate((s) => (s as HTMLSelectElement).selectedIndex);
  const again = async () => {
    const card = f.card().card;
    f.card().onReadAgain();
    await until("read again", () => f.card() && f.card().card !== card);
    return f.card().card.rows.find((r: { id: string }) => r.id === "attending").status;
  };
  await f.pick("Attending", 2);
  assert.equal(await again(), "match");
  assert.equal(await chosen(), 2, "not swapped for the other person");
  // The page itself puts the other one there, with no event: not the resident's pick.
  await f.page().evaluate("attending.selectedIndex = 1");
  assert.equal(await again(), "set");
  assert.equal(await chosen(), 0);
  // Swapped after the card was read: Gas presses nothing.
  await f.pick("Attending", 2);
  assert.equal(await again(), "match");
  await f.page().evaluate("attending.selectedIndex = 1");
  await f.card().onSubmit();
  await until("stopped", () => f.said().includes("these fields changed after you checked them: attending"));
  assert.equal(p.mock.submits, 0);
  assert.equal(p.status(), undefined);
});

test("S-492: an attending Gas does not have, picked on the page: a new site that resets it asks for it again", async (t) => {
  const p = await phone(t, [ID], { form: (h) => h.replace("</body>", SITE_RESETS) });
  const edit = (more: object) => p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, ...more })));
  await edit({ attending: "" });
  const f = await open(p);
  await until("a card", () => f.card());
  await f.pick("Attending", 2);
  f.card().onReadAgain();
  await until("picked", () => f.card()?.card.rows.some((r: { onPage: unknown }) => r.onPage === "Attending B"));
  await edit({ site: "Ambulatory" });
  await f.press("Update form");
  await until("filled for the new site", () => f.card());
  const row = f.card().card.rows.find((r: { id: string }) => r.id === "attending");
  assert.deepEqual([row.status, row.onPage], ["set", null]);
});

for (const [name, script] of [["says nothing", SITE_RESETS], ["fires a change event", SITE_RESETS_ALOUD]] as const)
  test(`S-492: two new sites in a row, and a page that resets the attending each time and ${name}: asked again both times`, async (t) => {
    const p = await phone(t, [ID], { form: (h) => h.replace("</body>", script) });
    const edit = (more: object) => p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, ...more })));
    await edit({ attending: "" });
    const f = await open(p);
    await until("a card", () => f.card());
    await f.pick("Attending", 2);
    for (const site of ["Ambulatory", "Main OR"]) {
      await edit({ site });
      await f.press("Update form");
      await until("filled for the new site", () => f.card());
      const row = f.card().card.rows.find((r: { id: string }) => r.id === "attending");
      assert.deepEqual([f.card().card.ready, row.status, row.onPage], [false, "set", null], site);
    }
  });

for (const [name, options] of [
  ["opens with one chosen", { lists: { sites: ["Main OR", "Ambulatory"], attendings: ["Attending A", "Attending B"], chosen: 0 } }],
  ["chooses one when Gas sets the site", { form: (h: string) => h.replace("</body>", SITE_RESETS) }],
] as const)
  test(`S-492: Gas has no attending and the page ${name}: it is no match until the resident picks`, async (t) => {
    const p = await phone(t, [ID], options as never);
    await p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, attending: "" })));
    const f = await open(p);
    await until("a card", () => f.card());
    assert.deepEqual([f.card().card.ready, attendingOf(f)], [false, ["set", null]]);
    await f.pick("Attending", 1);
    await readAgain(f);
    assert.deepEqual([f.card().card.ready, attendingOf(f)], [true, ["match", "Attending A"]]);
    await f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
  });

test("S-492: an optional field picked and then cleared on ACGME's page does not stop Submit", async (t) => {
  const p = await phone(t, [ID], {});
  const f = await filled(p);
  const label = await f.page().evaluate(() => {
    const s = Array.from(document.querySelectorAll("label")).find((l) => /neuraxial/i.test(l.textContent ?? "") && (l as HTMLLabelElement).control?.tagName === "SELECT");
    return s?.textContent?.trim() ?? "";
  });
  assert.ok(label, "an optional list on the form");
  await f.pick(label, 1);
  await readAgain(f);
  assert.equal(f.card().card.ready, false);
  await f.page().evaluate((name) => {
    const s = Array.from(document.querySelectorAll("label")).find((l) => l.textContent?.trim() === name)!.control as HTMLSelectElement;
    s.selectedIndex = 0;
  }, label);
  await readAgain(f);
  assert.equal(f.card().card.ready, true);
  await f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
});

test("S-491: ACGME's own Submit a moment before Gas's, on a page that loads no other: one entry, and the case is held", async (t) => {
  const p = await phone(t, [ID], { form: SENDS_QUIETLY });
  const f = await filled(p);
  await f.ready();
  p.lose("form"); // the page's word has not reached Gas yet
  await f.page().click("button[type=submit]");
  await until("sent", () => p.mock.submits === 1);
  await f.card().onSubmit();
  await held(p);
  await settle();
  assert.deepEqual([p.mock.submits, p.ready()], [1, []]);
});

/** A new site draws the Attending list anew, as a partial update does, with option `other` chosen, or the one it held. */
const SITE_REDRAWS = `<script>(function () {
  var by = function (t) { return [].filter.call(document.querySelectorAll("label"), function (l) { return l.textContent.trim() === t; })[0].control; };
  by("Site").addEventListener("change", function () {
    var a = by("Attending"), b = a.cloneNode(true);
    b.selectedIndex = window.other || a.selectedIndex;
    a.parentNode.replaceChild(b, a);
  });
})();</script></body>`;
const redraws = (h: string) => h.replace("</body>", SITE_REDRAWS);
const attendingOf = (f: Tab) => {
  const { status, onPage } = f.card().card.rows.find((r: { id: string }) => r.id === "attending");
  return [status, onPage];
};
const chosenIn = (f: Tab) => f.page().locator('label:text-is("Attending") + select').evaluate((s) => (s as HTMLSelectElement).selectedIndex);
const readAgain = async (f: Tab) => {
  const { card } = f.card();
  f.card().onReadAgain();
  await until("read again", () => f.card() && f.card().card !== card);
};

for (const [name, other] of [["the other person", 1], ["the same option", 2]] as const)
  test(`S-492: two same names in a list drawn anew after the card, with ${name} chosen: Gas presses nothing and asks again`, async (t) => {
    const p = await phone(t, [ID], { lists: { sites: ["Main OR", "Ambulatory"], attendings: ["Attending A", "Attending A"] }, form: redraws });
    const f = await open(p);
    await until("a card", () => f.card());
    await f.pick("Attending", 2);
    await readAgain(f);
    assert.equal(f.card().card.ready, true);
    await f.page().evaluate(`other = ${other}`);
    p.lose("form"); // the page's word of these picks (S-529) has not reached Gas when Submit is tapped
    await f.pick("Site", 2);
    await new Promise((r) => setTimeout(r, 1200)); // the browser reads quick keys as one word
    await f.pick("Site", 1);
    assert.equal(await chosenIn(f), other);
    await f.card().onSubmit();
    await until("stopped", () => f.said().includes("these fields changed after you checked them: attending"));
    assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
    p.lose("");
    await f.press("Check the form again");
    await until("a card", () => f.card());
    assert.deepEqual([f.card().card.ready, attendingOf(f), await chosenIn(f)], [false, ["set", null], 0]);
    await f.pick("Attending", 2);
    await readAgain(f);
    const post = f.page().waitForRequest((r) => r.method() === "POST");
    await f.card().onSubmit();
    assert.match((await post).postData() ?? "", /=o1(&|$)/);
    await until("sent", () => p.mock.submits === 1);
  });

test("S-529: a pick that makes the page draw another list anew: the card asks for that one by itself, before any Submit", async (t) => {
  const p = await phone(t, [ID], { lists: { sites: ["Main OR", "Ambulatory"], attendings: ["Attending A", "Attending A"] }, form: redraws });
  const f = await open(p);
  await until("a card", () => f.card());
  await f.pick("Attending", 2);
  await until("ready", () => f.card().card.ready);
  await f.page().evaluate("other = 1");
  await f.pick("Site", 2);
  await until("asked again", () => attendingOf(f)[0] === "set");
  assert.deepEqual([f.card().card.ready, await chosenIn(f), p.mock.submits, p.status()], [false, 1, 0, undefined], "asked for, not cleared");
});

test("S-492: an attending Gas does not have, in a list a new site draws anew: the resident's pick is kept, another person is asked for", async (t) => {
  const p = await phone(t, [ID], { form: redraws });
  const edit = (more: object) => p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, ...more })));
  const newSite = async (site: string) => {
    await edit({ site });
    await f.press("Update form");
    await until("filled for the new site", () => f.card());
  };
  await edit({ attending: "" });
  const f = await open(p);
  await until("a card", () => f.card());
  await f.pick("Attending", 2);
  await readAgain(f);
  await newSite("Ambulatory");
  assert.deepEqual(attendingOf(f), ["match", "Attending B"]);
  await f.page().evaluate("other = 1");
  await newSite("Main OR");
  assert.deepEqual(attendingOf(f), ["set", null]);
});
