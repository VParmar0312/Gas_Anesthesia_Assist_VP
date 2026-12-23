#!/usr/bin/env node
// S-048: edit a checklist on the case on the web export at 375x667. A list of mine goes on a synthetic case; in Edit
// list the case asks once, in one line, "Only this case" or "Also update <list>"; edits with "Only this case" leave the
// list as it was, "Also update" changes that list; ticks never reach the list; Move and Add line work in place.
// Usage: node scripts/case-list-edits-check.js expo/dist (exits 1 on a failure)
const { chromium } = require("../expo/node_modules/playwright");
const offlinePage = require("./offline-page");
const storage = require("./case-storage");
const LISTS = "gas:my-checklists:v1";
(async () => {
  const browser = await chromium.launch();
  const out = [];
  const check = (name, ok) => out.push([name, !!ok]);
  try {
    const { page, go, errors } = await offlinePage(browser);
    const btn = (name) => page.getByRole("button", { name, exact: typeof name === "string" }).filter({ visible: true });
    const tap = async (name) => { const b = btn(name).first(); await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click(); await page.waitForTimeout(600); };
    const read = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{"data":[]}').data, k);
    const cases = () => storage.readOr(page, "pages", []);
    const items = (l) => l.phases.flatMap((p) => p.items.map((i) => i.text));
    const small = [];
    const size = async (name) => { const b = btn(name).first(); const box = await b.boundingBox(); if (!box || box.height < 44 || box.width < 44) small.push(String(name)); };

    await go("/my-checklists"); await page.waitForTimeout(1500);
    await tap("New checklist");
    await page.getByLabel("Name", { exact: true }).fill("Synthetic room list");
    await page.getByLabel("Items, one per line (optional)").fill("Room:\nSuction on\nSuction tested\nSuction tubing spare");
    await tap("Create checklist");
    await page.waitForTimeout(800);
    const listBefore = JSON.stringify((await read(LISTS))[0]);

    await go("/case/new"); await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "When: Today", exact: true }).click();
    await page.getByLabel("Note or board").fill("Synthetic case");
    await btn("Start the case").first().click();
    await page.waitForURL(/case\/case-/); await page.waitForTimeout(1000);
    await tap("Add to this case");
    await tap("Use one of mine");
    await tap("Synthetic room list");
    let c = (await cases())[0];
    check("list on the case", c.checklist.filter((i) => i.source && i.source.startsWith("my:")).length === 3);

    // Tick on the case: the list is untouched.
    await page.getByRole("checkbox", { name: "Suction on" }).first().click(); await page.waitForTimeout(500);
    check("tick saved on the case", (await cases())[0].checklist.find((i) => i.text === "Suction on").done === true);
    check("tick never reaches the list", JSON.stringify((await read(LISTS))[0]) === listBefore);

    // Edit list: the one-line choice, defaulting to Only this case.
    const edit = btn(/^Edit list: /);
    let found = false;
    for (let k = 0; k < (await edit.count()) && !found; k++) {
      await edit.nth(k).click(); await page.waitForTimeout(500);
      found = (await btn(/^Move down: Suction on/).count()) > 0;
      if (!found) { await btn(/^Done editing: /).first().click(); await page.waitForTimeout(300); }
    }
    check("edit mode shows Move and the choice", found && (await page.getByText("Edits to lines from “Synthetic room list”").count()) === 1);
    check("defaults to Only this case", (await btn(/: Only this case$/).count()) === 1 && !(await cases())[0].alsoUpdate);
    await size(/^Move down: /); await size(/^Move up: /); await size(/^Add line: /); await size(/: Only this case$/); await size(/: Also update Synthetic room list$/);

    await tap(/^Edit “Suction tested/);
    await page.getByLabel("Item text").fill("Suction tested, case only");
    await tap("Save");
    c = (await cases())[0];
    check("Only this case: case changed", c.checklist.some((i) => i.text === "Suction tested, case only"));
    check("Only this case: list byte-identical", JSON.stringify((await read(LISTS))[0]) === listBefore);

    await tap(/: Also update Synthetic room list$/);
    check("choice remembered on the case", ((await cases())[0].alsoUpdate || []).length === 1);
    await tap(/^Edit “Suction tubing spare/);
    await page.getByLabel("Item text").fill("Spare suction tubing");
    await tap("Save");
    let l = (await read(LISTS))[0];
    check("Also update: list changed", items(l).includes("Spare suction tubing") && !items(l).includes("Suction tubing spare"));
    check("Also update: said so", (await page.getByText("Also updated “Synthetic room list”.").count()) === 1);
    await tap(/^Move down: Suction on/);
    l = (await read(LISTS))[0];
    c = (await cases())[0];
    const caseOrder = c.checklist.filter((i) => i.source && i.source.startsWith("my:")).map((i) => i.text);
    check("Move down on the case", caseOrder.indexOf("Suction on") > caseOrder.indexOf("Suction tested, case only"));
    check("ticks stay on the case after a move", c.checklist.find((i) => i.text === "Suction on").done === true && l.phases.every((p) => p.items.every((i) => !i.done)));
    await page.getByLabel(/^Add to /).first().fill("Synthetic added line");
    await tap(/^Add line: /);
    l = (await read(LISTS))[0];
    check("Add line on the case and the list", (await cases())[0].checklist.some((i) => i.text === "Synthetic added line") && items(l).includes("Synthetic added line"));
    check(`targets >= 44 pt${small.length ? ` (small: ${small.join(", ")})` : ""}`, small.length === 0);
    check("no page errors", errors.length === 0);
  } catch (e) {
    out.push([`threw: ${e.message.split("\n").slice(0, 3).join(" / ")}`, false]);
  }
  for (const [k, ok] of out) console.log(ok ? "OK  " : "FAIL", k);
  await browser.close();
  process.exit(out.length && out.every(([, ok]) => ok) ? 0 : 1);
})();
