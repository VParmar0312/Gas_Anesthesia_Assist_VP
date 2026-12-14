#!/usr/bin/env node
// S-054: with no open case a tool page shows no Add to case; after starting a synthetic case, Add to case puts the
// tool on it, the button turns into "On the case", and the case page's Open chip returns to the tool. Also a drug page,
// a dose line and the ABG worksheet's typed values into the notes, setup checklists in part, and the case page's own
// Library search.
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
    // S-054: the drug page's dose line into the case notes, word for word, once.
    await go("/library/drug-2"); await page.waitForTimeout(1200);
    const dose = btn(/^Dose to case notes · /);
    out.push(["drug page: Dose to case notes", (await dose.count()) === 1]);
    if (await dose.count()) await dose.first().click();
    await page.waitForTimeout(600);
    out.push(["after tap: Dose in case notes", (await btn(/^Dose in case notes · open /).count()) === 1]);
    const notes = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:cases-workspace:v1")).data[0].notes || "");
    out.push(["notes hold the dose line once", (notes.match(/\(Gas drug page\): /g) || []).length === 1]);
    // S-054: the ABG worksheet's typed values into the case notes, as typed; nothing offered before a value is typed.
    await go("/library/abg"); await page.waitForTimeout(1200);
    out.push(["ABG, nothing typed: no Values to case notes", (await btn(/^Values to case notes/).count()) === 0]);
    await page.getByLabel(/Arterial pH/).first().fill("7.31");
    await page.getByLabel(/Arterial CO₂/).first().fill("48");
    await page.waitForTimeout(400);
    const vals = btn(/^Values to case notes · /);
    out.push(["ABG typed: Values to case notes", (await vals.count()) === 1]);
    if (await vals.count()) await vals.first().click();
    await page.waitForTimeout(600);
    out.push(["after tap: Values in case notes", (await btn(/^Values in case notes · open /).count()) === 1]);
    const abgNotes = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:cases-workspace:v1")).data[0].notes || "");
    out.push(["notes hold the typed values once", abgNotes.split("ABG values (Gas worksheet): pH 7.31, PaCO₂ 48 mmHg").length === 2]);
    await go("/library/labs"); await page.waitForTimeout(1200);
    const addLabs = btn(/^Add to case · /);
    if (await addLabs.count()) await addLabs.first().click();
    await page.waitForTimeout(600);
    out.push(["Labs page adds too", (await btn(/^On the case · open /).count()) === 1]);
    // S-054: copy a setup checklist in part: tick two items, copy only those.
    await go("/library/setup-lap-chole"); await page.waitForTimeout(1500);
    out.push(["no ticks: no partial copy", (await btn(/^Copy the \d+ ticked/).count()) === 0]);
    const boxes = page.getByRole("checkbox").filter({ visible: true });
    await boxes.nth(0).click(); await boxes.nth(1).click(); await page.waitForTimeout(400);
    const part = btn("Copy the 2 ticked to my checklists");
    out.push(["two ticked: partial copy offered", (await part.count()) === 1]);
    if (await part.count()) { await part.first().click(); await page.waitForURL(/my-checklists\/my-/).catch(() => {}); }
    const mine = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:my-checklists:v1") || '{"data":[]}').data[0]);
    out.push(["my checklist holds the two items", !!mine && mine.phases.reduce((n, p) => n + p.items.length, 0) === 2 && /\(part\)$/.test(mine.title)]);
    // S-054: the ticked part of another setup onto the open case.
    await go("/library/setup-cesarean"); await page.waitForTimeout(1500);
    const cb = page.getByRole("checkbox").filter({ visible: true });
    await cb.nth(0).click(); await cb.nth(2).click(); await page.waitForTimeout(400);
    const toCase = btn(/^Add the 2 ticked to case · /);
    out.push(["case open: Add the 2 ticked to case", (await toCase.count()) === 1]);
    if (await toCase.count()) await toCase.first().click();
    await page.waitForTimeout(800);
    const onCase = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:cases-workspace:v1")).data[0].checklist.filter((i) => i.source === "setup-cesarean").length);
    out.push(["two setup items on the case", onCase === 2]);
    // S-054: from the case page itself: the Library search in "Add to this case" adds a page without leaving the case.
    await go(caseUrl); await page.waitForTimeout(1200);
    await btn("Add to this case").first().click(); await page.waitForTimeout(300);
    await btn("Add from the Library").first().click(); await page.waitForTimeout(300);
    const search = page.getByLabel("Search drugs, tools, blocks, setups").first();
    await search.fill("apfel"); await page.waitForTimeout(400);
    out.push(["case page search: Apfel already on the case", (await page.getByText("On the case: Apfel PONV risk").count()) === 1]);
    await search.fill("pecs"); await page.waitForTimeout(400);
    const pecs = btn("Add Pecs I/II and serratus anterior plane blocks");
    out.push(["case page search: a result to add", (await pecs.count()) === 1]);
    if (await pecs.count()) await pecs.first().click();
    await page.waitForTimeout(800);
    const pecsOn = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:cases-workspace:v1")).data[0].checklist.filter((i) => i.source === "library:block-pecs-serratus").length);
    out.push(["added once, still on the case page", pecsOn === 1 && new URL(page.url()).pathname === caseUrl]);
    out.push(["then reads as on the case", (await page.getByText("On the case: Pecs I/II and serratus anterior plane blocks").count()) === 1]);
    out.push(["no page errors", errors.length === 0]);
  } finally {
    await browser.close();
  }
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  process.exit(out.every(([, v]) => v) ? 0 : 1);
})();
