#!/usr/bin/env node
// S-046: a list you own on the web export at 375x667: create -> tick -> add item -> rename -> reorder -> collapse ->
// reload -> duplicate -> delete -> Undo. D-83 quality pass: rename and delete a phase, Remove and Untick everything
// with Undo, Add item names told apart, an empty Add item says why. S-046a: the entry points (Plan's Get ready list, beside the board since U4.1, Library "Make it mine"
// opening the owned copy, case page "Use one of mine" with and without a list). Synthetic text only.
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
    await tap("Edit list");
    await page.getByLabel("Add to Before").fill("Suction on");
    await tap("Add item to Before");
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
    // D-83: rename a phase; an added empty phase can be deleted; Remove offers Undo; an empty add says why.
    await tap("Rename phase: Before");
    await page.getByLabel("Phase name").fill("Before induction");
    await tap("Save phase name");
    check("D-83: phase renamed", (await lists())[0].phases[1].phase === "Before induction");
    await page.getByLabel("New phase").fill("Spare");
    await tap("Add phase");
    check("D-83: each Add item button names its phase", (await btn("Add item to Spare").count()) === 1 && (await btn("Add item to After").count()) === 1);
    await tap("Delete phase: Spare");
    check("D-83: an empty phase can be deleted", (await lists())[0].phases.map((p) => p.phase).join() === "After,Before induction");
    const beforeRemove = JSON.stringify((await lists())[0].phases);
    await tap("Remove: Warmer on");
    check("D-83: item removed", !JSON.stringify((await lists())[0].phases).includes("Warmer on"));
    const undoBox = await btn(/^Undo: Removed “Warmer on”/).first().boundingBox();
    check("D-83: Undo offered in the first screen, >= 44 pt", undoBox && undoBox.y + undoBox.height <= 667 && undoBox.height >= 44 && undoBox.width >= 44);
    await tap(/^Undo: Removed/);
    check("D-83: Undo put the item back where it was", JSON.stringify((await lists())[0].phases) === beforeRemove);
    await tap("Add item to After");
    check("D-83: an empty Add item says why", (await page.getByText("Type the item first.").filter({ visible: true }).count()) === 1);
    // Every new control is at least 44 pt.
    const small = [];
    for (const name of ["Done editing", "Save name", "Add phase", /^Edit: /, /^Move up: /, /^Move down: /, /^Remove: /, /^Move phase down: /, /^Rename phase: /, /^Delete phase: /, /^Add item to /]) {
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
    // D-83: Untick everything is offered only with ticks, and can be undone.
    const ticked = JSON.stringify((await lists())[0].phases);
    await tap(/^Untick everything: 1 ticked/);
    check("D-83: Untick everything clears ticks", (await lists())[0].phases.every((p) => p.items.every((i) => !i.done)));
    check("D-83: Untick everything gone with nothing ticked", (await btn(/^Untick everything/).count()) === 0);
    await tap(/^Undo: Unticked 1 item/);
    check("D-83: Undo brings the ticks back", JSON.stringify((await lists())[0].phases) === ticked);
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
  // S-046a (packet 029 §1): My checklists is one entry everywhere a checklist is chosen. A clean phone each time.
  try {
    const fresh = async () => {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" });
      return ctx.newPage();
    };
    const on = (p) => ({
      btn: (name) => p.getByRole("button", { name, exact: typeof name === "string" }).filter({ visible: true }),
      tap: async (name) => { const b = p.getByRole("button", { name, exact: typeof name === "string" }).filter({ visible: true }).first(); await b.scrollIntoViewIfNeeded().catch(() => {}); await b.click(); await p.waitForTimeout(500); },
      lists: () => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{"data":[]}').data, KEY),
    });
    // 1. Plan: My checklists is a row of Plan's list under the plans, after Tonight's board and Paste a plan, 44 pt or
    //    more (U4.1, S-085 spec 3: the top row of buttons folded into that list; the first screen holds Start a case and
    //    the next plan only).
    let p = await fresh(), u = on(p);
    await p.goto(base + "/plan", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
    for (const name of ["Not now", "Skip"]) { const b = p.getByText(name, { exact: true }).filter({ visible: true }).first(); if (await b.isVisible().catch(() => false)) { await b.click(); await p.waitForTimeout(500); } }
    const mine = await u.btn("My checklists").first().boundingBox(), board = await u.btn("Tonight's board").first().boundingBox(), paste = await u.btn("Paste a plan").first().boundingBox();
    check("Plan: My checklists in one list with Tonight's board, after Paste a plan", mine && board && paste && Math.abs(mine.x - board.x) < 4 && board.y < paste.y && paste.y < mine.y && mine.y - board.y < 3 * mine.height);
    // U4.1 fix 4: the three are touching rows of one list (no other row or block between them), same width.
    check("Plan: Tonight's board, Paste a plan, My checklists are touching rows, same width", mine && board && paste && Math.abs(mine.width - board.width) < 1 && Math.abs(paste.width - board.width) < 1 && paste.y - (board.y + board.height) <= 2 && mine.y - (paste.y + paste.height) <= 2);
    // U4.1 fix 4: was "in the first screen" (bottom <= 667); now one scroll from the top on a clean phone, 44 pt or more.
    check("Plan: My checklists within one scroll (bottom <= 2 x 667), >= 44 pt", mine && mine.y + mine.height <= 2 * 667 && mine.height >= 44 && mine.width >= 44);
    await u.tap("My checklists");
    check("Plan: My checklists opens /my-checklists", new URL(p.url()).pathname === "/my-checklists");
    await p.context().close();
    // 2. Library setup page: Make it mine copies the setup and opens the owned copy.
    p = await fresh(); u = on(p);
    await p.goto(base + "/library/setup-lap-chole", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
    check("Library: no old label", (await u.btn("Copy to my checklists").count()) === 0);
    const make = await u.btn("Make it mine").first().boundingBox();
    check("Library: Make it mine >= 44 pt", make && make.height >= 44 && make.width >= 44);
    await u.tap("Make it mine");
    await p.waitForURL(/my-checklists\/my-/).catch(() => {}); await p.waitForTimeout(800);
    let [copy] = await u.lists();
    check("Library: Make it mine saved a copy of this setup", copy && copy.from === "setup-lap-chole" && copy.phases.length > 0);
    check("Library: Make it mine opened the owned copy", copy && new URL(p.url()).pathname === `/my-checklists/${copy.id}` && (await p.getByText(copy.title, { exact: true }).filter({ visible: true }).count()) > 0);
    // 3. Case page: Use one of mine shows the owned list; on a clean phone it leads to My checklists.
    await p.goto(base + "/case/new", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
    await p.getByRole("button", { name: "When: Today", exact: true }).click();
    await p.getByLabel("Note or board").fill("Synthetic case");
    await u.btn("Start the case").first().click();
    await p.waitForURL(/case\/case-/); await p.waitForTimeout(1000);
    await u.tap("Add to this case");
    await u.tap("Use one of mine");
    check("Case: Use one of mine lists the owned copy", (await u.btn(copy.title).count()) === 1);
    await p.context().close();
    p = await fresh(); u = on(p);
    await p.goto(base + "/case/new", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
    await p.getByRole("button", { name: "When: Today", exact: true }).click();
    await p.getByLabel("Note or board").fill("Synthetic case");
    await u.btn("Start the case").first().click();
    await p.waitForURL(/case\/case-/); await p.waitForTimeout(1000);
    await u.tap("Add to this case");
    check("Case, no lists yet: Use one of mine still offered", (await u.btn("Use one of mine").count()) === 1);
    await u.tap("Use one of mine");
    check("Case, no lists yet: says so", (await p.getByText("No checklists of your own yet.").filter({ visible: true }).count()) === 1);
    await u.tap("Open My checklists");
    check("Case, no lists yet: Open My checklists goes there", new URL(p.url()).pathname === "/my-checklists");
    await p.context().close();
  } catch (e) {
    out.push([`threw: ${e.message.split("\n")[0]}`, false]);
  }
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  await browser.close(); server.close(); process.exit(out.length && out.every(([, v]) => v) ? 0 : 1);
});
