// Synthetic editor regression checks. Run after exporting the web app.
const { chromium } = require("../expo/node_modules/playwright");
const assert = require("node:assert/strict");
const offlinePage = require("./offline-page");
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
  const field = page.getByLabel("Case, board line or attending");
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
  const template = page.getByRole("button", { name: /^Labor epidural ·/ });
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
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
