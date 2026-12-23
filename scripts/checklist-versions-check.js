#!/usr/bin/env node
// S-047: checklist versions on the web export at 375x667. Copy a setup -> a simulated Gas update shows a diff that
// changes nothing until a line is taken -> take and remove lines -> make a version for an attending -> a case with that
// attending offers the version -> Save as mine from the case. Synthetic text only; Gas's setup content is not changed
// (the "update" is simulated by editing the saved copy's record of the setup).
// Usage: node scripts/checklist-versions-check.js expo/dist (exits 1 on a failure)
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
    const tap = async (name) => { const b = btn(name).first(); await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click(); await page.waitForTimeout(500); };
    const read = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{"data":[]}').data, k);
    const write = (k, data) => page.evaluate(([k, data]) => { const v = JSON.parse(localStorage.getItem(k)); v.data = data; localStorage.setItem(k, JSON.stringify(v)); }, [k, data]);
    const small = [];
    const size = async (name) => { const b = btn(name).first(); const box = await b.boundingBox(); if (!box || box.height < 44 || box.width < 44) small.push(String(name)); };

    await go("/library/setup-cesarean"); await page.waitForTimeout(1500);
    await tap("Make it mine");
    await page.waitForURL(/my-checklists\/my-/); await page.waitForTimeout(800);
    let [l] = await read(LISTS);
    check("copy keeps the setup's texts and hash", l.from === "setup-cesarean" && /^[0-9a-f]{8}$/.test(l.base.hash) && l.base.phases.length === l.phases.length);
    check("no Gas update on a fresh copy", (await btn(/^Gas updated this setup/).count()) === 0);

    // Simulate a Gas update: the copy's record says Gas once had "SYNTHETIC old line" and lacked its first line.
    const first = l.phases[0].items[0].text;
    l.base = { hash: "00000000", phases: l.base.phases.map((p, i) => (i ? p : { ...p, items: ["SYNTHETIC old line", ...p.items.slice(1)] })) };
    l.phases[0].items = [{ text: "SYNTHETIC old line", done: false }, ...l.phases[0].items.slice(1)];
    await write(LISTS, [l]);
    await page.reload(); await page.waitForTimeout(1500);
    const before = JSON.stringify((await read(LISTS))[0]);
    check("Gas update offered", (await btn("Gas updated this setup: see what changed").count()) === 1);
    await tap("Gas updated this setup: see what changed");
    check("diff shows Gas added and removed", (await page.getByText(/^Gas added · /).count()) === 1 && (await page.getByText(/^Gas removed · /).count()) === 1);
    check("seeing the diff changes nothing", JSON.stringify((await read(LISTS))[0]) === before);
    await size(/^Take this line: /); await size(/^Keep mine: /); await size(/^Remove it from mine: /);
    await tap(/^Take this line: /);
    l = (await read(LISTS))[0];
    check("taken line is first again, where Gas has it", l.phases[0].items[0].text === first);
    await tap(/^Remove it from mine: SYNTHETIC old line/);
    l = (await read(LISTS))[0];
    check("removed line is out of the list", !JSON.stringify(l.phases).includes("SYNTHETIC old line"));
    check("up to date: offer gone", (await btn(/^(Gas updated this setup|Hide what Gas changed)/).count()) === 0 && l.base.hash !== "00000000");

    // A version for an attending.
    await tap("Versions (0)");
    await page.getByLabel("For attending").fill("Dr Test");
    await size("Make version");
    await tap("Make version");
    await page.waitForURL((u) => !u.pathname.endsWith(l.id)); await page.waitForTimeout(800);
    let all = await read(LISTS);
    const v = all[0];
    check("version made, linked and tagged", all.length === 2 && v.versionOf === l.id && v.attending === "Dr Test" && v.title.endsWith(" · Dr Test"));
    check("opened the version", page.url().endsWith(`/my-checklists/${v.id}`));

    // A case with that attending offers the version.
    await go("/case/new"); await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "When: Today", exact: true }).click();
    await page.getByLabel("Note or board").fill("Synthetic case");
    await btn("Start the case").first().click();
    await page.waitForURL(/case\/case-/); await page.waitForTimeout(800);
    const cs = await storage.readOr(page, "pages", []);
    cs[0].draft.attending = "Dr Test";
    await storage.write(page, "pages", cs);
    await page.reload(); await page.waitForTimeout(1500);
    await tap("Add to this case");
    await tap("Use one of mine");
    const offered = btn(/\(this case's attending\)$/);
    check("case offers the attending's version", (await offered.count()) === 1 && (await offered.first().innerText()).includes("Dr Test"));
    await offered.first().click(); await page.waitForTimeout(800);
    let c = (await storage.readOr(page, "pages", []))[0];
    check("version's items on the case", c.checklist.some((i) => i.source === `my:${v.id}`));

    // Save as mine from the case.
    await size(/^Save as mine/);
    await tap(/^Save as mine/);
    await page.getByLabel("Name for the list").fill("Synthetic saved list");
    await tap("Save as a new list");
    all = await read(LISTS);
    check("saved as a new list, no ticks", all.length === 3 && all[0].title === "Synthetic saved list" && !all[0].versionOf && all[0].phases.every((p) => p.items.every((i) => !i.done)));
    check("Open it offered", (await btn("Open it in My checklists").count()) === 1);
    await tap(/^Save as mine/);
    check("version save offered for the case's attending", (await btn(/^Save as a version of “.+” for Dr Test$/).count()) === 1);
    await tap(/^Save as a version of /);
    all = await read(LISTS);
    check("saved as a new version of the list it came from", all.length === 4 && all[0].versionOf === l.id && all[0].attending === "Dr Test");
    check(`targets >= 44 pt${small.length ? ` (small: ${small.join(", ")})` : ""}`, small.length === 0);
    check("no page errors", errors.length === 0);
  } catch (e) {
    out.push([`threw: ${e.message.split("\n").slice(0, 3).join(" / ")}`, false]);
  }
  for (const [k, ok] of out) console.log(ok ? "OK  " : "FAIL", k);
  await browser.close();
  process.exit(out.length && out.every(([, ok]) => ok) ? 0 : 1);
})();
