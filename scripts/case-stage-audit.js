/** S-004. Offline synthetic case, reduced motion, no permission or live services. */
const assert = require("node:assert/strict");
const { chromium } = require("../expo/node_modules/playwright");
const offlinePage = require("./offline-page");
const contrast = require("./contrast-measure");

async function audit(browser, scheme) {
  const { page, go, text, tap, errors } = await offlinePage(browser);
  await page.emulateMedia({ colorScheme: scheme });
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).filter({ visible: true });
  const key = "gas:cases-workspace:v1";
  const cases = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data, key);
  const inspect = async (label) => {
    await page.waitForTimeout(450);
    await page.addScriptTag({
      path: require.resolve("../expo/node_modules/axe-core/axe.min.js"),
    });
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      });
      return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
    });
    const measure = await contrast(page);
    console.log(
      scheme,
      label,
      "axe",
      JSON.stringify(violations),
      "contrast",
      measure.n,
      measure.fail,
      measure.min,
    );
    assert.deepEqual(violations, []);
    assert.ok(measure.n);
    assert.equal(measure.fail, 0);
    if (process.env.OUT)
      await page.screenshot({
        path: process.env.OUT + "/" + scheme + "-" + label + ".png",
      });
  };
  await go("/case/new");
  await page.getByLabel("Note or board").fill("Lap chole");
  await tap("Start the case");
  await page.waitForURL(/case\/case-/);
  await button("Start case").waitFor();
  await inspect("prep");
  const box = page.getByRole("checkbox").first();
  const label = await box.getAttribute("aria-label");
  assert.ok(label);
  await box.click();
  await page
    .getByText(/^Checklist \(1\//)
    .first()
    .waitFor();
  await inspect("checked");
  const before = await cases();
  await tap("Start case");
  await button("Case done · log it").waitFor();
  assert.equal(await button("In room").getAttribute("aria-pressed"), "true");
  assert.equal(
    await page.getByRole("checkbox", { name: label, exact: true }).count(),
    0,
  );
  assert.deepEqual(await cases(), before);
  await inspect("room");
  await tap("Case done · log it");
  const sheet = page.getByRole("dialog");
  await sheet.waitFor();
  await inspect("log");
  await sheet.getByRole("button", { name: "Cancel", exact: true }).click();
  await sheet.waitFor({ state: "hidden" });
  await tap("Prep");
  assert.equal(
    await page
      .getByRole("checkbox", { name: label, exact: true })
      .getAttribute("aria-checked"),
    "true",
  );
  assert.deepEqual(await cases(), before);
  await tap("Plan and notes");
  const notes = page.getByLabel(
    "Notes for this case (no patient identifiers)",
    { exact: true },
  );
  await notes.fill("Synthetic rehearsal");
  await tap("Plan and notes");
  await tap("In room");
  await tap("Plan and notes");
  assert.equal(await notes.inputValue(), "Synthetic rehearsal");
  // S-075: leaving the field saved the notes; no "Save notes" tap.
  await page.waitForFunction(
    (k) =>
      JSON.parse(localStorage.getItem(k)).data[0].notes ===
      "Synthetic rehearsal",
    key,
  );
  await text("Saved.").waitFor();
  assert.equal((await cases())[0].notes, "Synthetic rehearsal");
  // Typing clears the old notice. Tapping "Save notes" saves and the notice comes back; on the web the press blurs
  // the field first, so the blur save may be the one that does it.
  await notes.fill("Synthetic rehearsal, second line");
  assert.equal(await text("Saved.").count(), 0);
  await tap("Save notes");
  await text("Saved.").waitFor();
  await page.waitForFunction(
    (k) =>
      JSON.parse(localStorage.getItem(k)).data[0].notes ===
      "Synthetic rehearsal, second line",
    key,
  );
  await tap("Add to this case");
  await page
    .getByLabel("An item of your own", { exact: true })
    .fill("Rehearsal item");
  await tap("Add the item");
  await text("Added.").waitFor();
  assert.ok(
    (await cases())[0].checklist.some(
      (i) => i.source === "mine" && i.text === "Rehearsal item",
    ),
  );
  await tap("History and delete");
  await text("Delete this case").waitFor();
  await go("/or");
  await button("In room").waitFor();
  assert.equal(await button("In room").getAttribute("aria-pressed"), "true");
  await inspect("or");
  await tap("History and delete");
  // S-075: Delete asks first. A dismissed question keeps the case; its words are generic.
  const asked = [];
  page.once("dialog", (d) => {
    asked.push(d.message());
    void d.dismiss();
  });
  await tap("Delete this case");
  await page.waitForTimeout(400);
  assert.deepEqual(asked, ["Delete this case? This cannot be undone."]);
  assert.equal((await cases()).length, 1);
  page.once("dialog", (d) => void d.accept());
  await tap("Delete this case");
  await page.waitForFunction(
    (k) => JSON.parse(localStorage.getItem(k)).data.length === 0,
    key,
  );
  assert.deepEqual(await cases(), []);
  // A fresh route sweep never sees this control until the first-run cards are gone.
  for (const item of ["Lap chole", "TKA"]) {
    await go("/case/new");
    await button("When: Today").click();
    await page.getByLabel("Note or board").fill(item);
    await tap("Start the case");
    await page.waitForURL(/case\/case-/);
    await button("Start case").waitFor();
  }
  const batch = page.getByRole("button", {
    name: /Log all of today.*Finish later for 2/,
  });
  await go("/today");
  for (let i = 0; i < 2; i++) {
    const skip = page
      .getByText("Skip", { exact: true })
      .filter({ visible: true })
      .first();
    await page.waitForTimeout(900);
    if (await skip.isVisible()) await skip.click();
  }
  await batch.waitFor();
  await inspect("batch-today");
  await go("/or");
  await batch.waitFor();
  await inspect("batch-or");
  assert.ok((await cases()).every((c) => !c.loggedAt));
  await batch.click();
  await page.waitForFunction(
    (k) => JSON.parse(localStorage.getItem(k)).data.every((x) => x.loggedAt),
    key,
  );
  const rows = await cases();
  assert.equal(rows.length, 2);
  assert.ok(rows.every((c) => c.asks.length > 0));
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("gas:acgme-cases:v1")).data.length,
    ),
    2,
  );
  console.log("PASS: two logged explicitly, both still owe answers");
  assert.deepEqual(errors, []);
  await page.close();
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const scheme of ["light", "dark"]) await audit(browser, scheme);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
