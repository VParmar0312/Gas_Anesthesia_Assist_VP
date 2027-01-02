// Synthetic editor regression checks. Run after exporting the web app.
const { chromium } = require("../expo/node_modules/playwright");
const assert = require("node:assert/strict");
const offlinePage = require("./offline-page");
const answerStarter = require("./answer-starter");
const storage = require("./case-storage");
const { sceneSeed } = require("./synthetic-lists");
const fs = require("node:fs");
const path = require("node:path");
const { scaleText, AX5 } = require("./screen-measures");
const rows = (page, part) => storage.readOr(page, part, []);

async function firstCase(browser, reverse) {
  const { page, errors, go, tap } = await offlinePage(browser);
  await go("/log");
  await tap("Labor epidural");
  const fields = [
    ["Site", "Main OR"],
    ["Attending", "Attending A"],
  ];
  for (const [label, value] of reverse ? fields.reverse() : fields) {
    const field = page.getByLabel(label + " (as on your ACGME list)", {
      exact: true,
    });
    // fill() delivers one change and misses mid-word unmounts.
    await field.pressSequentially(value);
    assert.equal(await field.inputValue(), value);
    assert.ok(await field.evaluate((el) => el === document.activeElement));
  }
  await answerStarter(page);
  await tap("Save case");
  await page
    .getByText(/^Saved G-/)
    .first()
    .waitFor();
  const log = await rows(page, "log");
  assert.equal(log.length, 1);
  assert.deepEqual([log[0].site, log[0].attending], ["Main OR", "Attending A"]);
  assert.deepEqual(errors, []);
  await page.close();
}

async function start(browser) {
  const { page, errors, go, tap } = await offlinePage(browser);
  await go("/case/new");
  const field = page.getByLabel("Note or board");
  const submit = page.getByRole("button", {
    name: "Start the case",
    exact: true,
  });
  await field.fill("Lap chole");
  const refused = await storage.refuseNextWrite(page, "pages");
  await tap("Start the case");
  await page
    .getByText(/This phone did not save/)
    .first()
    .waitFor();
  assert.ok(await refused(), "the write of the new case was never refused");
  assert.equal(await field.inputValue(), "Lap chole");
  assert.equal((await rows(page, "pages")).length, 0);
  await submit.evaluate((el) => {
    el.click();
    el.click();
  });
  await page.waitForURL(/case\/case-/);
  const plans = await rows(page, "pages");
  assert.equal(plans.length, 1);
  assert.ok(page.url().endsWith("/case/" + plans[0].id));

  await go("/case/new");
  await field.fill("Lap chole");
  // U3.2 (S-082): the start-from sets fold under a Starters row inside More options; open both to reach the template.
  await tap("More options");
  await tap("Starters");
  // U2.2b: the template row's name is its visible title then detail (no separate label, WCAG 2.5.3).
  const template = page.getByRole("button", { name: /^Labor epidural Vaginal delivery ·/ });
  await template.waitFor();
  // A single handler's disabled state cannot guard a different entry path.
  await submit.evaluate(
    (el, other) => {
      el.click();
      other.click();
    },
    await template.elementHandle(),
  );
  await page.waitForURL(/case\/case-/);
  const next = await rows(page, "pages");
  assert.equal(next.length, 2);
  assert.equal(next[1].id, plans[0].id);
  assert.ok(page.url().endsWith("/case/" + next[0].id));
  assert.deepEqual(errors, []);
  await page.close();
}

async function inspectDialog(page, name) {
  const dialog = page.getByRole("dialog", { name, exact: true });
  await dialog.waitFor();
  const targets = await dialog.evaluate((el) =>
    Array.from(el.querySelectorAll('[role="button"],input,textarea'))
      .filter(
        (x) =>
          x.getBoundingClientRect().height &&
          (x.getBoundingClientRect().height < 44 ||
            x.getBoundingClientRect().width < 44),
      )
      .map((x) => x.innerText || x.getAttribute("aria-label")),
  );
  assert.deepEqual(targets, [], "undersized controls");
  await page.addScriptTag({
    path: require.resolve("../expo/node_modules/axe-core/axe.min.js"),
  });
  const issues = await page.evaluate(async () => {
    const axeReport = await window.axe.run('[role="dialog"]', {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return axeReport.violations.map((v) => [v.id, v.nodes.length]);
  });
  assert.deepEqual(issues, [], name + " accessibility");
  return dialog;
}

async function interaction(browser) {
  const { page, errors, go, tap, text } = await offlinePage(browser);
  await go("/log");
  await tap("Labor epidural");
  const dialog = await inspectDialog(page, "Confirm case");
  const site = dialog.getByLabel("Site (as on your ACGME list)");
  const footer = dialog.getByRole("button", { name: "Save and finish later" });
  // T-C3.6a: was Expand, then a check that the first field had moved up. There is one height, and the field is as high in it
  // as it was after Expand: the bar with the title in it, and nothing over the form.
  assert.equal(await dialog.getByRole("button", { name: /^(Expand|Shrink)$/ }).count(), 0, "no Expand on any sheet");
  const [crisis, title] = [await dialog.getByRole("button", { name: "Crisis", exact: true }).boundingBox(), await dialog.getByRole("heading", { name: "Confirm case" }).boundingBox()];
  assert.ok(crisis.y + crisis.height <= 96, `Crisis ends at ${crisis.y + crisis.height}`);
  assert.ok(title.y >= crisis.y - 1 && title.y + title.height <= crisis.y + crisis.height + 1, "the title is in the bar");
  assert.ok(Math.abs(title.x + title.width / 2 - 375 / 2) <= 1, "in the middle of it");
  await site.pressSequentially("Main OR");
  await page.keyboard.press("Escape");
  await text("Discard your changes?").waitFor();
  await tap("Keep editing");
  assert.equal(await site.inputValue(), "Main OR");
  await dialog.getByRole("button", { name: /Change details/ }).click();
  await dialog.getByLabel(/Private note/).fill("Example");
  const box = await footer.boundingBox();
  assert.ok(
    box.y >= 0 && box.y + box.height <= 667,
    "save control visible during editing",
  );
  // T-C3.6a: over the iPhone SE's keyboard (667 less 260) the button that saves is in view while a field is typed in.
  await page.setViewportSize({ width: 375, height: 407 });
  // The sheet lays itself out for the new height a frame later; until then it is drawn as it was.
  await page.waitForTimeout(400);
  const over = await footer.evaluate((el) => {
    // Not only because the form is at its end: it does not scroll with the form.
    for (let up = el.parentElement; up; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return "in the form";
    const { top, bottom } = el.getBoundingClientRect();
    return top >= 0 && bottom <= 407 ? "in view" : `from ${top} to ${bottom}`;
  });
  assert.equal(over, "in view", "the button that saves, over an iPhone SE's keyboard");
  await page.setViewportSize({ width: 667, height: 320 });
  // The action moves from the pinned area into the scroll content after layout.
  await page.waitForFunction(() => {
    const save = [...document.querySelectorAll('[role="dialog"] [role="button"]')].find((b) => /^Save and finish later/.test(b.getAttribute("aria-label") ?? b.textContent));
    for (let el = save?.parentElement; el; el = el.parentElement) if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
    return false;
  });
  await footer.scrollIntoViewIfNeeded();
  assert.equal(await site.inputValue(), "Main OR");
  assert.equal(await dialog.getByLabel(/Private note/).inputValue(), "Example");
  await tap("Cancel");
  await tap("Discard");
  await dialog.waitFor({ state: "hidden" });
  assert.equal((await rows(page, "log")).length, 0);

  await page.setViewportSize({ width: 393, height: 852 });
  await go("/case/new");
  const start = await inspectDialog(page, "Start a case");
  const date = async () =>
    text("CASE DATE").evaluate((el) => el.parentElement.innerText);
  const tomorrow = await date();
  await start.getByRole("button", { name: "When: Today" }).click();
  assert.notEqual(await date(), tomorrow);
  const field = start.getByLabel("Note or board");
  await field.pressSequentially("TKA");
  await start.getByRole("button", { name: "Crisis", exact: true }).click();
  // S-041 (D-74): the header Crisis button opens the crisis list.
  await page
    .getByRole("button", { name: /Malignant hyperthermia/ })
    .first()
    .waitFor();
  await start.waitFor({ state: "hidden" });
  assert.equal((await rows(page, "pages")).length, 0);
  await page.goBack();
  await start.waitFor();
  assert.equal(await field.inputValue(), "TKA");
  await tap("Cancel");
  await tap("Discard");
  await start.waitFor({ state: "hidden" });
  assert.equal((await rows(page, "pages")).length, 0);

  await go("/catalogue");
  await tap("Try the case editor");
  const sample = await inspectDialog(page, "Sample editor");
  await sample.getByRole("button", { name: "Done", exact: true }).click();
  await sample.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
  await page.close();
}

/** The app reads this text size, as screen-measures.js gives it over HTTP. */
async function appScale(page, scale) {
  const dist = path.resolve(process.argv[2] || "expo/dist");
  let told = 0;
  await page.route(/\.js$/, (route) => {
    const js = fs.readFileSync(path.join(dist, decodeURIComponent(new URL(route.request().url()).pathname)), "utf8");
    return route.fulfill({ contentType: "application/javascript", body: js.replace(/\.window=\{fontScale:1,/g, () => (told++, `.window={fontScale:${scale},`)) });
  });
  page.once("load", () => assert.ok(told, "the export's font scale was not found"));
}

/** S-897: a refused Save brings the row it is about into view, with why under it, and the page under the sheet stays where it was. */
async function totalsRefused(browser) {
  const said = [];
  for (const scale of [1, AX5]) {
    const { page, errors, go, tap } = await offlinePage(browser);
    if (scale !== 1) await appScale(page, scale);
    await page.setViewportSize({ width: 375, height: 667 });
    await go("/log");
    await page.getByRole("tab", { name: "Progress", exact: true }).click();
    if (scale !== 1) await scaleText(page, scale, true);
    const areas = () => page.evaluate(() => [...document.querySelectorAll("*")].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.clientHeight && !x.closest('[role="dialog"]')).map((x) => x.scrollTop));
    await tap("Start from your ACGME totals");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    const under = await areas();
    const box = (name) => dialog.getByRole("textbox", { name });
    // An iPhone does not hold the page still as something above goes; Chromium would hide it.
    await page.addStyleTag({ content: "* { overflow-anchor: none !important }" });
    const save = dialog.getByRole("button", { name: "Save totals", exact: true });
    await save.click();
    await dialog.getByText("Type at least one number, or tap Cancel.").first().waitFor();
    await page.waitForTimeout(500);
    const low = box(/^Vaginal deliveries/);
    await low.click();
    await page.waitForTimeout(400);
    const stood = (await low.boundingBox()).y;
    await page.keyboard.type("7");
    await page.waitForTimeout(400);
    const stands = (await low.boundingBox()).y;
    assert.ok(Math.abs(stands - stood) <= 1, `S-897 at ${scale}: with the reason at the top the box typed in went from ${stood} to ${stands}`);
    await low.fill("");
    await box(/^Children under 3 years/).fill("5");
    await box(/^Children under 12/).fill("2");
    await save.click();
    const why = dialog.getByText(`${scale === 1 ? "" : "Children under 3 years: "}At most 2, the number for Children under 12 years.`, { exact: true }).first();
    await why.waitFor();
    await page.waitForTimeout(500);
    const area = await dialog.evaluate((el) => {
      const r = [...el.querySelectorAll("*")].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.clientHeight).sort((a, b) => b.offsetHeight - a.offsetHeight)[0].getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    });
    assert.ok(area.bottom - area.top > 300, `S-897 at ${scale}: ${area.bottom - area.top} pt of the form are left`);
    const [field, words] = [await box(/^Children under 3 years/).boundingBox(), await why.boundingBox()];
    assert.ok(field.y >= area.top && field.y + field.height <= area.bottom, `S-897 at ${scale}: the wrong number from ${field.y} to ${field.y + field.height}, in view from ${area.top} to ${area.bottom}`);
    assert.ok(words.y >= field.y + field.height && words.y + 24 * scale <= area.bottom, `S-897 at ${scale}: why, from ${words.y}, in view to ${area.bottom}`);
    assert.deepEqual(await areas(), under, `S-897 at ${scale}: the page under the sheet moved`);
    // Put right digit by digit, the box typed in stays where it is though "1" makes the row under it wrong again.
    await box(/^Children under 12/).click();
    await page.waitForTimeout(600);
    const was = (await box(/^Children under 12/).boundingBox()).y;
    await box(/^Children under 12/).fill("");
    await page.waitForTimeout(600);
    for (const digit of "120") {
      await page.keyboard.type(digit);
      await page.waitForTimeout(200);
      const at = await box(/^Children under 12/).boundingBox();
      assert.ok(Math.abs(at.y - was) <= 1, `S-897 at ${scale}: at the digit ${digit} the box typed in went from ${was} to ${at.y}`);
      assert.ok(at.y >= area.top && at.y + at.height <= area.bottom, `S-897 at ${scale}: the box typed in, at ${at.y}, is out of view`);
    }
    said.push(`text ${scale}: the number to ${Math.round(field.y + field.height)}, why from ${Math.round(words.y)}, in view to ${Math.round(area.bottom)}`);
    assert.deepEqual(errors, []);
    await page.close();
  }
  return said.join("; ");
}

/**
 * T-C3.6b: Starting totals as a browser draws it: with an iPhone's number pad up (260 pt on the SE, 336 on a Pro) three rows
 * and Save are whole, a row keeps its height as it takes the focus, and what is typed is inside its box. Its address, which is
 * the iPhone's own page, leads to Log.
 */
async function totalsSheet(browser) {
  const { page, errors, go, tap, text } = await offlinePage(browser);
  const dialog = page.getByRole("dialog");
  const said = [];
  for (const [width, height, pad] of [[375, 667, 260], [402, 874, 336]]) {
    await page.setViewportSize({ width, height });
    await go("/log");
    await page.getByRole("tab", { name: "Progress", exact: true }).click();
    await tap("Start from your ACGME totals");
    await dialog.waitFor();
    const boxes = dialog.getByRole("textbox");
    assert.equal(await boxes.count(), 16);
    const day = await boxes.first().evaluate((el) => [el.scrollWidth, el.clientWidth]);
    assert.ok(day[0] <= day[1], `T-C3.6b at ${width}: the day is cut off in its box (${day})`);
    const tall = () => boxes.evaluateAll((all) => all.map((el) => el.parentElement.offsetHeight));
    const rest = await tall();
    await page.setViewportSize({ width, height: height - pad });
    await page.waitForTimeout(400);
    let least = 16;
    for (let i = 0; i < 16; i++) {
      await boxes.nth(i).focus();
      await page.waitForTimeout(60);
      assert.deepEqual(await tall(), rest, `T-C3.6b at ${width}: the rows move as number ${i} takes the focus`);
      const save = await dialog.getByRole("button", { name: "Save totals", exact: true }).boundingBox();
      assert.ok(save.y + save.height <= height - pad, `T-C3.6b at ${width}: Save totals is whole over the number pad`);
      // From the last field on, the end of the sheet is under it: the rows over it count too.
      const whole = await dialog.evaluate((el) => {
        const area = [...el.querySelectorAll("*")].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.clientHeight).sort((a, b) => b.offsetHeight - a.offsetHeight)[0].getBoundingClientRect();
        return [...el.querySelectorAll("input")].filter((x) => {
          const r = x.getBoundingClientRect();
          return r.top >= area.top - 0.5 && r.bottom <= area.bottom + 0.5;
        }).length;
      });
      if (i > 1) least = Math.min(least, whole);
    }
    assert.ok(least >= 3, `T-C3.6b at ${width}: ${least} rows are whole over the number pad`);
    said.push(`${width}: ${least} rows or more, ${rest.at(-1)} pt each`);
    await page.setViewportSize({ width, height });
    await tap("Cancel");
    await dialog.waitFor({ state: "hidden" });
  }
  await go("/starting-totals");
  await page.waitForURL(/\/log$/);
  await text("Labor epidural").waitFor();
  assert.equal(await dialog.count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  return said.join("; ");
}

/**
 * T-C3.7a (S-899): a finger is down on Crisis as the save that was running closes the sheet. The list opens at once and stays as the
 * finger is lifted. One that slid off opens nothing, nor does one that came down beside it and only passed onto it, nor a pointer
 * that rests on it with nothing pressed. The save is stored each time.
 */
async function crisisHeld(browser) {
  const { page, errors, go, tap } = await offlinePage(browser);
  const dialog = page.getByRole("dialog");
  const kept = () => page.evaluate(() => Object.keys(localStorage).filter((k) => /"asOf":"2026-12-20"/.test(localStorage.getItem(k))).length);
  // Where the finger comes down, in px from Crisis (null: not at all), and where it is as the sheet goes.
  for (const [what, from, to] of [["held", 0, 0], ["slid off", 0, -150], ["passed onto it", -150, 0], ["resting on it", null, 0]]) {
    const opens = what === "held";
    await page.setViewportSize({ width: 375, height: 667 });
    await go("/log");
    await page.evaluate(() => Object.keys(localStorage).filter((k) => /"asOf"/.test(localStorage.getItem(k))).forEach((k) => localStorage.removeItem(k)));
    await go("/log");
    await page.getByRole("tab", { name: "Progress", exact: true }).click();
    await tap("Start from your ACGME totals");
    await dialog.waitFor();
    await dialog.getByRole("textbox").first().fill("2026-12-20");
    await dialog.getByRole("textbox", { name: /^Spinal/ }).fill("31");
    await page.waitForTimeout(700);
    const at = await dialog.getByRole("button", { name: "Crisis", exact: true }).boundingBox();
    const [x, y] = [at.x + at.width / 2, at.y + at.height / 2];
    await page.mouse.move(x + (from ?? -150), y);
    if (from !== null) await page.mouse.down();
    if (to !== from) await page.mouse.move(x + to, y, { steps: 5 });
    await dialog.getByRole("button", { name: "Save totals", exact: true }).evaluate((el) => el.click());
    await dialog.waitFor({ state: "detached" });
    await page.waitForTimeout(300);
    await page.mouse.up();
    await page.waitForTimeout(700);
    assert.match(new URL(page.url()).pathname, opens ? /\/or\/crisis$/ : /\/log$/, `S-899, ${what}: ${page.url()} is in front`);
    assert.equal(await page.getByText("Malignant hyperthermia", { exact: true }).first().isVisible().catch(() => false), opens, `S-899, ${what}: the crisis list`);
    assert.equal(await kept(), 1, `S-899, ${what}: the totals are stored`);
  }
  assert.deepEqual(errors, []);
  await page.close();
}

/**
 * T-C3.7a (S-899): the second finger of a double tap on a sheet's Crisis, or the third of three, is down as Crisis takes the sheet
 * away. The list is there once, so one Back leaves it. A page of its own for each: Crisis takes the place of /log in the
 * browser's history, so Back leads to what was there before it, which must not be a crisis list of an earlier try.
 */
async function crisisTwice(browser) {
  for (const taps of [2, 2, 3]) {
    const { page, errors, go, tap } = await offlinePage(browser);
    await go("/log");
    await page.getByRole("tab", { name: "Progress", exact: true }).click();
    await tap("Start from your ACGME totals");
    await page.waitForTimeout(700);
    const at = await page.getByRole("dialog").getByRole("button", { name: "Crisis", exact: true }).boundingBox();
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
    for (let i = 1; i < taps; i++) {
      await page.mouse.down();
      await page.mouse.up();
    }
    await page.mouse.down();
    await page.waitForTimeout(500);
    await page.mouse.up();
    await page.waitForTimeout(500);
    assert.match(page.url(), /\/or\/crisis$/, `S-899, ${taps} taps: ${page.url()} is in front`);
    await page.goBack();
    await page.waitForTimeout(400);
    assert.doesNotMatch(page.url(), /\/or\/crisis/, `S-899, ${taps} taps: one Back leaves the list`);
    assert.deepEqual(errors, []);
    await page.close();
  }
}

/**
 * T-C3.6c, Wrap up as a browser draws it. K-23a: five cases over three days are logged in two taps and one for each question. An
 * answer and a check are there after Crisis and Back, and Close and opening it again starts anew. Its address leads to Log.
 */
async function wrapUp(browser) {
  const { page, errors, go, text } = await offlinePage(browser);
  const day = (back) => {
    const d = new Date();
    d.setDate(d.getDate() - back);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  };
  const seed = { ...sceneSeed("demo") };
  const lists = storage.seed(seed);
  const lap = lists.read("pages").find((c) => c.id === "case-demo-lap-chole");
  const asks = [{ field: "asa", question: "ASA class?", options: [] }];
  // Five that ask one thing each, on three days, and a sixth of today that owes nothing: it is logged only once it is checked.
  const made = ["Synthetic one", "Synthetic two", "Synthetic three", "Synthetic four", "Synthetic five", "Synthetic six"].map((procedure, i) => ({ ...structuredClone(lap), id: `case-w-${i}`, asks: i < 5 ? asks : [], draft: { ...lap.draft, procedure, caseId: `G-2222${i + 2}`, date: day(i < 5 ? i % 3 : 0) } }));
  lists.write("pages", made);
  const had = lists.read("log").length;
  await page.addInitScript((map) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [k, v] of Object.entries(map)) localStorage.setItem(k, v);
    sessionStorage.setItem("seeded", "1");
  }, seed);
  await go("/log");
  const dialog = page.getByRole("dialog");
  let taps = 0;
  const tap = async (at) => (taps++, await at.click());
  const open = () => tap(page.getByRole("button", { name: /^Wrap up: 6 open cases/ }).filter({ visible: true }));
  const three = (name) => dialog.getByRole("button", { name: `Synthetic ${name}: ASA class? 3`, exact: true });
  const ready = (name) => dialog.getByRole("button", { name: new RegExp(`^Synthetic ${name}.*Ready to log`) });
  const check = dialog.getByRole("checkbox", { name: /^Log Synthetic six/ });
  await open();
  await three("one").click();
  await check.click();
  await ready("one").waitFor();
  await dialog.getByRole("button", { name: "Crisis", exact: true }).click();
  await page.getByRole("button", { name: /Malignant hyperthermia/ }).filter({ visible: true }).first().waitFor();
  assert.equal(await dialog.count(), 0, "T-C3.6c: Crisis stands over Wrap up");
  // By the tab: a browser's own Back goes out of Gas from another tab's first page.
  await page.getByRole("tab", { name: "Log", exact: true }).click();
  await ready("one").waitFor();
  assert.equal(await check.isChecked(), true, "T-C3.6c: the check is there after Crisis");
  assert.equal(await dialog.getByRole("button", { name: "Log 2 cases", exact: true }).count(), 1);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await dialog.getByRole("button", { name: "Discard", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  taps = 0;
  await open();
  await three("one").waitFor();
  assert.equal(await check.isChecked(), false, "T-C3.6c: Discard drops the check");
  for (const name of ["one", "two", "three", "four", "five"]) {
    await tap(three(name));
    // As fast as a resident taps: a second tap that bounces right after a case has folded is held back (S-409).
    await page.waitForTimeout(500);
  }
  // S-897: a Log the phone refuses says why at the top of the form, in view, over nothing; every answer stays.
  const log5 = dialog.getByRole("button", { name: "Log 5 cases", exact: true });
  const refused = await storage.refuseNextWrite(page, "pages");
  await log5.click();
  const why = dialog.getByText(/^This phone did not save/);
  await why.waitFor();
  await page.waitForTimeout(400);
  assert.ok(await refused(), "the write of the Log was never refused");
  const [bar, reason, foot] = await Promise.all([dialog.getByRole("button", { name: "Crisis", exact: true }), why, log5].map((l) => l.boundingBox()));
  assert.ok(reason.y >= bar.y + bar.height && reason.y + reason.height <= foot.y, `S-897: the reason from ${reason.y} to ${reason.y + reason.height}, under the bar to ${bar.y + bar.height} and over Log from ${foot.y}`);
  await tap(log5);
  await dialog.waitFor({ state: "hidden" });
  await page.getByText(/^Logged 5\. File them from Ready to file\./).filter({ visible: true }).first().waitFor();
  const log = await rows(page, "log");
  assert.equal(taps, 7, "K-23a: two taps and one for each question");
  assert.equal(log.length, had + 5);
  assert.deepEqual([log.filter((c) => /^Synthetic/.test(c.procedure)).map((c) => c.asa), log.some((c) => c.procedure === "Synthetic six")], [[3, 3, 3, 3, 3], false]);
  // The addresses that are the iPhone's own pages.
  await go("/wrap-up");
  await page.waitForURL(/\/log$/);
  await text("Labor epidural").waitFor();
  assert.equal(await dialog.count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  return `5 cases over 3 days logged in ${taps} taps, 5 of them answers`;
}

/**
 * T-C3.6c, About your training: Skip, Crisis and Done; what is typed is there after Crisis, Escape keeps the card, and Skip takes it
 * away. Its address leads to Today.
 */
async function firstRunSheet(browser) {
  const { page, errors, go } = await offlinePage(browser);
  const seed = { ...sceneSeed("demo") };
  const lists = storage.seed(seed);
  lists.write("log", lists.read("log").slice(0, 1).map((c) => ({ ...c, sample: true })));
  lists.write("pages", []);
  lists.write("filing", {});
  const key = "gas:preferences:v1", prefs = JSON.parse(seed[key]);
  for (const k of ["trainingAsked", "residencyStart", "residencyYears", "homeSite", "homeAttending"]) delete prefs.data[k];
  seed[key] = JSON.stringify(prefs);
  await page.addInitScript((map) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [k, v] of Object.entries(map)) localStorage.setItem(k, v);
    sessionStorage.setItem("seeded", "1");
  }, seed);
  const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data, key);
  const dialog = page.getByRole("dialog");
  const button = (name) => dialog.getByRole("button", { name, exact: true });
  const setUp = page.getByRole("button", { name: "Set up", exact: true }).filter({ visible: true });
  const site = dialog.getByRole("textbox", { name: "Main site (optional)" });
  await go("/today");
  await setUp.click();
  await site.fill("Main OR");
  const bar = await Promise.all(["Skip", "Crisis"].map((name) => button(name).boundingBox()));
  const done = await button("Done").boundingBox();
  assert.ok(bar[0].x < bar[1].x && bar.every((b) => b.height >= 44 && b.y + b.height <= 96) && done.y + done.height <= 667, "Skip leads, Crisis is last in the bar and Done is whole");
  await button("Crisis").click();
  await page.getByRole("button", { name: /Malignant hyperthermia/ }).filter({ visible: true }).first().waitFor();
  assert.equal(await dialog.count(), 0, "T-C3.6c: Crisis stands over About your training");
  await page.getByRole("tab", { name: "Today", exact: true }).click();
  await site.waitFor();
  assert.equal(await site.inputValue(), "Main OR", "T-C3.6c: the site is there after Crisis");
  assert.equal((await stored()).homeSite, undefined, "and is not kept before Done");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await setUp.waitFor();
  await setUp.click();
  const four = button("Program length: 4 years");
  await four.click();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await setUp.click();
  assert.deepEqual([await site.inputValue(), await four.getAttribute("aria-pressed")], ["Main OR", "true"], "T-C3.6c: Escape only puts About your training away: the site and the length are there again");
  // S-888 (90): what Done refuses is said under its box, both in view, and is over once it is put right.
  const under = async (box, why, said) => {
    await button("Done").click();
    await why.waitFor();
    // Past the bounce guard (S-409): the page has moved, so a second tap at once on the same spot does nothing.
    await page.waitForTimeout(600);
    const [head, at, reason, foot] = await Promise.all([button("Crisis"), box, why, button("Done")].map((l) => l.boundingBox()));
    assert.ok(at.y >= head.y + head.height && reason.y >= at.y + at.height && reason.y - at.y - at.height <= 40 && reason.y + reason.height <= foot.y, `S-888 (90): ${said} at ${at.y} to ${at.y + at.height}, the reason from ${reason.y} to ${reason.y + reason.height}, Done from ${foot.y}`);
  };
  const attending = dialog.getByRole("textbox", { name: "Usual attending (optional)", exact: true });
  await attending.fill("MRN 12345678");
  const refusal = dialog.getByText(/^That looks like patient information\./);
  await under(attending, refusal, "Usual attending");
  await attending.fill("Attending A");
  await refusal.waitFor({ state: "hidden" });
  // S-888 (91): the exact start is one more box: one Program length, one filled button. Done keeps it.
  await button("Enter the exact start date").click();
  const start = dialog.getByRole("textbox", { name: "Residency start (YYYY-MM-DD)", exact: true });
  assert.deepEqual([await dialog.getByRole("button", { name: /^Program length: / }).count(), await dialog.getByRole("button", { name: /^Save/ }).count()], [2, 0], "S-888 (91)");
  await start.fill("2026-13-40");
  await under(start, dialog.getByText(/^Use a real date that has already passed/), "Residency start");
  const began = `${new Date().getFullYear() - 1}-08-15`;
  await start.fill(began);
  await button("Done").click();
  await dialog.waitFor({ state: "hidden" });
  await setUp.waitFor({ state: "hidden" });
  const kept = await stored();
  assert.deepEqual([kept.homeSite, kept.homeAttending, kept.residencyStart, kept.residencyYears, kept.trainingAsked], ["Main OR", "Attending A", began, "4", true]);
  await go("/first-run");
  await page.waitForURL(/\/today$/);
  assert.equal(await dialog.count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
}

/** T-C3.6a, the log sheet of a synthetic case: S-887 (what must be seen is seen before Log case) and S-892 (typed words). */
async function logSheet(browser) {
  const ID = "case-demo-lap-chole";
  const open = async (size, change, scale = 1) => {
    const { page, errors, go } = await offlinePage(browser);
    if (scale !== 1) await appScale(page, scale);
    await page.setViewportSize(size);
    const seed = { ...sceneSeed("demo") };
    const lists = storage.seed(seed);
    lists.write("pages", lists.read("pages").map((c) => (c.id === ID ? change(c) : c)));
    await page.addInitScript((map) => {
      if (sessionStorage.getItem("seeded")) return;
      for (const [k, v] of Object.entries(map)) localStorage.setItem(k, v);
      sessionStorage.setItem("seeded", "1");
    }, seed);
    await go(`/case/${ID}`);
    const button = (name) => page.getByRole("button", { name }).filter({ visible: true }).first();
    const again = () => button(/^Case done/).click();
    if (scale !== 1) {
      await button(/^Case done/).waitFor();
      await scaleText(page, scale, true);
    }
    await again();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    return { page, errors, dialog, button, again };
  };
  const suggested = (c) => ({
    ...c,
    history: [...c.history, { at: c.createdAt, input: "synthetic", added: "Suggested attending", fields: [{ field: "attending", before: "", after: c.draft.attending, suggested: true }] }],
  });
  const at = [];
  for (const [size, pinned] of [[{ width: 375, height: 667 }, false], [{ width: 402, height: 874 }, true]]) {
    const { page, errors, dialog, button } = await open(size, suggested);
    const row = dialog.getByRole("button", { name: /^Change Attending/ });
    const log = dialog.getByRole("button", { name: "Log case", exact: true });
    const cue = dialog.getByRole("button", { name: "Log case is below", exact: true });
    await log.waitFor();
    // As it appears a press on it does nothing yet, and it lets none through to the row under it (Emergency, on a tall phone).
    if (!pinned)
      await cue.evaluate((el) => {
        const { left, top, width, height } = el.getBoundingClientRect();
        if (!el.contains(document.elementFromPoint(left + width / 4, top + height / 2))) throw new Error(`"Log case is below" lets a press through to the row under it`);
      });
    await page.waitForTimeout(500);
    const [a, b] = [await row.boundingBox(), await log.boundingBox()];
    assert.ok(a.y + a.height <= b.y + 0.5, `S-887 at ${size.width}: Log case (from ${b.y}) stands over the suggested attending (to ${a.y + a.height})`);
    assert.equal(b.y + b.height <= size.height, pinned, `S-887 at ${size.width}: Log case ${pinned ? "is" : "is not"} in the first view`);
    // S-888 (63): the name is whole words on one line; where the mark leaves it no room, the mark stands under it.
    const name = await row.evaluate((el) => {
      const words = [...el.querySelectorAll("*")].find((x) => !x.children.length && /^Attending ./.test(x.textContent));
      const range = document.createRange();
      range.selectNodeContents(words);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    });
    assert.equal(name, 1, `S-888 (63) at ${size.width}: the suggested attending is broken over ${name} lines`);
    at.push(`${size.width}: the attending to ${Math.round(a.y + a.height)}, Log case from ${Math.round(b.y)}`);
    // Out of sight, it is said to be there, on top of all; a press goes to it, and a second press there logs nothing.
    assert.equal(await cue.count(), pinned ? 0 : 1, `S-887 at ${size.width}: "Log case is below" only while it is`);
    if (!pinned) {
      // K1 (S-834): Crisis covers an existing sheet. It returns in place, unlike a new question.
      const returnFromCrisis = async (before) => {
        await dialog.getByRole("button", { name: "Crisis", exact: true }).click();
        await button(/Malignant hyperthermia/).waitFor();
        await dialog.waitFor({ state: "hidden" });
        await page.goBack();
        await log.waitFor();
        await page.waitForTimeout(600);
        const back = await log.boundingBox();
        assert.ok(Math.abs(back.y - before.y) <= 1, `S-834: Log case moved from ${before.y} to ${back.y} after Crisis`);
        return back;
      };
      const top = await returnFromCrisis(b);
      assert.ok(top.y + top.height > size.height && (await cue.count()) === 1, `after Crisis Log case is at ${top.y}, "Log case is below" drawn ${await cue.count()} times`);
      const { x, y, width, height } = await cue.boundingBox();
      assert.ok(Math.abs(y + height - size.height) <= 1 && height >= 48, `the cue from ${y}, ${height} tall`);
      const press = () => page.mouse.click(x + width / 4, y + height / 2);
      await press();
      await page.waitForTimeout(200);
      await press();
      await page.waitForTimeout(700);
      assert.equal(await dialog.count(), 1, "S-887: the second press of a double one on the cue logged the case");
      assert.equal(await cue.count(), 0, "the cue is gone once the button is in view");
      const now = await log.boundingBox();
      assert.ok(now.y + now.height <= size.height, `Log case ends at ${now.y + now.height}`);
      const back = await returnFromCrisis(now);
      assert.ok(back.y >= 0 && back.y + back.height <= size.height, "S-834: Log case left the screen after Crisis");
      assert.equal(await cue.count(), 0, "S-887: the cue returned over a visible Log case");
      at.push(`after Crisis at the top and scrolled: ${top.y}, ${back.y}`);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  // The entry after a question, answered from its last option: it stands at its top, not as far down as the question was.
  for (const fields of [["procedure"], ["procedure", "attending"]]) {
    const { page, errors, dialog } = await open({ width: 375, height: 667 }, (c) => ({
      ...c,
      asks: [{ field: "category", question: "Procedure category?", options: [] }],
      history: [...c.history, { at: c.createdAt, input: "synthetic", added: "Suggested", fields: fields.map((field) => ({ field, before: "", after: c.draft[field], suggested: true })) }],
    }));
    const down = () => dialog.evaluate((el) => Math.max(...[...el.querySelectorAll("*")].map((x) => x.scrollTop)));
    await page.waitForTimeout(600);
    await dialog.getByRole("button", { name: / Other$/ }).click();
    const last = dialog.getByRole("radio").last();
    await page.waitForTimeout(600);
    await last.scrollIntoViewIfNeeded();
    const was = await down();
    assert.ok(was > 100, `S-887: the question is too short to tell anything (${was})`);
    await last.click();
    const log = dialog.getByRole("button", { name: "Log case", exact: true });
    await log.waitFor();
    await page.waitForTimeout(600);
    assert.equal(await down(), 0, "S-887: the entry after a question stands at its top");
    // By what is read out: a row that opens no question (the procedure's) is no button.
    const [crisis, button, ...seen] = await Promise.all([
      dialog.getByRole("button", { name: "Crisis", exact: true }).boundingBox(),
      log.boundingBox(),
      ...fields.map((f) => dialog.getByLabel(new RegExp(`^(Change )?${f}, .*, suggested$`, "i")).boundingBox()),
    ]);
    for (const row of seen) assert.ok(row.y >= crisis.y + crisis.height && row.y + row.height <= button.y + 0.5, `S-887: a suggested row from ${row.y} to ${row.y + row.height}, the bar to ${crisis.y + crisis.height}, Log case from ${button.y}`);
    at.push(`after a question ${Math.round(was)} down: ${fields.join(" and ")} to ${Math.round(seen.at(-1).y + seen.at(-1).height)}, Log case from ${Math.round(button.y)}`);
    assert.deepEqual(errors, []);
    await page.close();
  }
  const unanswered = (c) => ({ ...c, draft: { ...c.draft, attending: "" }, asks: [] });
  // At the largest text the question is taller than the sheet: scrolled down to the field, it opens at its first line all the same.
  {
    const { page, errors, dialog } = await open({ width: 375, height: 667 }, unanswered, AX5);
    const field = dialog.getByRole("textbox");
    await page.waitForTimeout(600);
    if (!(await field.count())) await dialog.getByRole("button", { name: / Other$/ }).click();
    await field.pressSequentially("Attending Q");
    const body = (to) =>
      dialog.evaluate((el, to) => {
        const area = [...el.querySelectorAll("*")].find((x) => /auto|scroll/.test(getComputedStyle(x).overflowY) && x.getBoundingClientRect().height > 0);
        if (to) area.scrollTop = area.scrollHeight - area.clientHeight - to;
        const { top, bottom } = area.getBoundingClientRect();
        return { down: area.scrollTop, end: area.scrollHeight - area.clientHeight, top, bottom };
      }, to);
    // Short of its end: the title, back in the bar, is given its large size here only after it is drawn, and until then the bar is
    // 7 px lower and the page ends that much sooner. A phone draws it at its size at once.
    const was = await body(40);
    assert.ok(was.down > 200, `the question is too short to tell anything (${was.down})`);
    await page.waitForTimeout(200);
    await page.keyboard.press("Escape");
    const heading = dialog.getByText("Discard your changes?");
    await heading.waitFor();
    await page.waitForTimeout(300);
    const [asks, box] = [await body(), await heading.boundingBox()];
    assert.ok(asks.end > 0, "the discard question fits, so it tells nothing");
    assert.equal(asks.down, 0, "the discard question opens at its first line, largest text, iPhone SE");
    assert.ok(box.y >= asks.top && box.y + box.height <= asks.bottom, `"Discard your changes?" from ${box.y} to ${box.y + box.height}, in view from ${asks.top} to ${asks.bottom}`);
    await dialog.getByRole("button", { name: "Keep editing", exact: true }).click();
    await field.waitFor();
    await page.waitForTimeout(400);
    const back = (await body()).down;
    assert.ok(Math.abs(back - was.down) <= 1, `Keep editing: ${back} down, was ${was.down}`);
    at.push(`largest text, ${Math.round(was.down)} down: asked at its first line (${Math.round(box.y)} to ${Math.round(box.y + box.height)}), then ${Math.round(back)} down again`);
    assert.deepEqual(errors, []);
    await page.close();
  }
  const { page, errors, dialog, button, again } = await open({ width: 375, height: 667 }, unanswered);
  const field = dialog.getByRole("textbox");
  if (!(await field.count())) await dialog.getByRole("button", { name: / Other$/ }).click();
  await field.pressSequentially("Attending Q");
  await page.keyboard.press("Escape");
  await dialog.getByText("Discard your changes?").waitFor();
  const bar = await Promise.all(["Keep editing", "Discard", "Crisis"].map((name) => dialog.getByRole("button", { name, exact: true }).boundingBox()));
  assert.ok(bar.every((b, i) => b.y + b.height <= 96 && (!i || b.x >= bar[i - 1].x + bar[i - 1].width)), "Keep editing, Discard and Crisis are one row");
  // S-888 (78): Crisis is a pill and Discard is words alone, in the danger colour.
  const looks = await Promise.all(["Discard", "Crisis"].map((name) => dialog.getByRole("button", { name, exact: true }).evaluate((el) => {
    const s = getComputedStyle(el), words = [...el.querySelectorAll("*")].find((x) => !x.childElementCount && x.textContent);
    return { pill: s.backgroundColor !== "rgba(0, 0, 0, 0)" || (parseFloat(s.borderTopWidth) > 0 && s.borderTopColor !== "rgba(0, 0, 0, 0)"), ink: getComputedStyle(words).color };
  })));
  assert.deepEqual(looks.map((x) => x.pill), [false, true], "S-888 (78): Discard looks like Crisis");
  assert.equal(looks[0].ink, looks[1].ink, "S-888 (78): Discard is not in the danger colour");
  await dialog.getByRole("button", { name: "Keep editing", exact: true }).click();
  assert.equal(await field.inputValue(), "Attending Q", "S-892: Escape asked, and Keep editing has the words");
  await dialog.getByRole("button", { name: "Crisis", exact: true }).click();
  await button(/Malignant hyperthermia/).waitFor();
  await page.goBack();
  await field.waitFor();
  assert.equal(await field.inputValue(), "Attending Q", "S-866: the words are there after Crisis");
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "Discard", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await again();
  await dialog.waitFor();
  if (await field.count()) assert.equal(await field.inputValue(), "", "S-892: discarded");
  // S-888 (66): the message box of Your plan as a text is as tall as its words, and grows with them.
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await button(/^Plan and notes/).click();
  await button(/^Message to/).click();
  const message = dialog.getByRole("textbox", { name: "Message", exact: true });
  const [short, long] = [await message.evaluate((el) => el.clientHeight), "Synthetic line of the message.\n".repeat(12)];
  await message.fill(long);
  const box = await message.evaluate((el) => [el.scrollHeight, el.clientHeight]);
  assert.ok(box[0] <= box[1] && box[1] > short, `S-888 (66): the message is ${box[0]} tall in a box of ${box[1]} (was ${short})`);
  at.push(`the message box ${short}, with twelve lines more ${box[1]}`);
  assert.deepEqual(errors, []);
  await page.close();
  return at.join("; ");
}

async function shortcuts(browser) {
  const { page, errors, go, tap, text } = await offlinePage(browser);
  await go("/log");
  await tap("Labor epidural");
  for (const label of ["Site", "Attending"])
    await page
      .getByLabel(label + " (as on your ACGME list)", { exact: true })
      .fill(label + " A");
  await answerStarter(page);
  await tap("Save case");
  await text("Undo").waitFor();
  await go("/today");
  for (const title of ["How will you use Gas?", "About your training"]) {
    if (await text(title).isVisible()) await tap("Skip");
  }
  let count = 1;
  const dialog = page.getByRole("dialog", { name: "Confirm case" });
  const today = async () => {
    await text("Today").click();
    await page.waitForURL(/\/today$/);
  };
  // No navigation reload or test-only state reset between any of these visits.
  // S-006: template shortcuts moved from Today to the Log tab's template row (packet 006); Repeat last stays on Today.
  const logTab = () => page.getByRole("tab", { name: "Log", exact: true }).click();
  const entries = [
    {
      name: "Log tab template",
      open: async () => {
        await logTab();
        await page
          .getByRole("button", { name: "Labor epidural", exact: true })
          .filter({ visible: true })
          .first()
          .click();
        await answerStarter(page);
      },
    },
    {
      name: "Repeat last on Today",
      open: () =>
        page
          .getByRole("button", { name: /^Repeat last ·/ })
          .filter({ visible: true })
          .first()
          .click(),
    },
  ];
  for (const entry of entries) {
    for (let i = 0; i < 2; i++) {
      await entry.open();
      await dialog.waitFor();
      await dialog
        .getByRole("button", { name: "Save case", exact: true })
        .click();
      await dialog.waitFor({ state: "hidden" });
      await text("Undo").waitFor();
      const log = await rows(page, "log");
      assert.equal(log.length, ++count, entry.name);
      assert.equal(new Set(log.map((r) => r.caseId)).size, count);
      await today();
    }
  }
  // A cancelled request cannot reopen on a plain tab visit.
  await page
    .getByRole("button", { name: /^Repeat last ·/ })
    .first()
    .click();
  await tap("Cancel");
  await dialog.waitFor({ state: "hidden" });
  await today();
  // One capture bar on Today (S-006), and a plain visit to the Log tab opens no dialog.
  assert.equal(
    await page
      .getByText("Paste or type a case", { exact: true })
      .filter({ visible: true })
      .count(),
    1,
  );
  await logTab();
  await text("Labor epidural").waitFor();
  assert.equal(await dialog.count(), 0);
  assert.equal((await rows(page, "log")).length, count);
  // The detailed form (Today's "Detailed log" tile before S-006) is in the Log tab's ⋯ menu since S-007 unit 4:
  // Log tab, ⋯, then the form.
  await today();
  await logTab();
  await page.getByLabel(/^More: board/).filter({ visible: true }).first().click();
  await tap("Log a case (detailed form)");
  await page.waitForURL(/\/log\/new-case$/);
  await page
    .getByLabel(/Case month/)
    .first()
    .waitFor();
  assert.deepEqual(errors, []);
  await page.close();
}
(async () => {
  const browser = await chromium.launch();
  try {
    await firstCase(browser, false);
    await firstCase(browser, true);
    console.log(
      "Quick Log: both typing orders retain focus and full stored values",
    );
    await start(browser);
    console.log(
      "Start: refused write, retry, double tap and simultaneous template",
    );
    await interaction(browser);
    console.log(
      "Editors: accessible dialogs, height, typing, keyboard escape, rotation, discard, date, Crisis return and catalogue",
    );
    console.log(`Log sheet (S-887, S-892): ${await logSheet(browser)}; typed words asked about, kept over Crisis, dropped by Discard`);
    console.log(`Starting totals (T-C3.6b): ${await totalsSheet(browser)}; its address leads to Log`);
    console.log(`A refused Save (S-897): ${await totalsRefused(browser)}`);
    await crisisHeld(browser);
    console.log("Crisis held as a save closes its sheet (S-899): the list opens and stays; slid off, passed onto it or resting on it, nothing opens; the totals are stored");
    await crisisTwice(browser);
    console.log("Crisis tapped two and three times in a sheet (S-899): the list is there once, one Back leaves it");
    console.log(`Wrap up (T-C3.6c, K-23a): ${await wrapUp(browser)}; answers kept over Crisis; its address leads to Log`);
    await firstRunSheet(browser);
    console.log("About your training (T-C3.6c): typed site kept over Crisis, Escape keeps the card, the site and the length, what Done refuses is said under its box, one Program length (S-888), Done keeps the site and the exact start; its address leads to Today");
    await shortcuts(browser);
    console.log(
      "Today and Log: repeated template, repeat last and plain tab return in a single session",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
