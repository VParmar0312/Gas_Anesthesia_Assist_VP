// Synthetic editor regression checks. Run after exporting the web app.
const { chromium } = require("../expo/node_modules/playwright");
const assert = require("node:assert/strict");
const offlinePage = require("./offline-page");
const answerStarter = require("./answer-starter");
const logKey = "gas:acgme-cases:v1";
const plansKey = "gas:cases-workspace:v1";
const rows = (page, key) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k))?.data ?? [], key);

async function refuseOnce(page, key) {
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === key) {
        Storage.prototype.setItem = original;
        throw new Error("Synthetic write failure");
      }
      return original.call(this, k, v);
    };
  }, key);
}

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
  const log = await rows(page, logKey);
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
  await refuseOnce(page, plansKey);
  await tap("Start the case");
  await page
    .getByText(/This phone did not save/)
    .first()
    .waitFor();
  assert.equal(await field.inputValue(), "Lap chole");
  assert.equal((await rows(page, plansKey)).length, 0);
  await submit.evaluate((el) => {
    el.click();
    el.click();
  });
  await page.waitForURL(/case\/case-/);
  const plans = await rows(page, plansKey);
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
  const next = await rows(page, plansKey);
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
  const before = (await site.boundingBox()).y;
  await tap("Expand");
  await text("Shrink").waitFor();
  assert.ok((await site.boundingBox()).y < before);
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
  await page.setViewportSize({ width: 667, height: 320 });
  // The action moves from the pinned area into the scroll content after layout.
  await dialog
    .getByRole("button", { name: "Shrink", exact: true })
    .waitFor({ state: "detached" });
  await footer.scrollIntoViewIfNeeded();
  assert.equal(await site.inputValue(), "Main OR");
  assert.equal(await dialog.getByLabel(/Private note/).inputValue(), "Example");
  await tap("Cancel");
  await tap("Discard");
  await dialog.waitFor({ state: "hidden" });
  assert.equal((await rows(page, logKey)).length, 0);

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
  assert.equal((await rows(page, plansKey)).length, 0);
  await page.goBack();
  await start.waitFor();
  assert.equal(await field.inputValue(), "TKA");
  await tap("Cancel");
  await tap("Discard");
  await start.waitFor({ state: "hidden" });
  assert.equal((await rows(page, plansKey)).length, 0);

  await go("/catalogue");
  await tap("Try the case editor");
  const sample = await inspectDialog(page, "Sample editor");
  await sample.getByRole("button", { name: "Done", exact: true }).click();
  await sample.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
  await page.close();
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
      const log = await rows(page, logKey);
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
  assert.equal((await rows(page, logKey)).length, count);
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
