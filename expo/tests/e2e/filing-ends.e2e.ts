/**
 * S-494, S-483, S-608, S-609, S-475: what ACGME's form can refuse, repeat or fill by itself, on the filing screen's own
 * code and the mock host. Synthetic cases only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import { KEEPS_CLOSING, learnPage, LIST_DRAWN_MS, onTabMessage, PAGE_CLOSED, readAgain, startFlow, STAYED_MS, type Effect, type Flow, type FlowContext } from "../../content/acgme/filingFlow";
import type { MatchRow } from "../../content/acgme/matchCard";
import { row as caseRow, submitted } from "../helpers/cases";
import { DAY, phone, pickByKeys, until } from "../helpers/filingPhone";
import { PATHS } from "../mock-acgme/pages";
import { startMockAcgme } from "../mock-acgme/server";

const [ID, SECOND] = ["G-7K3Q9", "G-AAAA2"];
type Phone = Awaited<ReturnType<typeof phone>>;
type Tab = ReturnType<Phone["file"]>;

const settle = () => new Promise((r) => setTimeout(r, 250));
/** The browser reads quick keys as one word. */
const quiet = () => new Promise((r) => setTimeout(r, 1200));
const open = async (p: Phone, id = ID, params: object = {}) => {
  const f = p.file(id, params);
  await f.mount();
  if (f.page().url().endsWith(PATHS.signIn)) await f.signIn();
  else f.loaded();
  await until("a card", () => f.card());
  return f;
};
const edit = (p: Phone, more: object) => p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, ...more })));
const row = (f: Tab, label: string) => (f.card().card.rows as MatchRow[]).find((r) => r.label === label);
const says = (f: Tab, label: string) => [row(f, label)?.status, row(f, label)?.why, f.card().card.ready];
const readCard = async (f: Tab) => {
  const { card } = f.card();
  f.card().onReadAgain();
  await until("read again", () => f.card() && f.card().card !== card);
};
/** The mouse, on a box or button of one group: the `nth` with these words. */
const mouse = async (f: Tab, group: string, words: string, nth = 0) => {
  const box = f.page().locator("fieldset", { has: f.page().locator(`legend:text-is("${group}")`) }).locator(`label:text-is("${words}") input`).nth(nth);
  await box.scrollIntoViewIfNeeded();
  const b = (await box.boundingBox())!;
  await f.page().mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};
const on = (f: Tab, group: string) =>
  f.page().locator("fieldset", { has: f.page().locator(`legend:text-is("${group}")`) }).locator("input").evaluateAll((all) => all.flatMap((x, i) => ((x as HTMLInputElement).checked ? [i] : [])));
const readList = async (p: Phone, f: Tab, id = ID) => {
  await f.page().waitForURL(`**${PATHS.list}`);
  f.loaded();
  await until("filed", () => p.status(id)?.status === "filed");
};
/** Runs in ACGME's page once it is drawn. `named`: the element with these words. */
const then = (code: string) => (h: string) =>
  h.replace("</body>", `<script>(function () { var named = function (what, t) { return [].filter.call(document.querySelectorAll(what), function (x) { return x.textContent.trim() === t; })[0]; }; ${code} })();</script></body>`);

/** A field Gas does not know, which ACGME's page requires. */
const COMPLEXITY = '<div><label>Case complexity <select name="cx" required><option value="">Select…</option><option value="1">Low</option><option value="2">Medium</option></select></label></div>';
const also = (field: string) => (h: string) => h.replace('<button type="submit">', `${field}<button type="submit">`);

test("S-494: a required field Gas does not know: the card names it and Submit is shut; once it is set there, one Submit files", async (t) => {
  const p = await phone(t, [ID], { form: also(COMPLEXITY) });
  const f = await open(p);
  assert.deepEqual(says(f, "Case complexity"), ["set", "ACGME's page needs this, and Gas does not fill it in.", false]);
  assert.equal(f.card().card.toSet, 1);
  f.card().onShowMe(row(f, "Case complexity"));
  await f.page().waitForFunction("document.activeElement.name === 'cx'");
  await f.card().onSubmit();
  await settle();
  assert.deepEqual([p.status(), p.mock.submits, p.ready()], [undefined, 0, [ID]]);
  // The resident's pick there is seen with no other tap (S-529).
  await f.page().locator("select[name=cx]").focus();
  await f.page().keyboard.press("L");
  await f.ready();
  assert.equal(row(f, "Case complexity"), undefined);
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  await readList(p, f);
  assert.equal(p.mock.submits, 1);
});

for (const [name, change, note] of [
  ["starts to require a field", `document.querySelector("[name=cx]").required = true`, "Gas pressed nothing: ACGME's page still needs Case complexity. Set it there, then tap Check the form again."],
  ["does so in a form whose own script checks it", `document.forms[0].noValidate = true; document.querySelector("[name=cx]").required = true`, "Gas pressed nothing: ACGME's page still needs Case complexity. Set it there, then tap Check the form again."],
] as const)
  test(`S-494: after the card was read the page ${name}: Gas presses nothing, says why, and the case stays as it was`, async (t) => {
    const p = await phone(t, [ID], { form: also(COMPLEXITY.replace(" required", "")) });
    const f = await open(p);
    assert.equal(f.card().card.ready, true);
    await f.page().evaluate(change);
    await f.page().evaluate(`window.told = 0; document.addEventListener("invalid", () => window.told++, true)`);
    await f.card().onSubmit();
    await until("the reason", () => f.said().includes(note));
    await settle();
    assert.deepEqual([p.status(), p.mock.submits, p.ready(), await f.page().evaluate("window.told")], [undefined, 0, [ID], 0]);
    // It can still be sent, once.
    await f.page().evaluate(`document.querySelector("[name=cx]").selectedIndex = 1`);
    await f.press("Check the form again");
    await until("a card", () => f.card());
    await f.ready();
    void f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
    await readList(p, f);
  });

test("S-494 (D-13): the page's Submit is switched off, as after a form it sent itself: Gas presses nothing, does not call it submitted, and holds the case", async (t) => {
  const p = await phone(t, [ID]);
  const f = await open(p);
  await f.page().evaluate(`document.querySelector("button[type=submit]").disabled = true`);
  await f.card().onSubmit();
  await until("held", () => p.status()?.status === "held");
  assert.match(f.said(), /Gas could not find one Submit button on the form, so it pressed nothing\./);
  assert.deepEqual([p.mock.submits, p.ready()], [0, []]);
});

test("S-494: a form that leaves the check to its own script: a required field that is not on screen stops nothing", async (t) => {
  const hidden = COMPLEXITY.replace("<div>", "<div hidden>");
  const p = await phone(t, [ID], { form: (h) => also(hidden)(h).replace("<form ", "<form novalidate ") });
  const f = await open(p);
  assert.equal(f.card().card.ready, true);
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
});

test("S-494: a field Gas leaves blank that the page requires is the resident's to set; a value the page refuses is To check", async (t) => {
  const p = await phone(t, [ID], {
    form: then(`named("label", "Neuraxial site").control.required = true; named("legend", "Difficult airway").parentElement.querySelectorAll("input").forEach(function (x) { x.required = true; });
      named("label", "Case ID").control.pattern = "[0-9]+";`),
  });
  const f = await open(p);
  assert.deepEqual(says(f, "Case ID"), ["check", `ACGME's page does not take ${ID}`, false]);
  assert.deepEqual(says(f, "Neuraxial site").slice(0, 2), ["set", "ACGME's page needs this, and Gas has no value for it"]);
  assert.equal(row(f, "Difficult airway")?.status, "set");
  await f.page().evaluate(`document.querySelector("[pattern]").removeAttribute("pattern")`);
  await f.pick("Neuraxial site", 1);
  await mouse(f, "Difficult airway", "Anticipated");
  await f.ready();
  assert.equal(row(f, "Difficult airway")?.why, "Set on ACGME's page: Anticipated");
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.equal(p.mock.entries[0].values["Difficult airway"], "Anticipated");
});

test("S-494: the page's own script refuses the press: the case is submitted, and once a list read does not show it, the confirmed Not on ACGME frees it; nothing is sent by itself", async (t) => {
  let strict = true;
  const refuses = then(`document.forms[0].addEventListener("submit", function (e) { e.preventDefault(); });`);
  const p = await phone(t, [ID, SECOND], { form: (h) => (strict ? refuses(h) : h) });
  p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": "G-ZZZZ9", "Case Date": DAY } });
  const f = await open(p);
  await f.card().onSubmit();
  await until("submitted", () => p.status()?.status === "submitted" && !("awaitingReply" in p.status()!));
  assert.ok(!f.titles().includes("Not on ACGME"), "not before the list was read");
  await f.go(PATHS.list);
  await until("offered", () => f.titles().includes("Not on ACGME"));
  assert.match(f.said(), new RegExp(`${ID} is not on this list yet\\. Wait a moment, then tap Check again\\.`));
  assert.match(f.said(), /If it is on no page of your list, tap Not on ACGME\. It goes back to Ready to file, and Gas sends it only when you tap Submit in Gas\./);
  assert.deepEqual([p.status()?.status, p.ready()], ["submitted", [SECOND]], "a read alone changes nothing");
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status, p.replaced], [1, "submitted", []], "it always asks");
  p.asked.yes = true;
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status, p.replaced, p.mock.submits], [2, "ready", ["/log"], 0]);
  // Submit all from the other case stops here; the resident's own tap sends it, once.
  f.leave();
  strict = false;
  const g = await open(p, SECOND);
  g.card().onSubmitAll();
  g.said();
  await until("the second is sent", () => p.mock.submits === 1);
  await readList(p, g, SECOND);
  await until("the first opens", () => (g.said(), p.replaced.length === 2));
  const h = await open(p, ID, Object.fromEntries(new URL(p.replaced[1], p.mock.url).searchParams));
  await h.ready();
  h.said();
  await settle();
  assert.match(h.said(), new RegExp(`Submit all stopped at ${ID}: Gas filled its form earlier`));
  assert.equal(p.mock.submits, 1);
  void h.card().onSubmit();
  await until("sent", () => p.mock.submits === 2);
  await readList(p, h);
  assert.equal(p.mock.submits, 2);
});

test("S-494: Not on ACGME is not offered for a submitted case whose label the list shows, nor by an empty list, and a list that shows it files it", async (t) => {
  let rows = "";
  const p = await phone(t, [ID], { filing: { [ID]: submitted }, list: (h) => (rows === "all" ? h : h.replace(/<tbody>[^]*<\/tbody>/, `<tbody>${rows}</tbody>`)) });
  const line = (label: string, day: string) => `<tr><td>M-1</td><td>${label}</td><td>${day}</td><td></td><td></td></tr>`;
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  const offered = async (page: string, note: string) => {
    rows = page;
    await f.go(PATHS.list);
    await until(note, () => f.said().includes(note));
    return f.titles().includes("Not on ACGME");
  };
  assert.equal(await offered("", "No cases are shown on this page yet."), false);
  assert.equal(await offered(line("G-ZZZZ9", DAY), "is not on this list yet"), true);
  assert.equal(await offered(line(ID, "2026-11-02"), "Gas could not verify a single entry"), false);
  assert.equal(await offered(line("G-ZZZZ9", DAY), "is not on this list yet"), false, "another page showed its label");
  rows = line(ID, submitted.status === "submitted" ? (submitted.caseDate ?? DAY) : DAY);
  await f.go(PATHS.list);
  await until("filed", () => p.status()?.status === "filed");
  assert.equal(p.mock.submits, 0);
});

/** The option `words` of a group, once more. */
const again = (group: string, words: string) =>
  then(`var set = named("legend", "${group}").parentElement, one = [].filter.call(set.querySelectorAll("label"), function (l) { return l.textContent.trim() === "${words}"; })[0];
    var two = one.cloneNode(true); two.querySelector("input").value = "o9"; set.appendChild(two);`);

for (const [group, words, more] of [
  ["Difficult airway", "Anticipated", { difficultAirway: "Anticipated" }],
  ["Specialized vascular access", "Access A", { vascularAccess: ["Access A", "Access B"] }],
] as const)
  test(`S-483: two choices named ${words} under ${group}: Gas clicks neither, and only the resident's own click settles it`, async (t) => {
    const p = await phone(t, [ID], { form: again(group, words) });
    await edit(p, more);
    const f = await open(p);
    const others = "vascularAccess" in more ? [1] : [];
    assert.deepEqual(await on(f, group), others, "neither is on");
    assert.deepEqual(says(f, group), ["set", `Listed more than once on the form: ${words}. Pick the right one on ACGME's page.`, false]);
    // The page puts one on by itself.
    await f.page().evaluate(`[].filter.call(document.querySelectorAll("label"), (l) => l.textContent.trim() === "${words}")[0].querySelector("input").checked = true`);
    await readCard(f);
    assert.deepEqual(says(f, group).slice(0, 1), ["set"]);
    if (others.length) await mouse(f, group, words); // off again
    await mouse(f, group, words, 1);
    await f.ready();
    assert.deepEqual(await on(f, group), [...others, 2]);
    await readCard(f);
    assert.deepEqual([f.card().card.ready, await on(f, group)], [true, [...others, 2]], "reading again keeps it");
    // The page swaps it for the other one after the card was read.
    const swap = (n: number) =>
      f.page().evaluate(`(() => { const [a, b] = [].filter.call(document.querySelectorAll("label"), (l) => l.textContent.trim() === "${words}").map((l) => l.querySelector("input")); a.checked = ${n === 0}; b.checked = ${n === 1}; })()`);
    await swap(0);
    await f.card().onSubmit();
    await until("stopped", () => f.said().includes("these fields changed after you checked them"));
    assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
    await swap(1);
    await f.press("Check the form again");
    await until("a card", () => f.card());
    void f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
  });

test("S-483: Gas has no value and ACGME's page opens with a choice made: the card says what it is and is not ready until the resident chooses", async (t) => {
  const p = await phone(t, [ID], {
    lists: { sites: ["Main OR"], attendings: ["Attending A", "Attending B"], chosen: 1 },
    form: (h) => h.replace(/(<input type="checkbox" name="f\d+" value="o0")(>General)/, "$1 checked$2"),
  });
  await edit(p, { attending: "", anesthesia: [] });
  const f = await open(p);
  const box = (what: string) => `No value in Gas. ACGME's page had ${what}, and Gas did not see you choose it. If that is right, untick it and tick it again.`;
  const list = "No value in Gas. ACGME's page had Attending B, and Gas did not see you choose it. Pick the right one there. If it is there already, pick another one first.";
  assert.deepEqual(says(f, "Anesthesia type"), ["set", box("General"), false]);
  assert.deepEqual(says(f, "Attending"), ["set", list, false]);
  await readCard(f);
  assert.deepEqual([says(f, "Anesthesia type"), says(f, "Attending")], [["set", box("General"), false], ["set", list, false]], "Read the page again takes it for no answer either");
  await f.pick("Attending", 1);
  await mouse(f, "Anesthesia type", "Spinal");
  await until("read", () => row(f, "Attending")?.status === "match");
  assert.deepEqual(says(f, "Anesthesia type"), ["set", box("General"), false]);
  await mouse(f, "Anesthesia type", "General");
  await f.ready();
  assert.equal(row(f, "Anesthesia type")?.why, "Set on ACGME's page: Spinal");
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.deepEqual([p.mock.entries[0].values["Anesthesia type"], p.mock.entries[0].values.Attending], [["Spinal"], "Attending A"]);
});

test("S-483, S-494: a button the page opened with, in a field it requires and Gas leaves blank, is confirmed by one click on it", async (t) => {
  const p = await phone(t, [ID], { form: then(`named("legend", "Difficult airway").parentElement.querySelectorAll("input").forEach(function (x, n) { x.required = true; x.checked = n === 1; });`) });
  const f = await open(p);
  const why = "ACGME's page needs this, and Gas has no value for it. ACGME's page had Unanticipated, and Gas did not see you choose it. If that is right, tap it there once.";
  assert.deepEqual(says(f, "Difficult airway"), ["set", why, false]);
  await mouse(f, "Difficult airway", "Unanticipated");
  await f.ready();
  assert.equal(row(f, "Difficult airway")?.why, "Set on ACGME's page: Unanticipated");
});

/** The page chooses in a list, and requires it, when another field changes. */
const fillsItself = (on: string, list: string) =>
  then(`named("legend", "${on}").parentElement.addEventListener("change", function () { var x = named("label", "${list}").control; x.required = true; x.selectedIndex = 1; });`);
const PAGE_CHOSE = (what: string) =>
  `ACGME's page needs this, and Gas has no value for it. ACGME's page had ${what}, and Gas did not see you choose it. Pick the right one there. If it is there already, pick another one first.`;

test("S-483 (D-13): a list the page starts to require and fills by itself after a tick is To set, and is not sent until the resident picks", async (t) => {
  const p = await phone(t, [ID], { form: fillsItself("Anesthesia type", "Neuraxial site") });
  await edit(p, { anesthesia: [] });
  const f = await open(p);
  await mouse(f, "Anesthesia type", "Spinal");
  await until("read", () => row(f, "Anesthesia type")?.status === "match");
  assert.deepEqual(says(f, "Neuraxial site"), ["set", PAGE_CHOSE("Site A"), false]);
  await f.card().onSubmit();
  await settle();
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
  // The one that stands there is right: another one first, as the card says.
  await f.pick("Neuraxial site", 2);
  await quiet();
  await f.pick("Neuraxial site", 1);
  await until("read", () => row(f, "Neuraxial site")?.why === "Set on ACGME's page: Site A");
  await f.ready();
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.equal(p.mock.entries[0].values["Neuraxial site"], "Site A");
});

test("S-483, S-494: a pick made before the page required the list is the resident's; one the page changed since is not", async (t) => {
  const p = await phone(t, [ID], { form: then(`named("legend", "Anesthesia type").parentElement.addEventListener("change", function () { var x = named("label", "Neuraxial site").control; x.required = true; if (window.armed) x.selectedIndex = 1; });`) });
  await edit(p, { anesthesia: [] });
  const f = await open(p);
  await f.pick("Neuraxial site", 2);
  await until("read", () => row(f, "Neuraxial site")?.why === "Gas left it blank · page: Site B");
  await mouse(f, "Anesthesia type", "Spinal");
  await f.ready();
  assert.equal(row(f, "Neuraxial site")?.why, "Set on ACGME's page: Site B");
  await readCard(f);
  assert.equal(f.card().card.ready, true);
  await f.page().evaluate("window.armed = true");
  await mouse(f, "Anesthesia type", "General");
  await until("read", () => !f.card().card.ready);
  assert.equal(row(f, "Neuraxial site")?.status, "set");
});

test("S-483, S-609: so is one the page fills when a word is changed on the card", async (t) => {
  const p = await phone(t, [ID], { form: fillsItself("Specialized vascular access", "Block site") });
  await edit(p, { vascularAccess: ["PA catheter"] });
  const f = await open(p);
  const { card } = f.card();
  await f.card().onWords("vascularAccess", "vascularAccess", ["Access A"]);
  await until("a new card", () => f.card() && f.card().card !== card);
  assert.equal(row(f, "Specialized vascular access")?.status, "match");
  assert.deepEqual(says(f, "Block site"), ["set", PAGE_CHOSE("Block A"), false]);
});

test("S-483: a button the page put on, which the card said to check, is no answer once the page requires the field", async (t) => {
  const p = await phone(t, [ID], {
    form: then(`var all = named("legend", "Difficult airway").parentElement.querySelectorAll("input"); all[1].checked = true;
      named("legend", "Anesthesia type").parentElement.addEventListener("change", function () { if (window.armed) all.forEach(function (x) { x.required = true; }); });`),
  });
  const f = await open(p);
  assert.deepEqual(says(f, "Difficult airway"), ["check", "Gas left it blank · page: Unanticipated", false]);
  await f.page().evaluate("window.armed = true");
  await mouse(f, "Anesthesia type", "Spinal");
  await until("read", () => row(f, "Anesthesia type")?.status === "check");
  assert.equal(row(f, "Difficult airway")?.status, "set");
});

/** The page replaces the group `set` with a copy in the same state, as a partial update does. */
const redraws = (set: string, when: string) =>
  then(`var draw = function () { setTimeout(function () { var old = named("legend", "${set}").parentElement; old.replaceWith(old.cloneNode(true)); window.drawn = (window.drawn || 0) + 1; }, 50); };
    document.addEventListener("change", function (e) { if (${when}) draw(); });`);
const inGroup = (set: string) => `e.target.closest("fieldset") === named("legend", "${set}").parentElement`;

test("S-483: a tick stays the resident's when the page draws the group anew after each click, and an untick is one too", async (t) => {
  const p = await phone(t, [ID], { form: redraws("Anesthesia type", inGroup("Anesthesia type")) });
  await edit(p, { anesthesia: [] });
  const f = await open(p);
  const drawn = (n: number) => f.page().waitForFunction(`window.drawn === ${n}`);
  await mouse(f, "Anesthesia type", "General");
  await drawn(1);
  await f.ready();
  assert.equal(row(f, "Anesthesia type")?.why, "Set on ACGME's page: General");
  await readCard(f);
  assert.equal(f.card().card.ready, true, "Read the page again keeps it");
  await mouse(f, "Anesthesia type", "General");
  await drawn(2);
  await until("blank", () => row(f, "Anesthesia type")?.why === "No value in Gas");
  // On again without the resident: they had taken it off.
  await f.page().evaluate(`[].filter.call(document.querySelectorAll("label"), (l) => l.textContent.trim() === "General")[0].querySelector("input").checked = true`);
  await readCard(f);
  assert.match(row(f, "Anesthesia type")!.why!, /ACGME's page had General, and Gas did not see you choose it/);
  await mouse(f, "Anesthesia type", "General");
  await drawn(3);
  await until("blank", () => row(f, "Anesthesia type")?.why === "No value in Gas");
  await mouse(f, "Anesthesia type", "General");
  await drawn(4);
  await f.ready();
  // One the page adds in the copy is not theirs.
  await f.page().evaluate(`(() => { const old = [].filter.call(document.querySelectorAll("legend"), (l) => l.textContent === "Anesthesia type")[0].parentElement; const copy = old.cloneNode(true); copy.querySelectorAll("input")[1].checked = true; old.replaceWith(copy); })()`);
  await readCard(f);
  assert.deepEqual([row(f, "Anesthesia type")?.status, f.card().card.ready], ["set", false]);
});

test("S-483 (D-13): of two choices with one name in a group the page draws anew, none is taken for the resident's", async (t) => {
  const set = "Anesthesia type";
  const p = await phone(t, [ID], { form: (h) => redraws(set, inGroup(set))(again(set, "General")(h)) });
  await edit(p, { anesthesia: [] });
  const f = await open(p);
  await mouse(f, set, "General", 1);
  await until("read", () => /ACGME's page had General/.test(row(f, set)?.why ?? ""));
  await readCard(f);
  assert.deepEqual([row(f, set)?.status, f.card().card.ready], ["set", false]);
});

test("S-483: a button the resident chose stays theirs when the page draws the group anew, and the one before it does not", async (t) => {
  const set = "Difficult airway";
  const p = await phone(t, [ID], {
    form: (h) => redraws(set, inGroup(set))(then(`named("legend", "${set}").parentElement.querySelectorAll("input").forEach(function (x) { x.required = true; });`)(h)),
  });
  const f = await open(p);
  await mouse(f, set, "Anticipated");
  await f.ready();
  await mouse(f, set, "Unanticipated");
  await until("read", () => row(f, set)?.why === "Set on ACGME's page: Unanticipated");
  await readCard(f);
  assert.equal(f.card().card.ready, true);
  await f.page().evaluate(`[].filter.call(document.querySelectorAll("label"), (l) => l.textContent.trim() === "Anticipated")[0].querySelector("input").checked = true`);
  await readCard(f);
  assert.deepEqual([row(f, set)?.status, f.card().card.ready], ["set", false]);
});

test("S-483: a tick in a group that another field draws anew stays the resident's, on Gas's own reading and on Read the page again", async (t) => {
  const p = await phone(t, [ID], { form: redraws("Anesthesia type", `e.target === named("label", "Attending").control`) });
  await edit(p, { anesthesia: [], attending: "" });
  const f = await open(p);
  await mouse(f, "Anesthesia type", "General");
  await f.pick("Attending", 1);
  await f.page().waitForFunction("window.drawn > 0");
  await f.ready();
  await readCard(f);
  assert.deepEqual([row(f, "Anesthesia type")?.why, f.card().card.ready], ["Set on ACGME's page: General", true]);
});

test("S-360: ACGME's word ticked for one the form lacks is still the answer when the page draws the group anew", async (t) => {
  const set = "Specialized vascular access";
  const p = await phone(t, [ID], { form: redraws(set, inGroup(set)) });
  await edit(p, { vascularAccess: ["PA catheter"] });
  const f = await open(p);
  await mouse(f, set, "Access A");
  await f.page().waitForFunction("window.drawn > 0");
  await until("an offer", () => row(f, set)?.offer);
  await readCard(f);
  assert.ok(row(f, set)?.offer);
});

test("S-494 (D-13): after Gas is closed and opened, Submit all still stops at a case the resident said never arrived", async (t) => {
  const p = await phone(t, [ID, SECOND], { filing: { [ID]: submitted } });
  p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": "G-ZZZZ9", "Case Date": DAY } });
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  await f.go(PATHS.list);
  await until("offered", () => f.titles().includes("Not on ACGME"));
  p.asked.yes = true;
  await f.press("Not on ACGME");
  assert.deepEqual([p.status()?.status, p.ready()], ["ready", [ID, SECOND]]);
  f.leave();
  const q = await phone(t, [ID, SECOND], { disk: p.raw.disk });
  const g = await open(q, SECOND);
  g.card().onSubmitAll();
  g.said();
  await until("the second is sent", () => q.mock.submits === 1);
  await readList(q, g, SECOND);
  await until("the first opens", () => (g.said(), q.replaced.length === 1));
  const h = await open(q, ID, Object.fromEntries(new URL(q.replaced[0], q.mock.url).searchParams));
  await h.ready();
  h.said();
  await settle();
  assert.match(h.said(), new RegExp(`Submit all stopped at ${ID}: Gas filled its form earlier.* 1 of 2 filed\\.`));
  assert.deepEqual([q.mock.submits, q.status(ID)?.status], [1, "ready"]);
  void h.card().onSubmit();
  await until("sent", () => q.mock.submits === 2);
  await readList(q, h);
});

test("S-494: the page refuses the press and the resident's ACGME list is empty: from the second read Not on ACGME is offered, and it asks", async (t) => {
  let strict = true;
  const refuses = then(`document.forms[0].addEventListener("submit", function (e) { e.preventDefault(); });`);
  const p = await phone(t, [ID], { form: (h) => (strict ? refuses(h) : h) });
  const f = await open(p);
  await f.card().onSubmit();
  await until("submitted", () => p.status()?.status === "submitted" && !("awaitingReply" in p.status()!));
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  await f.go(PATHS.list);
  await until("read", () => f.said().includes("No cases are shown on this page yet. Wait a moment, then check again."));
  assert.ok(!f.titles().includes("Not on ACGME"), "one empty table may still be filling");
  t.mock.timers.tick(LIST_DRAWN_MS);
  await f.go(PATHS.list);
  await until("offered", () => f.titles().includes("Not on ACGME"));
  await f.press("Not on ACGME");
  assert.deepEqual([p.asked.times, p.status()?.status], [1, "submitted"], "it asks");
  p.asked.yes = true;
  await f.press("Not on ACGME");
  assert.deepEqual([p.status()?.status, p.ready(), p.mock.submits], ["ready", [ID], 0]);
  strict = false;
});

test("S-494: a required question with no group name is one line, and a choice in it is seen by itself", async (t) => {
  const shift = '<div><label><input type="radio" name="sh" value="d" required>Day</label><label><input type="radio" name="sh" value="n">Night</label></div>';
  const p = await phone(t, [ID], { form: also(shift) });
  const f = await open(p);
  assert.deepEqual([f.card().card.toSet, says(f, "Day / Night")], [1, ["set", "ACGME's page needs this, and Gas does not fill it in.", false]]);
  f.card().onShowMe(row(f, "Day / Night"));
  await f.page().waitForFunction("document.activeElement.name === 'sh'");
  await f.page().locator("input[name=sh][value=n]").click();
  await f.ready();
});

/** ACGME's form with Gas's flow on it and no screen: the resident is signed in, and nothing has been read yet. */
async function bare(t: TestContext, more: object = {}) {
  const mock = await startMockAcgme();
  const browser = await chromium.launch();
  t.after(async () => (await browser.close(), await mock.close()));
  const c = { ...caseRow(ID, DAY), ...more } as FlowContext["c"];
  const ctx: FlowContext = { map: fieldMap, c, intended: intendedValues(c), learned: {}, now: new Date("2026-12-23T12:00:00Z"), base: { hosts: ["127.0.0.1"], entryPaths: [], listPaths: [], allowHttp: true } };
  const page = await browser.newPage();
  const inbox: string[] = [];
  await page.exposeFunction("__gasBridge", (m: string) => void inbox.push(m));
  await page.goto(mock.url + PATHS.signIn);
  await page.fill("#u", "a");
  await page.fill("#p", "b");
  await page.click("button[type=submit]");
  await page.waitForURL(`**${PATHS.entry}`);
  const now = { flow: startFlow() as Flow };
  /** `between`: what happens on the page before each reply is taken. */
  const run = async (r: { flow: Flow; effects: Effect[] }, between?: () => Promise<unknown>) => {
    now.flow = r.flow;
    for (const e of r.effects) {
      if (e.type === "learned") ctx.learned = e.learned;
      if (e.type !== "inject") continue;
      inbox.length = 0;
      await page.evaluate(e.script);
      const reply = inbox.shift()!;
      await between?.();
      await run(onTabMessage(ctx, now.flow, reply));
    }
  };
  return { mock, page, ctx, now, run };
}

test("S-608: what the resident set before \"This is the case entry form\" is still there after the first fill, and the card says To check", async (t) => {
  const { mock, page, ctx, now, run } = await bare(t);
  await page.click('label:text-is("Procedures")');
  await pickByKeys(page, "ASA", 4);
  await run(learnPage(ctx, now.flow, "entry", PATHS.entry));
  const asa = () => page.locator('label:text-is("ASA") + select').evaluate((s: HTMLSelectElement) => s.options[s.selectedIndex].text);
  const card = () => now.flow.card!.rows.find((r) => r.id === "asa")!;
  assert.deepEqual([await asa(), card().status, card().why, now.flow.card!.ready], ["4", "check", "Gas: 2 · page: 4", false]);
  assert.deepEqual([now.flow.card!.toCheck, now.flow.card!.toSet], [1, 0], "the rest is filled");
  assert.equal(mock.submits, 0);
});

test("S-483: a tick made between the check of the form and the first fill is the resident's, also in a group drawn anew; one they took off is not", async (t) => {
  const { page, ctx, now, run } = await bare(t, { anesthesia: [] });
  await page.click('label:text-is("Procedures")');
  let first = true;
  await run(learnPage(ctx, now.flow, "entry", PATHS.entry), async () => {
    if (!first) return;
    first = false;
    for (const word of ["General", "Spinal", "Spinal"]) {
      await page.click(`label:text-is("${word}")`);
      await page.evaluate(`(() => { const old = document.querySelector("input[type=checkbox]").closest("fieldset"); old.replaceWith(old.cloneNode(true)); })()`);
    }
  });
  const type = () => now.flow.card!.rows.find((r) => r.id === "anesthesiaType")!;
  assert.deepEqual([type().status, type().onPage], ["match", ["General"]]);
  await page.evaluate(`document.querySelectorAll("input[type=checkbox]")[1].checked = true`);
  await run(readAgain(ctx, now.flow));
  assert.deepEqual([type().status, type().onPage], ["set", null]);
});

test("S-609: a word changed on the card takes its remembered ACGME spelling, and an ASA changed by hand stays", async (t) => {
  const p = await phone(t, [ID], {});
  await p.data.acgmeSpellingStore.load();
  await p.data.acgmeSpellingStore.update(() => [
    { field: "vascularAccess", gas: "Arterial line", acgme: "Access A" },
    { field: "attending", gas: "Attending A", acgme: "Attending B" },
  ]);
  await edit(p, { vascularAccess: ["PA catheter"] });
  const f = await open(p);
  assert.equal(row(f, "Specialized vascular access")?.why, "Not offered on the form: PA catheter");
  await f.pick("ASA", 4);
  await until("read", () => row(f, "ASA")?.status === "check");
  const { card } = f.card();
  await f.card().onWords("vascularAccess", "vascularAccess", ["Arterial line"]);
  await until("a new card", () => f.card() && f.card().card !== card);
  assert.deepEqual([row(f, "Specialized vascular access")?.status, row(f, "Specialized vascular access")?.onPage], ["match", ["Access A"]]);
  assert.deepEqual(says(f, "ASA"), ["check", "Gas: 2 · page: 4", false]);
  const saved = p.data.acgmeCaseStore.snapshot().data[0] as unknown as Record<string, unknown>;
  assert.deepEqual([saved.vascularAccess, saved.attending], [["Access A"], "Attending A"]);
  assert.deepEqual(f.card().replaced.map((r: { gas: string[]; acgme: string[] }) => [r.gas, r.acgme]), [[["Arterial line"], ["Access A"]]], "and the card says so");
  await quiet();
  await f.pick("ASA", 2);
  await f.ready();
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
});

for (const state of [undefined, submitted])
  test(`S-475: ${state ? "a submitted" : "an unsent"} case: after three closes in a row Gas opens no more, and a tap starts afresh`, async (t) => {
    const p = await phone(t, [ID], state ? { filing: { [ID]: state } } : {});
    const f = p.file(ID);
    await f.mount();
    t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
    f.loaded();
    for (const n of [1, 2]) {
      await f.die();
      assert.ok(f.said().includes(PAGE_CLOSED), String(n));
      await f.mount(); // a new tab, which never finishes loading
    }
    await f.die();
    assert.equal(f.tab(), undefined, "no fourth tab");
    assert.ok(f.said().includes(KEEPS_CLOSING) && !f.said().includes(PAGE_CLOSED));
    assert.ok(!f.titles().some((x) => /ACGME's page$/.test(x)), "nothing to show or hide");
    assert.ok(!/ below/.test(f.said()) && !f.titles().some((x) => /^Check|This (page )?is/.test(x)), "nor a word about a page that is not there");
    assert.equal(f.titles().includes("Copy the values instead"), !state, "an unsent case can still be copied by hand");
    assert.deepEqual([p.status(), p.mock.submits], [state, 0]);
    await f.press("Open ACGME's page again");
    await f.mount();
    await f.die();
    assert.ok(f.said().includes(PAGE_CLOSED), "counted from nothing");
    await f.mount();
    await f.die();
    await f.mount();
    f.loaded(); // this one loads and stays, so the next close is the first again
    t.mock.timers.tick(STAYED_MS);
    await f.die();
    assert.ok(f.said().includes(PAGE_CLOSED) && f.tab());
  });

for (const [name, code, novalidate] of [
  ["switched off", `x.disabled = true;`, false],
  ["in a part that is switched off", `x.parentElement.outerHTML = "<fieldset disabled>" + x.parentElement.outerHTML + "</fieldset>";`, false],
  ["not on screen, in a form its own script checks", `x.parentElement.hidden = true;`, true],
] as const)
  test(`S-494: a required field Gas leaves blank that is ${name} is asked of nobody, and the case is sent; once it is on, it is to set`, async (t) => {
    const p = await phone(t, [ID], {
      form: (h) => then(`var x = named("label", "Neuraxial site").control; x.required = true; ${code}`)(novalidate ? h.replace("<form ", "<form novalidate ") : h),
    });
    const f = await open(p);
    assert.deepEqual([f.card().card.ready, row(f, "Neuraxial site")], [true, undefined]);
    const turn = (off: boolean) =>
      f.page().evaluate(`(() => { const x = [].filter.call(document.querySelectorAll("label"), (l) => l.textContent.trim() === "Neuraxial site")[0].control; x.disabled = ${off}; x.parentElement.hidden = false; const set = x.closest("fieldset"); if (set) set.disabled = ${off}; })()`);
    await turn(false);
    await readCard(f);
    assert.deepEqual(says(f, "Neuraxial site"), ["set", "ACGME's page needs this, and Gas has no value for it", false]);
    await turn(true);
    await readCard(f);
    void f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
  });

test("S-656: a required field that the page draws in another way (its own control is hidden, its label is not), in a form its own script checks, is still to set: no press the page refuses", async (t) => {
  const p = await phone(t, [ID], {
    form: (h) =>
      then(`var x = named("label", "Neuraxial site").control; x.required = true; x.style.display = "none";
        document.forms[0].addEventListener("submit", function (e) { if (!x.value) e.preventDefault(); }, true);`)(h.replace("<form ", "<form novalidate ")),
  });
  const f = await open(p);
  assert.deepEqual(says(f, "Neuraxial site"), ["set", "ACGME's page needs this, and Gas has no value for it", false]);
  await f.card().onSubmit();
  await settle();
  assert.deepEqual([p.status(), p.mock.submits], [undefined, 0]);
});

test("S-656: the same for a required field Gas does not know: the card names it, no press the page refuses, and once the page's own list sets it the case is sent", async (t) => {
  const own = COMPLEXITY.replace(/<label>(.*?) <select /, '<label for="cx">$1</label><select id="cx" ').replace("</select></label>", '</select><button type="button" id="own">Choose</button>');
  const p = await phone(t, [ID], {
    form: (h) =>
      then(`var x = document.getElementById("cx"); x.style.display = "none";
        document.getElementById("own").addEventListener("click", function () { x.selectedIndex = 1; x.dispatchEvent(new Event("change", { bubbles: true })); });
        document.forms[0].addEventListener("submit", function (e) { if (!x.value) e.preventDefault(); }, true);`)(also(own)(h).replace("<form ", "<form novalidate ")),
  });
  const f = await open(p);
  assert.deepEqual(says(f, "Case complexity"), ["set", "ACGME's page needs this, and Gas does not fill it in.", false]);
  await f.card().onSubmit();
  await settle();
  assert.deepEqual([p.status(), p.mock.submits], [undefined, 0]);
  await f.page().locator("#own").click();
  await readCard(f);
  await f.ready();
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
});

test("S-494: the page refuses the press and ACGME's empty list says so in one row across the table: Not on ACGME is offered from the second read", async (t) => {
  let words = "No data available in table";
  const p = await phone(t, [ID], { filing: { [ID]: submitted }, list: (h) => h.replace(/<tbody>[^]*<\/tbody>/, `<tbody><tr><td colspan="5">${words}</td></tr></tbody>`) });
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  await f.go(PATHS.list);
  await until("read", () => f.said().includes("No cases are shown on this page yet."));
  assert.ok(!f.titles().includes("Not on ACGME"));
  t.mock.timers.tick(LIST_DRAWN_MS);
  await f.go(PATHS.list);
  await until("offered", () => f.titles().includes("Not on ACGME"));
  // One row that names a case, or a table still loading or emptied by a search, is one Gas cannot read.
  f.said();
  for (words of [`M-1 ${ID}`, "Loading...", "No matching records found", "Processing 0%", "Retrieving 0 of 12 cases", "No response from server", "No cases in the selected academic year", "No program selected"]) {
    // The empty list first, so that what is said next is of these words.
    const next = words;
    words = words === "Loading..." ? "No records were found." : "There are no cases.";
    await f.go(PATHS.list);
    await until("empty", () => f.said().includes("No cases are shown on this page yet."));
    words = next;
    await f.go(PATHS.list);
    await until(`not read: ${words}`, () => f.said().includes("Gas could not read one complete case table."));
    assert.ok(!f.titles().includes("Not on ACGME"), words);
  }
  assert.equal(p.status()?.status, "submitted");
});

test("S-494 (D-13): a case said never to have arrived, whose form is then filled, left and said not to be there, is still sent only by its own Submit", async (t) => {
  const p = await phone(t, [ID, SECOND], { filing: { [ID]: submitted } });
  p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": "G-ZZZZ9", "Case Date": DAY } });
  p.asked.yes = true;
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  await f.go(PATHS.list);
  await until("offered", () => f.titles().includes("Not on ACGME"));
  await f.press("Not on ACGME");
  f.leave();
  const g = await open(p);
  await g.go(PATHS.list);
  await until("held", () => p.status()?.status === "held");
  await g.press("Not on ACGME");
  assert.deepEqual(p.status(), { status: "ready", pressed: true });
  g.leave();
  const h = await open(p, SECOND);
  h.card().onSubmitAll();
  h.said();
  await until("the second is sent", () => p.mock.submits === 1);
  await readList(p, h, SECOND);
  await until("the first opens", () => (h.said(), p.replaced.length === 3));
  const i = await open(p, ID, Object.fromEntries(new URL(p.replaced[2], p.mock.url).searchParams));
  await i.ready();
  i.said();
  await settle();
  assert.match(i.said(), new RegExp(`Submit all stopped at ${ID}: Gas filled its form earlier`));
  assert.deepEqual([p.mock.submits, p.status()], [1, { status: "ready", pressed: true }]);
});
