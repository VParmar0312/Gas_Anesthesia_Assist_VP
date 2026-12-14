#!/usr/bin/env node
// S-054: with no open case a tool page shows no Add to case; after starting a synthetic case, Add to case puts the
// tool on it, the button turns into "On the case", and the case page's Open chip returns to the tool. Also a drug page.
// Usage: node scripts/add-to-case-check.js expo/dist (exits 1 on a failure)
const { chromium } = require("../expo/node_modules/playwright");
const offlinePage = require("./offline-page");
(async () => {
  const browser = await chromium.launch();
  const out = [];
  try {
    const { page, go, tap, errors } = await offlinePage(browser);
    const btn = (name) => page.getByRole("button", { name }).filter({ visible: true });
    await go("/tool/apfel"); await page.getByText("Apfel PONV risk").first().waitFor();
    await page.waitForTimeout(800);
    out.push(["no case: no Add to case", (await btn(/^Add to case/).count()) === 0]);
    await go("/case/new");
    await page.getByRole("button", { name: "When: Today", exact: true }).click();
    await page.getByLabel("Note or board").fill("Lap chole");
    await tap("Start the case");
    await page.waitForURL(/case\/case-/);
    const caseUrl = new URL(page.url()).pathname;
    await go("/tool/apfel"); await page.waitForTimeout(1200);
    const add = btn(/^Add to case · /);
    out.push(["case open: Add to case shown", (await add.count()) === 1]);
    if (await add.count()) await add.first().click();
    await page.waitForTimeout(800);
    out.push(["after tap: On the case", (await btn(/^On the case · open /).count()) === 1]);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:cases-workspace:v1")).data[0].checklist.filter((i) => i.source === "library:apfel").length);
    out.push(["saved once on the case", saved === 1]);
    await go(caseUrl); await page.waitForTimeout(1200);
    // A reference item has no section of its own, so it sits under "Other", which starts folded.
    const other = btn(/^Other, /);
    if (await other.count()) await other.first().click();
    await page.waitForTimeout(400);
    await page.getByText("Apfel PONV risk", { exact: true }).first().scrollIntoViewIfNeeded().catch(() => {});
    const open = btn(/^Open Apfel PONV risk, opens calculator$/);
    out.push(["case page: item and Open chip", (await open.count()) === 1]);
    if (await open.count()) { await open.first().click(); await page.waitForTimeout(1000); }
    out.push(["Open returns to the tool", /\/tool\/apfel/.test(page.url())]);
    await go("/library/drug-1"); await page.waitForTimeout(1200);
    const addDrug = btn(/^Add to case · /);
    if (await addDrug.count()) await addDrug.first().click();
    await page.waitForTimeout(600);
    out.push(["drug page adds too", (await btn(/^On the case · open /).count()) === 1]);
    await go(caseUrl); await page.waitForTimeout(1200);
    // A drug page goes under Drugs (S-054); open it if it is folded.
    if ((await btn(/^Drugs, /).count()) && (await btn(/^Drugs, /).first().getAttribute("aria-expanded")) !== "true")
      await btn(/^Drugs, /).first().click();
    await page.waitForTimeout(400);
    out.push(["drug item opens page, not calculator", (await btn(/^Open .*, opens page$/).count()) === 1]);
    await go("/library/labs"); await page.waitForTimeout(1200);
    const addLabs = btn(/^Add to case · /);
    if (await addLabs.count()) await addLabs.first().click();
    await page.waitForTimeout(600);
    out.push(["Labs page adds too", (await btn(/^On the case · open /).count()) === 1]);
    out.push(["no page errors", errors.length === 0]);
  } finally {
    await browser.close();
  }
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  process.exit(out.every(([, v]) => v) ? 0 : 1);
})();
