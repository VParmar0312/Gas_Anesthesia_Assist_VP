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
  // U2.7: the stage control is a segmented tab list (Prep, In room, Log); a segment reports aria-selected.
  const tab = (name) =>
    page.getByRole("tab", { name, exact: true }).filter({ visible: true });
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
  // U2.7: the footer reads "Case done · log it" at every stage.
  await button("Case done · log it").waitFor();
  assert.equal(await tab("Prep").getAttribute("aria-selected"), "true");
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
  await tap("In room");
  await button("Case done · log it").waitFor();
  assert.equal(await tab("In room").getAttribute("aria-selected"), "true");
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
  await sheet.getByRole("button", { name: "Close", exact: true }).click();
  await sheet.waitFor({ state: "hidden" });
  // S-409 to S-416: Prep is under where Close was, and a second tap there within 500 ms is taken for a bounce.
  await page.waitForTimeout(600);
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
  await tab("In room").waitFor();
  assert.equal(await tab("In room").getAttribute("aria-selected"), "true");
  await inspect("or");
  await tap("History and delete");
  // U2.7: Delete asks nothing. The case page shows only "Case deleted." with Undo (generic words), the case stays
  // saved through the window, and Undo keeps it.
  const asked = [];
  const onDialog = (d) => {
    asked.push(d.message());
    void d.dismiss();
  };
  page.on("dialog", onDialog);
  await tap("Delete this case");
  await text("Case deleted.").waitFor();
  assert.equal(await text("History and delete").count(), 0);
  assert.equal((await cases()).length, 1);
  await inspect("undo");
  await tap("Undo");
  await tab("In room").waitFor();
  await page.waitForTimeout(400);
  assert.equal((await cases()).length, 1);
  // A second Delete, left alone, commits after the window.
  await tap("History and delete");
  await tap("Delete this case");
  await text("Case deleted.").waitFor();
  assert.equal((await cases()).length, 1, "nothing removed inside the window");
  await page.waitForFunction(
    (k) => JSON.parse(localStorage.getItem(k)).data.length === 0,
    key,
    { timeout: 15000 },
  );
  assert.deepEqual(await cases(), []);
  page.off("dialog", onDialog);
  assert.deepEqual(asked, [], "no question asked");
  // U2.7b: a delete on /case/{id} left in front through the window goes back once the case is written away. (The
  // write unmounts the page; the page decides before it.) The case is opened from its Plan card, a push, so there is
  // a screen to go back to: a page loaded straight at /case/{id} is alone in its stack and Back has nowhere to go.
  const openCase = async () => {
    await go("/case/new");
    await page.getByLabel("Note or board").fill("Lap chole");
    await tap("Start the case");
    await page.waitForURL(/case\/case-/);
    const at = new URL(page.url()).pathname;
    await go("/plan");
    await page
      .getByRole("button", { name: /Lap chole/ })
      .filter({ visible: true })
      .first()
      .click();
    await page.waitForURL((u) => u.pathname === at);
    await button("Case done · log it").waitFor();
    await tap("History and delete");
    await tap("Delete this case");
    await text("Case deleted.").waitFor();
  };
  const written = () =>
    page.waitForFunction(
      (k) => JSON.parse(localStorage.getItem(k)).data.length === 0,
      key,
      { timeout: 15000 },
    );
  await openCase();
  await written();
  await page.waitForURL((u) => !/\/case\//.test(u.pathname));
  assert.equal(
    new URL(page.url()).pathname,
    "/plan",
    "back to where it was opened",
  );
  console.log(
    scheme,
    "delete on /case/{id}: leaves /case/ for",
    new URL(page.url()).pathname,
  );
  // The header Crisis button pushes the crisis list over the case page inside the window: the commit never pops it.
  await openCase();
  await button("Crisis").click();
  await page.waitForURL((u) => u.pathname === "/or/crisis");
  await written();
  await page.waitForTimeout(1500);
  assert.equal(new URL(page.url()).pathname, "/or/crisis", "or/crisis stays");
  await text("Crisis scenarios").waitFor();
  console.log(scheme, "Crisis during the window: still on /or/crisis");
  // S-139: a case page loaded straight at /case/{id} is alone in its stack, so there is nothing to go back to. Once the
  // delete is written the page opens the start (Today) instead of staying on "This case is no longer saved."
  await go("/case/new");
  await page.getByLabel("Note or board").fill("Lap chole");
  await tap("Start the case");
  await page.waitForURL(/case\/case-/);
  const alone = new URL(page.url()).pathname;
  await go(alone);
  await button("Case done · log it").waitFor();
  await tap("History and delete");
  await tap("Delete this case");
  await text("Case deleted.").waitFor();
  await written();
  // The start route ("/") redirects to the start tab, so wait for where it settles.
  await page.waitForURL((u) => !/\/case\//.test(u.pathname) && u.pathname !== "/", {
    timeout: 10000,
  });
  assert.equal(
    new URL(page.url()).pathname,
    "/today",
    "a case opened by its address lands on Today after the delete",
  );
  console.log(
    scheme,
    "delete on /case/{id} opened by address: lands on",
    new URL(page.url()).pathname,
  );
  // S-139: a delete the phone refuses to write. Storage refuses every write from inside the Undo window on; the case
  // comes back with the plain sentence above the footer, and it is still saved. (The haptic is silent on the web.)
  await go("/case/new");
  await page.getByLabel("Note or board").fill("Lap chole");
  await tap("Start the case");
  await page.waitForURL(/case\/case-/);
  await button("Case done · log it").waitFor();
  await tap("History and delete");
  await tap("Delete this case");
  await text("Case deleted.").waitFor();
  await page.evaluate(() => {
    window.__gasSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      throw new DOMException("synthetic full disk", "QuotaExceededError");
    };
  });
  await page
    .getByText(/^This phone did not save the change\./)
    .filter({ visible: true })
    .first()
    .waitFor({ timeout: 15000 });
  await button("Case done · log it").waitFor();
  assert.equal(await text("Case deleted.").count(), 0);
  assert.equal((await cases()).length, 1, "the refused delete kept the case");
  await inspect("delete-refused");
  await page.evaluate(() => {
    Storage.prototype.setItem = window.__gasSetItem;
    delete window.__gasSetItem;
  });
  console.log(scheme, "refused delete: the case is back with the sentence");
  // With storage working again the same delete goes through, which leaves the list empty for the batch below.
  await tap("History and delete");
  await tap("Delete this case");
  await text("Case deleted.").waitFor();
  await written();
  // A fresh route sweep never sees this control until the first-run cards are gone.
  for (const item of ["Lap chole", "TKA"]) {
    await go("/case/new");
    await button("When: Today").click();
    await page.getByLabel("Note or board").fill(item);
    await tap("Start the case");
    await page.waitForURL(/case\/case-/);
    await button("Case done · log it").waitFor();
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
