#!/usr/bin/env node
// Y-11c / S-052: swipe rows on the web export, with touch input as an iPhone sends it (Chrome DevTools touch events).
// Checks: on /catalogue a swipe right and a swipe left each run their action and a swipe does not tick the item; on a
// synthetic case ("Lap chole, 80 kg, 175 cm") a swipe right opens the item's edit and a swipe left deletes it with
// Undo, and Undo brings it back; on a Log history row (Y-11c) a swipe left moves the case to the trash with Undo and
// a swipe right opens the quick log with the case copied. A desktop mouse drag selects text in the web preview instead and is not checked.
// Usage: node scripts/swipe-check.js expo/dist   (exits 1 when a check fails)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const answerStarter = require("./answer-starter");

const dist = path.resolve(process.argv[2] || "expo/dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

const results = [];
const check = (name, ok, got) => {
  results.push(ok);
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok ? "" : ` (got ${got})`}`);
};

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const cdp = await ctx.newCDPSession(page);
    const swipe = async (locator, dx) => {
      const b = await locator.boundingBox();
      const y = b.y + b.height / 2;
      const x = 187;
      const touch = (type, px) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: px, y }] });
      await touch("touchStart", x);
      for (let i = 1; i <= 12; i++) {
        await touch("touchMove", x + (dx * i) / 12);
        await page.waitForTimeout(16);
      }
      await touch("touchEnd", x + dx);
      await page.waitForTimeout(600);
    };

    await page.goto(base + "/catalogue", { waitUntil: "networkidle" });
    const sample = page.getByRole("checkbox", { name: /Third sample item/ }).first();
    await sample.scrollIntoViewIfNeeded();
    await swipe(sample, 200);
    const right = await page.getByText(/^Swiped right: Edit/).count();
    check("catalogue: swipe right runs the right action", right === 1, right);
    await swipe(sample, -200);
    const left = await page.getByText(/^Swiped left: Delete/).count();
    check("catalogue: swipe left runs the left action", left === 1, left);
    const ticked = await sample.getAttribute("aria-checked");
    check("catalogue: a swipe does not tick the item", ticked === "false", ticked);
    await swipe(sample, 40);
    const short = await page.getByText(/^Swiped right/).count();
    check("catalogue: a short drag (40 px) runs nothing", short === 0, short);

    await page.goto(base + "/today", { waitUntil: "networkidle" });
    {
      // Z-02e: on a clean phone the welcome sample comes first and the use question waits behind it; put it away.
      const notNow = page.getByText("Not now", { exact: true }).filter({ visible: true }).first();
      if (await notNow.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
        await notNow.click();
        await notNow.waitFor({ state: "hidden", timeout: 6000 }).catch(() => {});
      }
    }
    for (const [title, role] of [["How will you use Gas?", null], ["About your training", "button"]]) {
      const q = page.getByText(title).filter({ visible: true }).first();
      if (await q.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
        await (role ? page.getByRole(role, { name: "Skip", exact: true }) : page.getByText("Skip", { exact: true })).filter({ visible: true }).first().click();
        await q.waitFor({ state: "hidden", timeout: 6000 }).catch(() => {});
      }
    }
    await page.goto(base + "/case/new", { waitUntil: "networkidle" });
    await page.getByLabel("Note or board").fill("Lap chole, 80 kg, 175 cm");
    await page.getByRole("button", { name: "Start the case", exact: true }).click();
    await page.waitForURL(/case\/case-/, { timeout: 12000 });
    // Let the new case page finish its first layout and scroll before touching it.
    await page.waitForTimeout(3000);
    const item = page.getByRole("checkbox").filter({ visible: true }).first();
    const name = await item.getAttribute("aria-label");
    // The case page's sticky action bar covers the bottom of the screen; touch the item where it can be seen.
    await item.scrollIntoViewIfNeeded();
    await swipe(item, 200);
    const edit = await page.getByLabel("Item text").filter({ visible: true }).count();
    check("case: swipe right opens the item's edit", edit === 1, edit);
    if (edit) await page.getByRole("button", { name: "Cancel", exact: true }).first().click();
    await page.waitForTimeout(400);
    await swipe(item, -200);
    const undo = await page.getByRole("button", { name: "Undo delete" }).count();
    const gone = await page.getByRole("checkbox", { name }).count();
    check("case: swipe left deletes the item and offers Undo", undo === 1 && gone === 0, `undo ${undo}, item ${gone}`);
    if (undo) {
      await page.getByRole("button", { name: "Undo delete" }).click();
      await page.waitForTimeout(800);
    }
    const back = await page.getByRole("checkbox", { name }).count();
    check("case: Undo puts the item back", back === 1, back);
    // Y-11c: a Log history row. Log one synthetic case from a template, then swipe its row.
    await page.goto(base + "/log", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Labor epidural" }).filter({ visible: true }).first().click();
    await page.getByLabel("Site (as on your ACGME list)").fill("Main OR");
    await page.getByLabel("Attending (as on your ACGME list)").fill("Attending A");
    await answerStarter(page);
    await page.getByRole("button", { name: "Save case", exact: true }).click();
    await page.getByText(/^Saved G-/).first().waitFor({ timeout: 8000 });
    const id = (await page.getByText(/^Saved G-/).first().textContent()).match(/G-[\w-]+/)[0];
    await page.goto(base + "/log", { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: /Logged \(/ }).first().click();
    await page.waitForTimeout(500);
    const row = page.getByText(new RegExp(`· ${id}`)).filter({ visible: true }).first();
    await row.scrollIntoViewIfNeeded();
    await swipe(row, -200);
    const trashed = await page.getByText(new RegExp(`^Moved .*\\(${id}\\) to the trash \\(kept 30 days\\)\\.$`)).filter({ visible: true }).count();
    check("log: swipe left moves the case to the trash with Undo", trashed === 1, trashed);
    if (trashed) {
      await page.getByRole("button", { name: /^Undo: Moved / }).filter({ visible: true }).first().click();
      await page.waitForTimeout(800);
    }
    const restored = await page.getByText(new RegExp(`· ${id}`)).filter({ visible: true }).count();
    check("log: Undo puts the case back", restored === 1, restored);
    const row2 = page.getByText(new RegExp(`· ${id}`)).filter({ visible: true }).first();
    await row2.scrollIntoViewIfNeeded();
    await swipe(row2, 200);
    const sheet = await page.getByRole("button", { name: "Save case", exact: true }).filter({ visible: true }).count();
    check("log: swipe right opens a new case copied from this one", sheet === 1, sheet);
    check("no page errors", errors.length === 0, errors.join("; ").slice(0, 200));
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((ok) => !ok).length;
  console.log(`${results.length - failed}/${results.length} swipe checks passed`);
  process.exit(failed ? 1 : 0);
});
