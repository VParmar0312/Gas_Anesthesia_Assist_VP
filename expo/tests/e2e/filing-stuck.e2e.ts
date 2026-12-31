/**
 * S-329, S-324, S-644, S-645, S-658, S-646, S-697, S-698, S-762: a case that could not be sent, or could be sent short, on
 * the filing screen's own code and the mock host. Each shows what opens Submit, and that nothing else does. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { hostModeFor } from "../../content/acgme/devSite";
import { fieldMap } from "../../content/acgme/fieldmap";
import { buildListReadScript, parseListMessage } from "../../content/acgme/fillScript";
import { KEEPS_CLOSING, LIST_DRAWN_MS, NO_ANSWER_MS, PAGE_CLOSED, STAYED_MS } from "../../content/acgme/filingFlow";
import type { MatchRow } from "../../content/acgme/matchCard";
import { heldBy, submitted } from "../helpers/cases";
import { DAY, phone, until } from "../helpers/filingPhone";
import { PATHS } from "../mock-acgme/pages";

const [ID, SECOND] = ["G-7K3Q9", "G-AAAA2"];
type Phone = Awaited<ReturnType<typeof phone>>;
type Tab = ReturnType<Phone["file"]>;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Longer than the page waits after a click before it tells Gas. */
const quiet = () => wait(700);
const open = async (p: Phone, id = ID, params: object = {}) => {
  const f = p.file(id, params);
  await f.mount();
  if (f.page().url().endsWith(PATHS.signIn)) await f.signIn();
  else f.loaded();
  await until("a card", () => f.card());
  return f;
};
const edit = (p: Phone, more: object, ids = [ID]) => p.data.acgmeCaseStore.update((l) => l.map((c) => (ids.includes(c.caseId) ? { ...c, ...more } : c)));
const row = (f: Tab, label: string) => (f.card().card.rows as MatchRow[]).find((r) => r.label === label);
const says = (f: Tab, label: string) => [row(f, label)?.status, row(f, label)?.why, f.card().card.ready];
const readCard = async (f: Tab) => {
  const { card } = f.card();
  f.card().onReadAgain();
  await until("read again", () => f.card() && f.card().card !== card);
};
const mouse = async (f: Tab, words: string) => {
  const box = f.page().locator(`label:text-is("${words}") input`).first();
  await box.scrollIntoViewIfNeeded();
  const b = (await box.boundingBox())!;
  await f.page().mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};
const readList = async (p: Phone, f: Tab, id = ID) => {
  await f.page().waitForURL(`**${PATHS.list}`);
  f.loaded();
  await until("filed", () => p.status(id)?.status === "filed");
};
/** A tap on Submit with the card shut: nothing goes out. */
const shut = async (p: Phone, f: Tab) => {
  assert.equal(f.card().card.ready, false);
  await f.card().onSubmit();
  await wait(150);
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
};
/** Runs in ACGME's page once it is drawn. `named`: the element with these words. */
const NAMED = `var named = function (what, t) { return [].filter.call(document.querySelectorAll(what), function (x) { return x.textContent.trim() === t; })[0]; };`;
const then = (code: string) => (h: string) => h.replace("</body>", `<script>(function () { ${NAMED} ${code} })();</script></body>`);
const also = (field: string) => (h: string) => h.replace('<button type="submit">', `${field}<button type="submit">`);
const js = (f: Tab, code: string) => f.page().evaluate(`(() => { ${NAMED} ${code} })()`);
const BOX = (words: string) => `named("label", "${words}").querySelector("input")`;

/* S-329 */

const LINES = "Specialized vascular access";
/** Two names that could each be Gas's "Arterial line": Gas offers no spelling, so only the tick can settle it. */
const TWO = (h: string) => h.replace(">Access A<", ">Arterial line, radial<").replace(">Access B<", ">Arterial line, femoral<");
const [RADIAL, FEMORAL] = ["Arterial line, radial", "Arterial line, femoral"];
const LINE = { vascularAccess: ["Arterial line"] };

test("S-329 (D-13): the form lacks Gas's word: only the resident's own tick there opens Submit, the card says both words, and one Submit files the case", async (t) => {
  const p = await phone(t, [ID], { form: TWO });
  await edit(p, LINE);
  await p.data.acgmeSpellingStore.load();
  const f = await open(p);
  assert.deepEqual(says(f, LINES), ["set", "Not offered on the form: Arterial line", false]);
  await shut(p, f);
  for (const code of [`${BOX(RADIAL)}.checked = true`, `${BOX(RADIAL)}.click()`, `named("label", "${RADIAL}").click()`]) {
    await js(f, `${BOX(RADIAL)}.checked = false; ${code}`);
    await readCard(f);
    assert.deepEqual(says(f, LINES), ["check", `Not offered on the form: Arterial line · page: ${RADIAL}`, false], code);
    await shut(p, f);
  }
  // The page's own box beside the resident's: still not only theirs.
  await mouse(f, FEMORAL);
  await quiet();
  await shut(p, f);
  await mouse(f, RADIAL);
  await f.ready();
  assert.deepEqual(says(f, LINES), ["match", `Not offered on the form: Arterial line. You ticked ${FEMORAL} there instead.`, true]);
  assert.deepEqual([row(f, LINES)?.by, row(f, LINES)?.offer], ["resident", undefined]);
  await readCard(f);
  assert.equal(f.card().card.ready, true, "Read the page again keeps the tick");
  await quiet();
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined], "the tick sends nothing");
  assert.deepEqual(p.data.acgmeSpellingStore.snapshot().data, [], "and no pair is remembered");
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  await readList(p, f);
  // The mock keeps its own words for the boxes: Access B is the second one.
  assert.deepEqual([p.mock.submits, p.mock.entries[0].values[LINES]], [1, ["Access B"]]);
  assert.deepEqual((p.data.acgmeCaseStore.snapshot().data[0] as unknown as typeof LINE).vascularAccess, ["Arterial line"], "the case keeps Gas's word");
});

test("S-329 (D-13): the tick taken off, put back by the page, or made for another word is no answer, and one the page swaps before the press stops it", async (t) => {
  const p = await phone(t, [ID]);
  await edit(p, { airwayTechniques: ["Mask"], ...LINE, monitoring: ["TEE"] });
  const f = await open(p);
  assert.equal(f.card().card.toSet, 3);
  for (const words of ["Technique A", "Access A", "Monitor A"]) {
    assert.equal(f.card().card.ready, false);
    await mouse(f, words);
    await quiet();
  }
  await f.ready();
  await mouse(f, "Access A");
  await until("shut", () => !f.card().card.ready);
  await js(f, `${BOX("Access A")}.click()`);
  await readCard(f);
  assert.equal(row(f, LINES)?.status, "check");
  await shut(p, f);
  await mouse(f, "Access A"); // off
  await mouse(f, "Access A"); // on
  await f.ready();
  // Another word in Gas, which the form lacks too: the tick was not made for it.
  await f.card().onWords("vascularAccess", "vascularAccess", ["PA catheter"]);
  await until("a new card", () => f.card() && row(f, LINES)?.status === "check");
  await shut(p, f);
  await mouse(f, "Access A");
  await mouse(f, "Access A");
  await f.ready();
  await js(f, `${BOX("Access A")}.checked = false; ${BOX("Access B")}.checked = true;`);
  await f.card().onSubmit();
  await until("stopped", () => f.said().includes("Gas pressed nothing: these fields changed after you checked them: vascularAccess."));
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
});

test("S-329, D-72: Submit all stops at a case whose word the form lacks; the tick makes it ready and sends nothing, and the resident's Submit does, once", async (t) => {
  const p = await phone(t, [ID, SECOND]);
  await edit(p, LINE, [SECOND]);
  const f = await open(p);
  f.card().onSubmitAll();
  f.said();
  await until("the first is sent", () => p.mock.submits === 1);
  await readList(p, f);
  await until("the second opens", () => (f.said(), p.replaced.length));
  const g = await open(p, SECOND, Object.fromEntries(new URL(p.replaced[0], p.mock.url).searchParams));
  g.said();
  await mouse(g, "Access A");
  await g.ready();
  g.said();
  await quiet();
  g.said();
  assert.deepEqual([p.mock.submits, p.status(SECOND)], [1, undefined]);
  void g.card().onSubmit();
  await until("sent", () => p.mock.submits === 2);
  await readList(p, g, SECOND);
  assert.equal(p.mock.submits, 2);
});

/* S-324 */

test("S-324: the open list does not show the case yet: Check again on the same page opens the list afresh and files it, with one submission", async (t) => {
  let late = true;
  const p = await phone(t, [ID], { list: (h) => (late ? h.replace(ID, "G-ZZZZ9") : h) });
  const f = await open(p);
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  // The answer to Submit leads to the list by itself: going there before it has come, the two meet and one is broken off (gates r13, r16).
  await f.page().waitForURL(`**${PATHS.list}`);
  await f.go(PATHS.list);
  const note = `${ID} is not on this list yet. Wait a moment, then tap Check again.`;
  await until("not yet", () => f.said().includes(note));
  const { key } = f.tab();
  // Another page of the list, drawn in place: the tap reads it where it is.
  await f.page().evaluate(`document.querySelector("tbody td").textContent = "M-0100"`);
  await f.press("Check again");
  await quiet();
  assert.equal(f.tab().key, key, "a page Gas has not read is read, not left");
  // The same page once more: a new one, which is still too early.
  await f.press("Check again");
  await until("a new tab", () => f.tab().key !== key);
  assert.equal(f.tab().props.start, p.mock.url + PATHS.list);
  await f.mount();
  f.loaded();
  await quiet(); // the note is the one before until this page is read
  assert.ok(f.said().includes(note));
  late = false;
  assert.equal(p.status()?.status, "submitted");
  const before = f.tab().key;
  await f.press("Check again");
  await until("a new tab", () => f.tab().key !== before);
  await f.mount();
  f.loaded();
  await until("filed", () => p.status()?.status === "filed");
  assert.deepEqual([p.mock.submits, p.mock.entries.length], [1, 1]);
});

test("S-324: a tap that ACGME's page never answered with a list does not open the list afresh when that list comes back by itself", async (t) => {
  let page = "";
  const p = await phone(t, [ID], { filing: { [ID]: submitted }, list: (h) => (page ? h.replace(/<table>[^]*<\/table>/, page) : h) });
  p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": "G-ZZZZ9", "Case Date": DAY } });
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  await f.go(PATHS.list);
  const note = `${ID} is not on this list yet. Wait a moment, then tap Check again.`;
  await until("not yet", () => f.said().includes(note));
  const { key } = f.tab();
  page = '<input type="password">';
  await f.page().goto(p.mock.url + PATHS.list);
  await f.press("Check again");
  await until("refused", () => !f.said().includes(note));
  page = "";
  await f.go(PATHS.list);
  await until("read", () => f.said().includes(note));
  assert.equal(f.tab().key, key, "the page that just loaded is kept");
  // The next tap is one again.
  await f.press("Check again");
  await until("a new tab", () => f.tab().key !== key);
  assert.deepEqual([p.mock.submits, p.status()?.status], [0, "submitted"]);
});

/* S-644 */

test("S-644: ACGME's list draws no table: from the second read of that page Not on ACGME is offered, it asks, and nothing is sent; another page offers nothing", async (t) => {
  let page = "<p>You have no cases.</p>";
  const p = await phone(t, [ID], { filing: { [ID]: submitted }, list: (h) => h.replace(/<table>[^]*<\/table>/, page) });
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  await f.go(PATHS.entry);
  await f.go(PATHS.entry);
  assert.ok(!f.titles().includes("Not on ACGME"), "the entry form has no table either");
  const note = "No case table found. Open your ACGME case list and try again.";
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  await f.go(PATHS.list);
  await until("read", () => f.said().includes(note));
  assert.ok(!f.titles().includes("Not on ACGME"), "it may still be loading");
  await f.go(PATHS.list);
  await wait(700);
  assert.ok(!f.titles().includes("Not on ACGME"), "read again at once: a script may still be drawing the list");
  t.mock.timers.tick(LIST_DRAWN_MS);
  await f.go(PATHS.list);
  await until("offered", () => f.titles().includes("Not on ACGME"));
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status], [1, "submitted"], "it asks");
  // A list that asks for the password again says nothing of the case.
  page = '<input type="password">';
  await f.go(PATHS.list);
  await until("refused", () => f.said().includes("Open your ACGME case list to confirm this submission."));
  assert.ok(!f.titles().includes("Not on ACGME"));
  page = "";
  await f.go(PATHS.list);
  await until("read", () => f.said().includes(note));
  t.mock.timers.tick(LIST_DRAWN_MS);
  await f.go(PATHS.list);
  await until("offered", () => f.titles().includes("Not on ACGME"));
  p.asked.yes = true;
  await f.press("Not on ACGME");
  assert.deepEqual([p.status(), p.mock.submits], [{ status: "ready", pressed: true }, 0]);
});

/* S-645 */

/** The page's own script refuses the form while the field `name` has no answer, as jQuery validation does. */
const REFUSES = (name: string) =>
  then(`document.forms[0].addEventListener("submit", function (e) { if (!new FormData(document.forms[0]).get("${name}")) e.preventDefault(); }, true);`);
const LIST = (mark: string) => `<div><label>Case complexity <select name="cx" ${mark}><option value="">Select…</option><option value="1">Low</option><option value="2">Medium</option></select></label></div>`;
const SHIFT = (mark: string) => `<div ${mark}><label><input type="radio" name="cx" value="d">Day</label><label><input type="radio" name="cx" value="n">Night</label></div>`;

for (const [name, field, label, answer] of [
  ["ARIA's mark", LIST('aria-required="true"'), "Case complexity", async (f: Tab) => (await f.page().locator("select[name=cx]").focus(), f.page().keyboard.press("L"))],
  [".NET's mark", LIST('data-val="true" data-val-required="Required."'), "Case complexity", async (f: Tab) => (await f.page().locator("select[name=cx]").focus(), f.page().keyboard.press("L"))],
  ["ARIA's mark around the buttons", SHIFT('role="radiogroup" aria-required="true"'), "Day / Night", (f: Tab) => mouse(f, "Night")],
  [".NET's mark on the first button", SHIFT("").replace('value="d"', 'value="d" data-val="true" data-val-required="Required."'), "Day / Night", (f: Tab) => mouse(f, "Night")],
] as const)
  test(`S-645: a required field with ${name} is to set, so the page never refuses the press; the answer there is seen and the case is sent, once`, async (t) => {
    const p = await phone(t, [ID], { form: (h) => REFUSES("cx")(also(field)(h)) });
    const f = await open(p);
    assert.deepEqual(says(f, label), ["set", "ACGME's page needs this, and Gas does not fill it in.", false]);
    assert.equal(f.card().card.toSet, 1);
    await shut(p, f);
    await answer(f);
    await f.ready();
    void f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
  });

test("S-645: a mark the page puts on after the card was read stops the press; marks that ask for nothing stop nothing", async (t) => {
  const mark = 'data-val="true" data-val-required="Required."';
  const p = await phone(t, [ID], {
    form: (h) =>
      also(`<label><input type="checkbox" name="res" value="true" ${mark}>Research case</label><input type="hidden" name="Key" ${mark}>
        <div hidden>${LIST(mark).replaceAll("cx", "off").replace("Case complexity", "Not on screen")}</div>
        <label>Switched off <input name="dis" disabled aria-required="true"></label>
        <fieldset aria-required="true"><legend>Shift</legend><label><input type="checkbox" name="s1" checked>Day</label><label><input type="checkbox" name="s2">Night</label></fieldset>
        ${LIST("")}`)(h),
  });
  const f = await open(p);
  assert.equal(f.card().card.ready, true, JSON.stringify(f.card().card.rows.filter((r: MatchRow) => r.status !== "match")));
  await f.page().evaluate(`document.querySelector("[name=cx]").setAttribute("aria-required", "true")`);
  await f.card().onSubmit();
  await until("the reason", () => f.said().includes("Gas pressed nothing: ACGME's page still needs Case complexity."));
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
});

const OTHER = "If other, say which";
for (const [name, mark] of [["ARIA's mark", 'aria-required="true"'], [".NET's mark", 'data-val="true" data-val-required="Required."']] as const) {
  test(`S-645: a field with ${name} that is not drawn stops nothing though its label is on screen: the case is sent, once`, async (t) => {
    const p = await phone(t, [ID], {
      form: (h) =>
        then(`named("label", "Neuraxial site").control.outerHTML = '<select id="' + named("label", "Neuraxial site").htmlFor + '" style="display:none" ${mark}><option value="">Select</option><option value="1">Site A</option></select>';`)(
          also(`<label for="o1">${OTHER}</label><input id="o1" style="display:none" ${mark}>
            <label for="o2">Unseen</label><input id="o2" style="visibility:hidden" ${mark}>
            <label for="o3">Folded</label><div hidden><select id="o3" ${mark}><option value="">Select</option></select></div>
            <label for="o4">Flat</label><textarea id="o4" style="box-sizing:border-box;width:0;height:0;border:0;padding:0" ${mark}></textarea>
            <label for="o5"></label><input type="radio" name="o5" id="o5" style="display:none" ${mark}>`)(h),
        ),
    });
    const f = await open(p);
    assert.deepEqual((f.card().card.rows as MatchRow[]).filter((r) => r.status !== "match").map((r) => r.label), []);
    assert.equal(f.card().card.ready, true);
    void f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
    await readList(p, f);
    assert.equal(p.mock.submits, 1);
  });

  test(`S-645: the same field with ${name}, drawn after the card was read, stops the press and is to set; buttons drawn only by their labels are asked too`, async (t) => {
    const p = await phone(t, [ID], {
      form: also(`<label for="oth">${OTHER}</label><input id="oth" name="oth" style="display:none" ${mark}>
        <style>.drawn input { display: none }</style><div id="drawn" hidden>${SHIFT(`class="drawn" role="radiogroup" ${mark}`).replaceAll("<input", `<input ${mark}`)}</div>`),
    });
    const f = await open(p);
    assert.equal(f.card().card.ready, true);
    await js(f, `document.querySelector("#oth").style.display = ""; document.querySelector("#drawn").hidden = false;`);
    await f.card().onSubmit();
    await until("the reason", () => f.said().includes(`Gas pressed nothing: ACGME's page still needs ${OTHER}`));
    assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
    await f.press("Check the form again");
    await until("a card", () => f.card());
    const needs = "ACGME's page needs this, and Gas does not fill it in.";
    assert.deepEqual([says(f, OTHER), says(f, "Day / Night")], [["set", needs, false], ["set", needs, false]]);
    await f.type("#oth", "x");
    await until("typed", () => !row(f, OTHER));
    await shut(p, f);
    await f.page().click('label:text-is("Night")');
    await f.ready();
    void f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
  });
}

test("S-645: a field Gas leaves blank with .NET's mark is the resident's to set", async (t) => {
  const p = await phone(t, [ID], { form: then(`named("label", "Neuraxial site").control.setAttribute("data-val-required", "Required.");`) });
  const f = await open(p);
  assert.deepEqual(says(f, "Neuraxial site"), ["set", "ACGME's page needs this, and Gas has no value for it", false]);
  await f.pick("Neuraxial site", 1);
  await f.ready();
});

/* S-658 */

test("S-658 (1): the page refused the press and loads nothing: Check again comes on after a minute and opens the list, and nothing is sent again", async (t) => {
  const minutes: (() => void)[] = [];
  const real = globalThis.setTimeout;
  t.after(() => void (globalThis.setTimeout = real));
  globalThis.setTimeout = ((run: () => void, ms?: number, ...more: unknown[]) => (ms === NO_ANSWER_MS ? void minutes.push(run) : real(run, ms, ...more))) as typeof setTimeout;
  const p = await phone(t, [ID], { form: then(`document.forms[0].addEventListener("submit", function (e) { e.preventDefault(); });`) });
  const f = await open(p);
  const others = minutes.length; // the screen looks at the day each minute
  await f.card().onSubmit();
  await until("submitted", () => p.status()?.status === "submitted" && !("awaitingReply" in p.status()!));
  const check = () => (f.said(), f.titles().includes("Check again") && !f.off("Check again"));
  assert.equal(check(), false, "a form on its way is not cut off");
  assert.match(f.said(), /ACGME's page can take up to a minute to answer\. Sign in below if ACGME asks, then tap Check again/);
  assert.equal(minutes.length, others + 1);
  minutes[others]();
  assert.equal(check(), true);
  assert.doesNotMatch(f.said(), /up to a minute/);
  await f.press("Check again");
  await f.mount();
  f.loaded();
  await until("read", () => f.said().includes("No cases are shown on this page yet."));
  assert.deepEqual([p.mock.submits, p.status()?.status], [0, "submitted"]);
});

test("S-658 (2): Gas has no value and the page's own stands in a list that is switched off: it is left there, and the card says what to do, which settles it", async (t) => {
  const p = await phone(t, [ID], { lists: { sites: ["Main OR"], attendings: ["Attending A", "Attending B"], chosen: 1 }, form: then(`named("label", "Attending").control.disabled = true;`) });
  await edit(p, { attending: "" });
  const f = await open(p);
  const why = "No value in Gas. ACGME's page has Attending B and does not let you change it. If that is right, tap Edit this case and enter it there.";
  assert.deepEqual(says(f, "Attending"), ["set", why, false]);
  await readCard(f);
  assert.deepEqual(says(f, "Attending"), ["set", why, false], "it was not cleared");
  await shut(p, f);
  await edit(p, { attending: "Attending B" });
  await f.press("Update form");
  await until("a card", () => f.card());
  assert.equal(f.card().card.ready, true);
});

test("S-658 (3): a required tick box in a set with other fields is named by its own words, and a set of its own kind by its legend", async (t) => {
  const p = await phone(t, [ID], {
    form: also(`<fieldset><legend>Case details</legend><label>Notes <input name="n"></label><label><input type="checkbox" name="ok" required>I was present</label></fieldset>
      <fieldset><legend>Shift</legend><label><input type="radio" name="sh" required>Day</label><label><input type="radio" name="sh">Night</label></fieldset>`),
  });
  const f = await open(p);
  assert.deepEqual((f.card().card.rows as MatchRow[]).filter((r) => r.status === "set").map((r) => r.label), ["I was present", "Shift"]);
  f.card().onShowMe(row(f, "I was present"));
  await f.page().waitForFunction("document.activeElement.name === 'ok'");
  await mouse(f, "I was present");
  await mouse(f, "Day");
  await f.ready();
});

test("S-658 (3): a group in a set with another field is listed once, by its legend, also one that Gas knows", async (t) => {
  const p = await phone(t, [ID], {
    form: (h) =>
      then(`var set = named("legend", "Difficult airway").parentElement; set.insertAdjacentHTML("beforeend", "<label>Other <input></label>"); set.querySelector("input").required = true;`)(
        also(`<fieldset aria-required="true"><legend>Shift</legend><label><input type="checkbox" name="sh">Day</label><label><input type="checkbox" name="sh">Night</label><label>Other <input></label></fieldset>
          <fieldset aria-required="true"><legend>Role</legend><label><input type="checkbox" name="r1">Lead</label><label><input type="checkbox" name="r2">Assist</label><label>Other <input></label></fieldset>`)(h),
      ),
  });
  const f = await open(p);
  assert.deepEqual((f.card().card.rows as MatchRow[]).filter((r) => r.status === "set").map((r) => r.label), ["Difficult airway", "Shift", "Role"]);
  for (const words of ["Anticipated", "Night", "Lead"]) await mouse(f, words);
  await f.ready();
});

test("S-658 (5): text typed in a required field Gas does not know is seen with no other tap, and so is text taken out; typing elsewhere brings no reading", async (t) => {
  const p = await phone(t, [ID], { form: also('<label>Room <input name="room" required></label><label>Notes <input name="notes"></label>') });
  const f = await open(p);
  assert.deepEqual(says(f, "Room"), ["set", "ACGME's page needs this, and Gas does not fill it in.", false]);
  await f.type("[name=room]", "4");
  await f.ready();
  assert.equal(row(f, "Room"), undefined);
  const ran = f.ran.length;
  await f.type("[name=notes]", "x");
  await quiet();
  assert.equal(f.ran.length, ran);
  await f.page().focus("[name=room]");
  await f.page().keyboard.press("Backspace");
  await until("shut", () => !f.card().card.ready);
  await shut(p, f);
});

/** ACGME's page has its own value in a list Gas leaves blank, and the list is switched off. */
const OFF = then(`var x = named("label", "Block site").control; x.selectedIndex = 1; x.disabled = true;`);
const PAGES = "Gas left it blank. ACGME's page has Block A and does not let you change it.";

test("S-658 (7, D-13): the page's own value in a switched-off list Gas leaves blank is shown and does not hold the case; switched on after the card was read, it stops the press and is To check", async (t) => {
  const p = await phone(t, [ID], { form: OFF });
  const f = await open(p);
  assert.deepEqual([says(f, "Block site"), row(f, "Block site")?.by], [["match", PAGES, true], "page"]);
  await js(f, `named("label", "Block site").control.disabled = false;`);
  await f.card().onSubmit();
  await until("stopped", () => f.said().includes("Gas pressed nothing: these fields changed after you checked them: blockSite."));
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
  await f.press("Check the form again");
  await until("a card", () => f.card());
  assert.deepEqual(says(f, "Block site"), ["check", "Gas left it blank · page: Block A", false]);
  await js(f, `named("label", "Block site").control.disabled = true;`);
  await readCard(f);
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.equal(p.mock.entries[0].values["Block site"], undefined, "a switched-off list is not sent");
});

test("S-658 (7), D-72: Submit all does not send a later case with a value of the page's own that the resident has not seen", async (t) => {
  let off = false;
  const p = await phone(t, [ID, SECOND], { form: (h) => (off ? OFF(h) : h) });
  const f = await open(p);
  f.card().onSubmitAll();
  f.said();
  await until("the first is sent", () => p.mock.submits === 1);
  off = true;
  await readList(p, f);
  await until("the second opens", () => (f.said(), p.replaced.length));
  const g = await open(p, SECOND, Object.fromEntries(new URL(p.replaced[0], p.mock.url).searchParams));
  await g.ready();
  g.said();
  await quiet();
  assert.match(g.said(), new RegExp(`Submit all stopped at ${SECOND}: ACGME's page has a value on it that Gas did not put there\\. Check it below, then tap Submit in Gas\\. 1 of 2 filed\\.`));
  assert.deepEqual([p.mock.submits, p.status(SECOND)], [1, undefined]);
  void g.card().onSubmit();
  await until("sent", () => p.mock.submits === 2);
});

/* S-646 */

test("S-646 (1): a page that loads and then closes, three times in a row, is not opened again; one that stayed for a minute starts the count anew", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const p = await phone(t, [ID]);
  const f = p.file(ID);
  await f.mount();
  f.loaded();
  t.mock.timers.tick(STAYED_MS);
  for (const n of [1, 2]) {
    await f.die();
    assert.ok(f.said().includes(PAGE_CLOSED), String(n));
    await f.mount();
    f.loaded();
  }
  await f.die();
  assert.equal(f.tab(), undefined, "no fourth tab");
  assert.ok(f.said().includes(KEEPS_CLOSING));
  assert.deepEqual([p.status(), p.mock.submits], [undefined, 0]);
});

for (const [name, state] of [["submitted", submitted], ["held", heldBy]] as const)
  test(`S-646 (2): a ${name} case whose label the list showed is not offered Not on ACGME, also when it is left and opened again`, async (t) => {
    const p = await phone(t, [ID], { filing: { [ID]: state } });
    p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": ID, "Case Date": "2026-11-02" } });
    const f = p.file(ID);
    await f.mount();
    await f.signIn();
    assert.equal(f.titles().includes("Not on ACGME"), name === "held");
    await f.go(PATHS.list);
    await until("seen", () => /could not (verify|match)/.test(f.said()));
    f.leave();
    const g = p.file(ID);
    assert.ok(!g.titles().includes("Not on ACGME"), "before a list is read");
    p.mock.entries[0].values["Case ID"] = "G-ZZZZ9";
    await g.mount();
    g.loaded();
    await until("another page", () => /is not on this/.test(g.said()));
    assert.ok(!g.titles().includes("Not on ACGME"));
    // On the right day it is filed as ever.
    p.mock.entries[0].values = { "Case ID": ID, "Case Date": DAY };
    await g.go(PATHS.list);
    await until("filed", () => p.status()?.status === "filed");
    assert.equal(p.mock.submits, 0);
  });

/* S-697 */

/** What a list that says how many cases it has writes under its table, as ACGME's own might. */
const COUNT = (n: number, of = n) => `<div>Showing ${n ? 1 : 0} to ${n} of ${of} entries</div>`;

for (const [name, state] of [["submitted", submitted], ["held", heldBy]] as const)
  test(`S-697: the entry of a ${name} case is deleted on ACGME: Not on ACGME is offered again once a page that says it holds the whole list lacks it, and it asks`, async (t) => {
    let under = "";
    const p = await phone(t, [ID], { filing: { [ID]: state }, list: (h) => h.replace("</body>", `${under}</body>`) });
    p.mock.entries.push({ caseNumber: "M-0008", values: { "Case ID": "G-ZZZZ9", "Case Date": DAY } }, { caseNumber: "M-0009", values: { "Case ID": ID, "Case Date": "2026-11-02" } });
    const f = p.file(ID);
    await f.mount();
    await f.signIn();
    await f.go(PATHS.list);
    await until("seen", () => /could not (verify|match)/.test(f.said()));
    p.mock.entries.pop();
    f.leave();
    const g = p.file(ID);
    await g.mount();
    // Each of these can be one page of more, or a list that something on it narrows.
    for (const more of [
      "",
      COUNT(1, 2),
      "<div>Showing 2 to 2 of 2 entries</div>",
      COUNT(1).replace("entries", "entries (filtered from 2 total entries)"),
      COUNT(1) + '<input value="2026">',
      COUNT(1) + "<select><option>2026</option><option>2025</option></select>",
      COUNT(1) + "<select><option>1</option><option>2</option></select>",
      COUNT(1) + '<label><input type="checkbox" checked>This year</label>',
      COUNT(1) + '<a href="?year=2025">2025</a><a href="?year=2026">2026</a>',
    ]) {
      under = more;
      await g.go(PATHS.list);
      await quiet();
      assert.ok(!g.titles().includes("Not on ACGME"), more);
    }
    under = COUNT(1) + '<input type="search"><select><option>10</option><option>All</option></select>';
    await g.go(PATHS.list);
    await until("offered", () => g.titles().includes("Not on ACGME"));
    assert.match(g.said(), new RegExp(`Your list showed ${ID} before and no longer does\\.`));
    await g.press("Not on ACGME");
    assert.deepEqual([p.asked.times, p.status()?.status], [1, name], "it asks");
    // Seen once more on another page: not offered.
    p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": ID, "Case Date": "2026-11-02" } });
    await g.go(PATHS.list);
    await until("taken back", () => !g.titles().includes("Not on ACGME"));
    p.mock.entries.pop();
    under = "";
    await g.go(PATHS.list);
    await quiet();
    assert.ok(!g.titles().includes("Not on ACGME"), "seen again, so a page that does not say it is all says nothing");
    under = COUNT(1);
    await g.go(PATHS.list);
    await until("offered", () => g.titles().includes("Not on ACGME"));
    p.asked.yes = true;
    await g.press("Not on ACGME");
    assert.deepEqual([p.asked.times, p.status()?.status, p.mock.submits], [2, "ready", 0]);
  });

for (const [name, state] of [["submitted", submitted], ["held", heldBy]] as const)
  test(`S-697 (D-13): once the entry of a ${name} case is gone from the list, no later page and no second visit lets the case go without the question`, async (t) => {
    let [under, rows] = [COUNT(1), ""];
    const p = await phone(t, [ID], { filing: { [ID]: state }, list: (h) => h.replace("</tbody>", `${rows}</tbody>`).replace("</body>", `${under}</body>`) });
    p.mock.entries.push({ caseNumber: "M-0008", values: { "Case ID": "G-ZZZZ9", "Case Date": DAY } }, { caseNumber: "M-0009", values: { "Case ID": ID, "Case Date": "2026-11-02" } });
    let f = p.file(ID);
    const visit = async (from: string) => {
      if (from === "again") {
        f.leave();
        f = p.file(ID);
        await f.mount();
      }
      await f.go(PATHS.list);
      await quiet();
    };
    /** Not offered, or it asks. */
    const asks = async (what: string) => {
      const { times } = p.asked;
      const offered = f.titles().includes("Not on ACGME");
      if (offered) await f.press("Not on ACGME");
      assert.deepEqual([p.asked.times - times, p.status()?.status], [offered ? 1 : 0, name], what);
      return offered;
    };
    await f.mount();
    await f.signIn();
    await visit("here");
    assert.equal(await asks("the list shows it"), false);
    p.mock.entries.pop();
    await visit("here");
    assert.ok(await asks("gone"));
    // A page Gas cannot read, then one that does not say it is all.
    [under, rows] = ["", '<tr><td colspan="2">Loading</td></tr>'];
    await visit("here");
    await asks("a table Gas cannot read");
    rows = "";
    await visit("here");
    await asks("a page of the list");
    await visit("again");
    assert.equal(await asks("opened again, on one page of the list"), false);
    under = COUNT(1);
    await visit("again");
    assert.match(f.said(), new RegExp(`Your list showed ${ID} before and no longer does\\.`));
    assert.ok(await asks("opened again, on the whole list"));
    p.asked.yes = true;
    await f.press("Not on ACGME");
    assert.deepEqual([p.status()?.status, p.data.seenOnList.has(ID), p.mock.submits], ["ready", false, 0], "a later entry of it starts anew");
  });

test("S-697 (D-13): a list page that shows in any way that it is one part of the list is not the whole list, whatever its count says", async (t) => {
  let more = "";
  const p = await phone(t, [ID], { list: (h) => h.replace("</body>", `${COUNT(1)}${more}</body>`) });
  p.mock.entries.push({ caseNumber: "M-0008", values: { "Case ID": "G-ZZZZ9", "Case Date": DAY } });
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  const mode = hostModeFor(true, p.mock.url);
  assert.ok(mode.kind === "mock");
  const script = buildListReadScript(fieldMap, mode.site);
  const whole = async (words: string, hash = "") => {
    more = words;
    await f.page().goto("about:blank");
    await f.page().goto(p.mock.url + PATHS.list + hash);
    const m = parseListMessage(await f.page().evaluate(`(() => { var said; window.ReactNativeWebView = { postMessage: function (m) { said = m; } }; ${script} return said; })()`));
    assert.ok(m?.type === "list" && m.rows.length === 1, words);
    return m.whole === true;
  };
  for (const all of [
    "",
    "<footer>© 2026 Synthetic. Copyright © 2000-2026.</footer>",
    `<nav><a href="${PATHS.list}" aria-current="page">Cases</a><a href="${PATHS.entry}?new=1">Add a case</a><a href="#">Sign out</a></nav>`,
    '<a href="#">Previous</a><a href="#">1</a><a href="#">Next</a><button>Print</button>',
    '<input type="hidden" name="__RequestVerificationToken" value="a2026b"><input type="hidden" name="q" value="">',
    '<label>Search: <input type="search"></label><label>Show <select><option>10</option><option>All</option></select> entries</label>',
    '<select><option value="">All years</option><option>2026</option></select>',
  ])
    assert.equal(await whole(all), true, all);
  for (const part of [
    '<a href="?year=2025">Earlier</a>',
    "<h2>Academic year 2026-2027</h2>",
    '<a href="#">2025</a><a href="#">2026</a>',
    '<footer>© 2026</footer><a href="#">2025</a>',
    '<div role="tablist"><button role="tab">Mine</button><button role="tab">Others</button></div>',
    "<button>This year</button><button>Last year</button>",
    '<button aria-haspopup="true">Main OR</button>',
    '<div role="combobox">Main OR</div>',
    "<p>Cases from 07/01/2026 to 06/30/2027</p>",
    "<p>Cases from 7/1/26 to 6/30/27</p>",
    "<p>AY26-27</p>",
    '<input type="hidden" name="year" value="2026">',
    '<input type="hidden" name="site" value="4">',
    '<button aria-pressed="true">Main OR</button>',
    "<button>Last 30 days</button>",
    '<button aria-label="Academic year"></button>',
    '<input type="button" value="Year: 2026">',
    '<table><tr><td><a href="#">2025</a></td><td><a href="#">2026</a></td></tr></table>',
    '<select><option value="">This year</option><option value="1">Last year</option></select>',
    '<select><option value="">Current</option><option value="1">Graduated</option></select>',
    '<label><input type="checkbox">With those of other programs</label>',
    '<label><input type="radio" name="r">Mine</label>',
    '<a href="#">Archived cases</a>',
    "<button>Filters</button>",
    '<a href="#">View all</a>',
  ])
    assert.equal(await whole(part), false, part);
  assert.equal(await whole("", "#/list?from=1"), false, "an address that narrows it");
});

test("S-697: the deleted entry was the only one: a list that says it is empty offers Not on ACGME from the second read", async (t) => {
  let page = "";
  const p = await phone(t, [ID], { filing: { [ID]: submitted }, list: (h) => h.replace("</tbody>", `${page}</tbody>`) });
  p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": ID, "Case Date": "2026-11-02" } });
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  await f.go(PATHS.list);
  await until("seen", () => /could not verify/.test(f.said()));
  p.mock.entries.pop();
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const twice = async () => {
    for (let i = 0; i < 2; i++) {
      await f.go(PATHS.list);
      await quiet();
      t.mock.timers.tick(LIST_DRAWN_MS);
    }
  };
  await twice();
  assert.ok(!f.titles().includes("Not on ACGME"), "a table with nothing in it says nothing");
  page = '<tr><td colspan="5">No data available in table</td></tr>';
  await twice();
  assert.ok(f.titles().includes("Not on ACGME"));
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status], [1, "submitted"]);
});

/* S-698 */

/** Switches off what `code` names, as ACGME's page is drawn. */
const switchOff = (code: string) => then(`${code}.disabled = true;`);
const SITE = `named("label", "Site").control`;
const GET = (words: string) => `ACGME's page has this switched off, so ACGME would not get ${words}.`;
const SET_FIRST = "If another field there has to be set first, set it, then tap Read the page again.";

for (const [name, form, label, more, words] of [
  ["list", switchOff(SITE), "Site", {}, "Main OR"],
  ["list in a part of the form", then(`${SITE}.parentElement.outerHTML = "<fieldset disabled>" + ${SITE}.parentElement.outerHTML + "</fieldset>";`), "Site", {}, "Main OR"],
  ["option", switchOff(`[].filter.call(${SITE}.options, function (o) { return o.textContent === "Main OR"; })[0]`), "Site", {}, "Main OR"],
  ["date", switchOff(`named("label", "Case Date").control`), "Case Date", {}, DAY],
  ["button", switchOff(BOX("Anticipated")), "Difficult airway", { difficultAirway: "Anticipated" }, "Anticipated"],
  ["tick box", switchOff(BOX("Access A")), LINES, { vascularAccess: ["Access A", "Access B"] }, "Access A, Access B"],
  ["group of tick boxes that lacks the word", switchOff(`named("legend", "${LINES}").parentElement`), LINES, LINE, "Arterial line"],
] as const)
  test(`S-698 (D-13): a ${name} that ACGME's page has switched off is left alone and To check, with the reason, and Submit stays shut`, async (t) => {
    const p = await phone(t, [ID], { form });
    await edit(p, more);
    const f = await open(p);
    const said = row(f, label);
    const [, why] = says(f, label);
    if (label === LINES && said?.onPage) assert.equal(why, `Gas: Access A, Access B · page: Access B. ACGME's page does not let this be changed.`);
    else assert.deepEqual([said?.status, why, said?.next, said?.onPage], ["check", GET(words), SET_FIRST, null]);
    assert.equal(f.card().card.toCheck, 1);
    await shut(p, f);
    await readCard(f);
    await shut(p, f);
  });

test("S-698: a list that a later field switches on is filled, and sent", async (t) => {
  const p = await phone(t, [ID], {
    form: then(`${SITE}.disabled = true; named("label", "Attending").control.addEventListener("change", function () { ${SITE}.disabled = false; });`),
  });
  const f = await open(p);
  assert.equal(f.card().card.ready, true);
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.equal(p.mock.entries[0].values.Site, "Main OR");
});

test("S-698 (D-13): a field switched off after Gas or the resident set it is To check; after the card was read, it stops the press", async (t) => {
  const p = await phone(t, [ID]);
  await edit(p, { attending: "" });
  const f = await open(p);
  await f.pick("Attending", 2);
  await f.ready();
  for (const [label, words] of [["Site", "Main OR"], ["Case Date", DAY], ["Attending", "Attending B"]]) {
    await js(f, `named("label", "${label}").control.disabled = true;`);
    await f.card().onSubmit();
    await until("stopped", () => /Gas pressed nothing: these fields changed after you checked them/.test(f.said()));
    assert.deepEqual([p.mock.submits, p.status()], [0, undefined], label);
    await f.press("Check the form again");
    await until("a card", () => f.card());
    assert.deepEqual(says(f, label), ["check", GET(words), false]);
    await shut(p, f);
    await js(f, `named("label", "${label}").control.disabled = false;`);
    await readCard(f);
    await f.ready();
  }
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.deepEqual([p.mock.entries[0].values.Site, p.mock.entries[0].values.Attending], ["Main OR", "Attending B"]);
});

test("S-698, S-658: ACGME's own value in a switched-off list is not lost: the same as Gas's it is a match, another is To check", async (t) => {
  const p = await phone(t, [ID], { form: then(`${SITE}.selectedIndex = 1; ${SITE}.disabled = true;`) });
  const f = await open(p);
  assert.deepEqual([row(f, "Site")?.status, f.card().card.ready], ["match", true]);
  await edit(p, { site: "Ambulatory" });
  await f.press("Update form");
  await until("a card", () => f.card());
  assert.deepEqual(says(f, "Site"), ["check", "Gas: Ambulatory · page: Main OR. ACGME's page does not let this be changed.", false]);
  await shut(p, f);
});

/* S-762 */

const BEHIND = (words: string) => `ACGME's form does not send this field, so ACGME would not get ${words}.`;
const YOURSELF = /Tap Submit on ACGME's page yourself, then open your case list there/;
const NAMELESS = `${SITE}.setAttribute("data-was", ${SITE}.name); ${SITE}.removeAttribute("name");`;
const NAME_BACK = `${SITE}.name = ${SITE}.getAttribute("data-was");`;

test("S-762 (D-13): a list with no name on ACGME's form is To check with the reason and Submit stays shut; one that loses its name after the card was read stops the press; with it the case is sent whole", async (t) => {
  // A box with no name that is off sends nothing anyway, so it stops nothing.
  const p = await phone(t, [ID], { form: then(`${NAMELESS} ${BOX("Access B")}.removeAttribute("name");`) });
  await edit(p, { vascularAccess: ["Access A"] });
  const f = await open(p);
  assert.deepEqual(says(f, "Site"), ["check", BEHIND("Main OR"), false]);
  assert.match(row(f, "Site")!.next!, YOURSELF);
  assert.equal(f.card().card.toCheck, 1);
  await shut(p, f);
  await js(f, NAME_BACK);
  await readCard(f);
  await f.ready();
  await js(f, NAMELESS);
  await f.card().onSubmit();
  await until("stopped", () => /Gas pressed nothing: these fields changed after you checked them: site\./.test(f.said()));
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
  await f.press("Check the form again");
  await until("a card", () => f.card());
  assert.deepEqual(says(f, "Site"), ["check", BEHIND("Main OR"), false], "and then the way out is said");
  await js(f, NAME_BACK);
  await readCard(f);
  await f.ready();
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.equal(p.mock.entries[0].values.Site, "Main OR");
});

for (const [name, form, label, more, words] of [
  ["date with no name", then(`named("label", "Case Date").control.removeAttribute("name");`), "Case Date", {}, DAY],
  ["tick box with no name beside one that has it", then(`${BOX("Access B")}.removeAttribute("name");`), LINES, { vascularAccess: ["Access A", "Access B"] }, "all of Access A, Access B"],
  ["list that stands outside the form", then(`document.body.appendChild(${SITE}.parentElement);`), "Site", {}, "Main OR"],
] as const)
  test(`S-762 (D-13): a ${name} is To check, and Submit stays shut`, async (t) => {
    const p = await phone(t, [ID], { form });
    await edit(p, more);
    const f = await open(p);
    assert.deepEqual(says(f, label), ["check", BEHIND(words), false]);
    await shut(p, f);
  });

test("S-762 (D-13): so is one the resident sets there; their own Submit on ACGME's page is the way out, and the case is filed only once the list shows it", async (t) => {
  const p = await phone(t, [ID], { direct: true, form: then(`named("label", "Attending").control.removeAttribute("name");`) });
  await edit(p, { attending: "" });
  const f = await open(p);
  await f.pick("Attending", 2);
  await until("read", () => row(f, "Attending")?.status === "check");
  assert.deepEqual(says(f, "Attending"), ["check", BEHIND("Attending B"), false]);
  await shut(p, f);
  await f.page().click("button[type=submit]");
  await f.page().waitForSelector("text=Saved.");
  f.loaded();
  await until("held", () => p.status()?.status === "held");
  assert.deepEqual([p.mock.submits, p.mock.entries[0].values.Attending], [1, undefined], "the browser leaves it out");
  await f.go(PATHS.list);
  await until("filed", () => p.status()?.status === "filed");
  assert.equal(p.mock.submits, 1);
});

test("S-762: where no field on screen has a name the page sends the form by itself: Gas says nothing, and the names of fields nobody sees do not count", async (t) => {
  const p = await phone(t, [ID], {
    // The mock names its own fields f1, f2 and so on.
    form: (h) =>
      then(`document.querySelectorAll('form [name^="f"]').forEach(function (x) { x.removeAttribute("name"); });`)(
        also('<input type="hidden" name="token" value="x"><input name="unseen" style="display:none">')(h).replace('<button type="submit">', '<button type="submit" name="go">'),
      ),
  });
  const f = await open(p);
  assert.equal(f.card().card.ready, true, f.card().card.summary);
});
