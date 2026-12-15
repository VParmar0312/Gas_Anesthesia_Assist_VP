#!/usr/bin/env node
// S-046: a list you own on the web export at 375x667: create -> tick -> add item -> rename -> reorder -> collapse ->
// reload -> duplicate -> delete -> Undo. Synthetic text only.
// Usage: node scripts/checklists-check.js expo/dist (exits 1 on a failure)
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
const KEY = "gas:my-checklists:v1";
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" })).newPage();
  const out = [];
  const check = (name, ok) => out.push([name, !!ok]);
  const btn = (name) => page.getByRole("button", { name, exact: typeof name === "string" }).filter({ visible: true });
  const tap = async (name) => { const b = btn(name).first(); await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click(); await page.waitForTimeout(500); };
  const lists = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{"data":[]}').data, KEY);
  const texts = (l) => l.phases.map((p) => [p.phase, ...p.items.map((i) => i.text)]);
  try {
    await page.goto(base + "/my-checklists", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    // Create: tap 1 "New checklist", type, tap 2 "Create checklist", tap 3 the first item.
    await tap("New checklist");
    await page.getByLabel("Name", { exact: true }).fill("Synthetic ortho list");
    await page.getByLabel("Items, one per line (optional)").fill("Before:\nTourniquet checked\nWarmer on\nAfter:\nPONV plan");
    await tap("Create checklist");
    await page.waitForURL(/my-checklists\/my-/).catch(() => {});
    await page.waitForTimeout(800);
    let l = (await lists())[0];
    check("created with 2 phases, 3 items", l && l.title === "Synthetic ortho list" && JSON.stringify(texts(l)) === JSON.stringify([["Before", "Tourniquet checked", "Warmer on"], ["After", "PONV plan"]]));
    check("opened the new list", /\/my-checklists\/my-/.test(page.url()));
    await page.getByRole("checkbox", { name: "Tourniquet checked" }).click(); await page.waitForTimeout(400);
    check("first tick saved (3 taps plus typing)", (await lists())[0].phases[0].items[0].done === true);
    // Edit: add an item, rename.
    await tap("Edit items");
    await page.getByLabel("Add to Before").fill("Suction on");
    await tap("Add item");
    check("item added to Before", JSON.stringify(texts((await lists())[0])[0]) === JSON.stringify(["Before", "Tourniquet checked", "Warmer on", "Suction on"]));
    await page.getByLabel("Checklist name").fill("Synthetic ortho list, Main OR");
    await tap("Save name");
    check("renamed", (await lists())[0].title === "Synthetic ortho list, Main OR");
    // Reorder an item and a phase with the buttons VoiceOver and the web use.
    // S-046 review: an open item editor is tracked by position, so a Move elsewhere closes it (no text lands on the wrong item).
    await tap("Edit: Suction on");
    check("item editor open", (await page.getByLabel("Item text").count()) === 1);
    await tap("Move down: Tourniquet checked");
    check("Move closed the item editor", (await page.getByLabel("Item text").count()) === 0);
    check("item moved down", JSON.stringify(texts((await lists())[0])[0]) === JSON.stringify(["Before", "Warmer on", "Tourniquet checked", "Suction on"]));
    await tap("Move phase up: After");
    check("phase moved up", (await lists())[0].phases.map((p) => p.phase).join() === "After,Before");
    // Every new control is at least 44 pt.
    const small = [];
    for (const name of ["Done editing", "Save name", "Add phase", /^Edit: /, /^Move up: /, /^Move down: /, /^Remove: /, /^Move phase down: /]) {
      const b = btn(name).first();
      const box = await b.boundingBox();
      if (!box || box.height < 44 || box.width < 44) small.push(String(name));
    }
    check(`targets >= 44 pt${small.length ? ` (small: ${small.join(", ")})` : ""}`, small.length === 0);
    await tap("Done editing");
    // Collapse the After phase; it stays collapsed after a reload.
    await tap(/^After\b/);
    check("phase collapsed and saved", (await lists())[0].phases[0].collapsed === true);
    check("collapsed items hidden", (await page.getByRole("checkbox", { name: "PONV plan" }).count()) === 0);
    await page.reload({ waitUntil: "networkidle" }); await page.waitForTimeout(1500);
    check("after reload: title shown", (await page.getByText("Synthetic ortho list, Main OR").count()) > 0);
    check("after reload: After still collapsed", (await page.getByRole("checkbox", { name: "PONV plan" }).count()) === 0);
    check("after reload: Before open, tick kept", (await page.getByRole("checkbox", { name: "Tourniquet checked", checked: true }).count()) === 1);
    await tap("Collapse all");
    check("Collapse all folds every phase", (await lists())[0].phases.every((p) => p.collapsed) && (await page.getByRole("checkbox").count()) === 0);
    await tap("Expand all");
    check("Expand all opens it", (await page.getByRole("checkbox", { name: "PONV plan" }).count()) === 1);
    // Duplicate, then delete the copy and Undo.
    const original = (await lists())[0];
    await tap("Duplicate this checklist");
    await page.waitForTimeout(800);
    let all = await lists();
    check("duplicated: copy first, no ticks", all.length === 2 && all[0].title === "Copy of Synthetic ortho list, Main OR" && all[0].phases.every((p) => p.items.every((i) => !i.done)));
    check("original unchanged", JSON.stringify(all[1]) === JSON.stringify(original));
    check("opened the copy", page.url().endsWith(`/my-checklists/${all[0].id}`));
    const copyId = all[0].id;
    await tap("Delete this checklist");
    all = await lists();
    check("deleted", all.length === 1 && all[0].id === original.id);
    check("Undo delete offered", (await btn(/^Undo delete/).count()) === 1);
    await tap(/^Undo delete/);
    all = await lists();
    check("Undo restored it in place", all.length === 2 && all[0].id === copyId);
    await page.goto(base + "/my-checklists", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    check("both lists on My checklists", (await btn(/^Synthetic ortho list, Main OR · /).count()) === 1 && (await btn(/^Copy of Synthetic ortho list, Main OR · /).count()) === 1);
    check("usage line shown", (await page.getByText("Not used on a case yet").count()) === 2);
  } catch (e) {
    out.push([`threw: ${e.message.split("\n")[0]}`, false]);
  }
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  await browser.close(); server.close(); process.exit(out.length && out.every(([, v]) => v) ? 0 : 1);
});
